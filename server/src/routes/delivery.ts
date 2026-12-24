import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { config } from '../config.ts';
import { notify, q, tx } from '../db.ts';
import { auth, HttpError } from '../http.ts';

const id = z.coerce.number().int().positive();
const MAX_CODE_ATTEMPTS = 5;

const ITEMS = `(SELECT json_agg(json_build_object('title', i.title, 'size', i.size, 'color', i.color, 'quantity', i.quantity))
  FROM order_items i WHERE i.order_id=d.order_id AND i.seller_id=d.seller_id) AS items`;

export default async function delivery(app: FastifyInstance) {
  app.get('/seller/deliveries', async (req) => {
    const user = await auth(req, 'seller');
    return q(
      `SELECT d.id, d.order_id, d.status, c.name AS courier_name, c.phone AS courier_phone, ${ITEMS}
       FROM deliveries d LEFT JOIN users c ON c.id=d.courier_id WHERE d.seller_id=$1 ORDER BY d.id DESC`,
      [user.id],
    );
  });

  app.get('/seller/stats', async (req) => {
    const user = await auth(req, 'seller');
    const [s] = await q(
      `SELECT COALESCE(sum(i.unit_price*i.quantity),0)::int AS sales, COALESCE(sum(i.quantity),0)::int AS items_sold
       FROM order_items i JOIN orders o ON o.id=i.order_id WHERE i.seller_id=$1 AND o.status IN ('paid','delivered')`,
      [user.id],
    );
    return { ...s, earnings: Math.floor((s.sales * (100 - config.commissionPercent)) / 100) };
  });

  app.post<{ Params: { id: string } }>('/seller/deliveries/:id/ready', async (req) => {
    const user = await auth(req, 'seller');
    const rows = await q(`UPDATE deliveries SET status='ready', ready_at=now() WHERE id=$1 AND seller_id=$2 AND status='preparing' RETURNING id`, [
      id.parse(req.params.id),
      user.id,
    ]);
    if (!rows.length) throw new HttpError(409, 'Action impossible');
    const couriers = await q(`SELECT id FROM users WHERE role='courier' AND approved`);
    await notify(couriers.map((c) => c.id), 'Une nouvelle course est disponible');
    return { ok: true };
  });

  // L'adresse et le téléphone du client ne sont visibles qu'après acceptation de la course.
  app.get('/courier/available', async (req) => {
    await auth(req, 'courier');
    return q(
      `SELECT d.id, d.order_id, d.fee, s.name AS seller_name, s.address AS pickup_address, ${ITEMS}
       FROM deliveries d JOIN users s ON s.id=d.seller_id WHERE d.status='ready' ORDER BY d.id`,
    );
  });

  app.get('/courier/deliveries', async (req) => {
    const user = await auth(req, 'courier');
    return q(
      `SELECT d.id, d.order_id, d.status, d.fee, s.name AS seller_name, s.phone AS seller_phone, s.address AS pickup_address,
         b.name AS buyer_name, b.phone AS buyer_phone, o.address AS dropoff_address, ${ITEMS}
       FROM deliveries d JOIN users s ON s.id=d.seller_id JOIN orders o ON o.id=d.order_id JOIN users b ON b.id=o.buyer_id
       WHERE d.courier_id=$1 ORDER BY (d.status='delivered'), d.id DESC`,
      [user.id],
    );
  });

  async function tellBuyer(deliveryId: number, message: (orderId: number) => string) {
    const [d] = await q('SELECT o.id, o.buyer_id FROM deliveries d JOIN orders o ON o.id=d.order_id WHERE d.id=$1', [deliveryId]);
    await notify([d.buyer_id], message(d.id), d.id);
  }

  async function move(deliveryId: number, courierId: number, from: string, to: string) {
    const rows = await q(`UPDATE deliveries SET status=$1, picked_up_at=now() WHERE id=$2 AND courier_id=$3 AND status=$4 RETURNING id`, [to, deliveryId, courierId, from]);
    if (!rows.length) throw new HttpError(409, 'Action impossible');
    await tellBuyer(deliveryId, (n) => `Votre colis (commande n° ${n}) est en route`);
    return { ok: true };
  }

  app.post<{ Params: { id: string } }>('/courier/deliveries/:id/accept', async (req) => {
    const user = await auth(req, 'courier');
    const rows = await q(`UPDATE deliveries SET courier_id=$1, status='assigned', assigned_at=now() WHERE id=$2 AND status='ready' RETURNING id`, [
      user.id,
      id.parse(req.params.id),
    ]);
    if (!rows.length) throw new HttpError(409, 'Course déjà prise');
    await tellBuyer(id.parse(req.params.id), (n) => `Un livreur prend en charge la commande n° ${n}`);
    return { ok: true };
  });

  app.post<{ Params: { id: string } }>('/courier/deliveries/:id/pickup', async (req) =>
    move(id.parse(req.params.id), (await auth(req, 'courier')).id, 'assigned', 'picked_up'),
  );

  app.post<{ Params: { id: string } }>('/courier/deliveries/:id/deliver', async (req) => {
    const user = await auth(req, 'courier');
    const deliveryId = id.parse(req.params.id);
    const { code } = z.object({ code: z.string().trim().max(10) }).parse(req.body);
    const error = await tx(async (c) => {
      const [d] = await q(`SELECT order_id, code, code_attempts, status FROM deliveries WHERE id=$1 AND courier_id=$2 FOR UPDATE`, [deliveryId, user.id], c);
      if (!d || d.status !== 'picked_up') return new HttpError(409, 'Action impossible');
      if (d.code_attempts >= MAX_CODE_ATTEMPTS) return new HttpError(429, 'Trop d’essais, contactez le support');
      if (d.code !== code) {
        // Retourné (pas lancé) pour que le compteur soit bien enregistré.
        await q('UPDATE deliveries SET code_attempts=code_attempts+1 WHERE id=$1', [deliveryId], c);
        return new HttpError(400, 'Code incorrect');
      }
      await q(`SELECT 1 FROM orders WHERE id=$1 FOR UPDATE`, [d.order_id], c);
      await q(`UPDATE deliveries SET status='delivered', delivered_at=now() WHERE id=$1`, [deliveryId], c);
      await q(
        `UPDATE orders SET status='delivered' WHERE id=$1 AND NOT EXISTS (SELECT 1 FROM deliveries WHERE order_id=$1 AND status<>'delivered')`,
        [d.order_id],
        c,
      );
      return null;
    });
    if (error) throw error;
    await tellBuyer(deliveryId, (n) => `Colis livré (commande n° ${n}). Donnez votre avis !`);
    return { ok: true };
  });
}
