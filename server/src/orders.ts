import { randomInt } from 'node:crypto';
import type pg from 'pg';
import { config } from './config.ts';
import { notify, q, tx } from './db.ts';
import { momo } from './momo.ts';

// Rend le stock réservé. À appeler avec la commande verrouillée et aucun paiement en cours.
export async function cancelOrder(c: pg.PoolClient, orderId: number) {
  await q(
    `UPDATE variants v SET stock = v.stock + i.quantity FROM order_items i WHERE i.order_id=$1 AND i.variant_id=v.id`,
    [orderId],
    c,
  );
  await q(`UPDATE orders SET status='cancelled' WHERE id=$1`, [orderId], c);
}

// Seule la réponse de l'opérateur fait foi : jamais le client.
export async function refreshPayment(orderId: number) {
  const pending = await q<{ reference: string }>(`SELECT reference FROM payments WHERE order_id=$1 AND status='pending'`, [orderId]);
  for (const { reference } of pending) {
    const status = await momo.status(reference);
    if (status !== 'pending') await settle(orderId, reference, status);
  }
}

async function settle(orderId: number, reference: string, status: 'successful' | 'failed') {
  await tx(async (c) => {
    const [order] = await q('SELECT status FROM orders WHERE id=$1 FOR UPDATE', [orderId], c);
    const [payment] = await q(`UPDATE payments SET status=$1 WHERE reference=$2 AND status='pending' RETURNING reference`, [status, reference], c);
    if (!payment || status !== 'successful' || order.status !== 'pending_payment') return;
    await q(`UPDATE orders SET status='paid', paid_at=now() WHERE id=$1`, [orderId], c);
    const [{ buyer_id }] = await q('SELECT buyer_id FROM orders WHERE id=$1', [orderId], c);
    await notify([buyer_id], `Paiement reçu pour la commande n° ${orderId}`, orderId, c);
    const sellers = await q<{ seller_id: number }>('SELECT DISTINCT seller_id FROM order_items WHERE order_id=$1', [orderId], c);
    await notify(sellers.map((s) => s.seller_id), `Nouvelle commande à préparer (n° ${orderId})`, null, c);
    for (const { seller_id } of sellers)
      await q(
        'INSERT INTO deliveries (order_id, seller_id, code, fee) VALUES ($1,$2,$3,$4)',
        [orderId, seller_id, String(randomInt(1_000_000)).padStart(6, '0'), config.deliveryFee],
        c,
      );
  });
}

// Annule les commandes impayées après 30 minutes pour libérer le stock.
export async function expireOrders(minutes = 30) {
  const stale = await q<{ id: number }>(`SELECT id FROM orders WHERE status='pending_payment' AND created_at < now() - make_interval(mins => $1)`, [minutes]);
  for (const { id } of stale) {
    try {
      await refreshPayment(id);
      await tx(async (c) => {
        const [o] = await q('SELECT status FROM orders WHERE id=$1 FOR UPDATE', [id], c);
        const busy = await q(`SELECT 1 FROM payments WHERE order_id=$1 AND status='pending'`, [id], c);
        if (o.status === 'pending_payment' && !busy.length) await cancelOrder(c, id);
      });
    } catch (e) {
      console.error(`Expiration commande ${id} :`, e);
    }
  }
}
