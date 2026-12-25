import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { config } from '../config.ts';
import { q, tx } from '../db.ts';
import { auth, HttpError } from '../http.ts';
import { momo } from '../momo.ts';
import { cancelOrder, refreshPayment } from '../orders.ts';

const id = z.coerce.number().int().positive();

const CART = `SELECT v.id AS variant_id, c.quantity, v.size, v.color, v.stock, p.id AS product_id, p.title, p.price, p.images, p.seller_id, p.active
  FROM cart_items c JOIN variants v ON v.id=c.variant_id JOIN products p ON p.id=v.product_id WHERE c.user_id=$1 ORDER BY p.title, v.id`;

export default async function shopping(app: FastifyInstance) {
  app.get('/cart', async (req) => q(CART, [(await auth(req, 'buyer')).id]));

  // quantity = 0 retire l'article.
  app.put<{ Params: { id: string } }>('/cart/:id', async (req) => {
    const user = await auth(req, 'buyer');
    const variantId = id.parse(req.params.id);
    const { quantity } = z.object({ quantity: z.number().int().min(0).max(100) }).parse(req.body);
    if (!quantity) await q('DELETE FROM cart_items WHERE user_id=$1 AND variant_id=$2', [user.id, variantId]);
    else {
      const [v] = await q('SELECT v.stock FROM variants v JOIN products p ON p.id=v.product_id WHERE v.id=$1 AND p.active', [variantId]);
      if (!v) throw new HttpError(404, 'Article indisponible');
      if (v.stock < quantity) throw new HttpError(409, `Stock insuffisant (${v.stock} restant)`);
      await q(
        `INSERT INTO cart_items (user_id, variant_id, quantity) VALUES ($1,$2,$3) ON CONFLICT (user_id, variant_id) DO UPDATE SET quantity=$3`,
        [user.id, variantId, quantity],
      );
    }
    return q(CART, [user.id]);
  });

  app.post('/orders', async (req, reply) => {
    const user = await auth(req, 'buyer');
    const { address, variantIds } = z
      .object({ address: z.string().trim().min(5).max(300), variantIds: z.array(id).max(100).optional() })
      .parse(req.body);
    const orderId = await tx(async (c) => {
      // Verrou utilisateur : un double clic ne crée pas deux commandes.
      await q('SELECT 1 FROM users WHERE id=$1 FOR UPDATE', [user.id], c);
      // variantIds : ne commander que les articles cochés dans le panier.
      const items = (await q(CART, [user.id], c)).filter((i) => !variantIds || variantIds.includes(i.variant_id));
      if (!items.length) throw new HttpError(400, 'Panier vide');
      // Ordre fixe des verrous pour éviter les interblocages.
      for (const it of [...items].sort((a, b) => a.variant_id - b.variant_id)) {
        const ok = it.active && (await q('UPDATE variants SET stock=stock-$1 WHERE id=$2 AND stock>=$1 RETURNING id', [it.quantity, it.variant_id], c)).length;
        if (!ok) throw new HttpError(409, `Stock insuffisant : ${it.title} (${it.size}, ${it.color})`);
      }
      const itemsTotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
      const deliveryTotal = new Set(items.map((i) => i.seller_id)).size * config.deliveryFee;
      const [order] = await q(
        'INSERT INTO orders (buyer_id, address, items_total, delivery_total) VALUES ($1,$2,$3,$4) RETURNING id',
        [user.id, address, itemsTotal, deliveryTotal],
        c,
      );
      for (const i of items)
        await q(
          `INSERT INTO order_items (order_id, product_id, variant_id, seller_id, title, size, color, unit_price, quantity) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
          [order.id, i.product_id, i.variant_id, i.seller_id, i.title, i.size, i.color, i.price, i.quantity],
          c,
        );
      await q('DELETE FROM cart_items WHERE user_id=$1 AND variant_id=ANY($2)', [user.id, items.map((i) => i.variant_id)], c);
      await q('UPDATE users SET address=$1 WHERE id=$2', [address, user.id], c);
      return order.id as number;
    });
    reply.code(201);
    return { id: orderId };
  });

  app.get('/orders', async (req) => q('SELECT * FROM orders WHERE buyer_id=$1 ORDER BY id DESC', [(await auth(req, 'buyer')).id]));

  async function ownOrder(orderId: number, userId: number) {
    const [order] = await q('SELECT * FROM orders WHERE id=$1 AND buyer_id=$2', [orderId, userId]);
    if (!order) throw new HttpError(404, 'Commande introuvable');
    return order;
  }

  app.get<{ Params: { id: string } }>('/orders/:id', async (req) => {
    const user = await auth(req, 'buyer');
    const orderId = id.parse(req.params.id);
    await ownOrder(orderId, user.id);
    await refreshPayment(orderId).catch((e) => req.log.warn(e));
    return {
      ...(await ownOrder(orderId, user.id)),
      items: await q('SELECT product_id, title, size, color, unit_price, quantity FROM order_items WHERE order_id=$1 ORDER BY id', [orderId]),
      payment: (await q('SELECT status, phone FROM payments WHERE order_id=$1 ORDER BY created_at DESC LIMIT 1', [orderId]))[0] ?? null,
      deliveries: await q(
        `SELECT d.id, d.status, d.code, d.ready_at, d.assigned_at, d.picked_up_at, d.delivered_at, s.name AS seller_name, cu.name AS courier_name, cu.phone AS courier_phone
         FROM deliveries d JOIN users s ON s.id=d.seller_id LEFT JOIN users cu ON cu.id=d.courier_id WHERE d.order_id=$1 ORDER BY d.id`,
        [orderId],
      ),
    };
  });

  app.post<{ Params: { id: string } }>('/orders/:id/pay', { config: { rateLimit: { max: 5, timeWindow: '1 minute' } } }, async (req, reply) => {
    const user = await auth(req, 'buyer');
    const orderId = id.parse(req.params.id);
    const { phone } = z.object({ phone: z.string().trim().regex(/^\+?\d{8,15}$/, 'Numéro invalide') }).parse(req.body);
    await ownOrder(orderId, user.id);
    const reference = randomUUID();
    const amount = await tx(async (c) => {
      const [o] = await q('SELECT status, items_total + delivery_total AS amount FROM orders WHERE id=$1 FOR UPDATE', [orderId], c);
      if (o.status !== 'pending_payment') throw new HttpError(409, 'Cette commande ne peut plus être payée');
      if ((await q(`SELECT 1 FROM payments WHERE order_id=$1 AND status='pending'`, [orderId], c)).length)
        throw new HttpError(409, 'Un paiement est déjà en cours, confirmez-le sur votre téléphone');
      await q('INSERT INTO payments (reference, order_id, phone, amount) VALUES ($1,$2,$3,$4)', [reference, orderId, phone, o.amount], c);
      return o.amount as number;
    });
    try {
      await momo.requestToPay(reference, phone, amount, orderId);
    } catch (e) {
      // Issue inconnue (ex. délai dépassé) : le paiement reste « pending » et sera revérifié.
      req.log.error(e);
      throw new HttpError(502, 'Mobile Money ne répond pas, vérifiez la commande dans un instant');
    }
    reply.code(202);
    return { status: 'pending' };
  });

  app.post<{ Params: { id: string } }>('/orders/:id/cancel', async (req) => {
    const user = await auth(req, 'buyer');
    const orderId = id.parse(req.params.id);
    await ownOrder(orderId, user.id);
    await refreshPayment(orderId);
    await tx(async (c) => {
      const [o] = await q('SELECT status FROM orders WHERE id=$1 FOR UPDATE', [orderId], c);
      if (o.status !== 'pending_payment') throw new HttpError(409, 'Annulation impossible');
      if ((await q(`SELECT 1 FROM payments WHERE order_id=$1 AND status='pending'`, [orderId], c)).length)
        throw new HttpError(409, 'Paiement en cours, annulation impossible');
      await cancelOrder(c, orderId);
    });
    return { ok: true };
  });
}
