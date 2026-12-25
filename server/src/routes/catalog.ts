import { randomUUID } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { config } from '../config.ts';
import { q, tx } from '../db.ts';
import { auth, HttpError } from '../http.ts';

const id = z.coerce.number().int().positive();

const product = z.object({
  title: z.string().trim().min(2).max(120),
  description: z.string().max(3000).default(''),
  categoryId: id,
  price: z.number().int().positive().max(100_000_000),
  // Ancien prix, affiché barré : doit être supérieur au prix.
  oldPrice: z.number().int().positive().max(100_000_000).nullish(),
  images: z.array(z.string().regex(/^\/uploads\/[\w-]+\.(jpg|png|webp)$/)).max(8).default([]),
  variants: z
    .array(z.object({ size: z.string().trim().min(1).max(20), color: z.string().trim().min(1).max(30), stock: z.number().int().min(0).max(100_000) }))
    .min(1)
    .max(100),
});

const LIST = `SELECT p.id, p.title, p.price, p.old_price, p.images, p.category_id, p.seller_id, u.name AS seller_name,
  COALESCE((SELECT round(avg(rating),1) FROM reviews r WHERE r.product_id=p.id),0)::float AS rating,
  (SELECT count(*) FROM reviews r WHERE r.product_id=p.id)::int AS review_count,
  COALESCE((SELECT sum(stock) FROM variants v WHERE v.product_id=p.id),0)::int AS stock
  FROM products p JOIN users u ON u.id=p.seller_id`;

function imageType(buf: Buffer) {
  if (buf.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'jpg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}

export default async function catalog(app: FastifyInstance) {
  app.get('/config', async () => ({ currency: config.currency, deliveryFee: config.deliveryFee, momoMode: config.momo.mode }));
  app.get('/categories', () =>
    q(`SELECT c.id, c.name, (SELECT p.images[1] FROM products p WHERE p.category_id=c.id AND p.active AND cardinality(p.images)>0 ORDER BY p.id DESC LIMIT 1) AS image
       FROM categories c ORDER BY c.id`),
  );

  app.get('/products', async (req) => {
    const f = z
      .object({
        search: z.string().max(80).optional(),
        category: id.optional(),
        min: z.coerce.number().int().min(0).optional(),
        max: z.coerce.number().int().min(0).optional(),
        size: z.string().max(20).optional(),
        sort: z.enum(['new', 'price_asc', 'price_desc']).default('new'),
        deals: z.coerce.boolean().optional(),
        page: id.default(1),
      })
      .parse(req.query);
    const where = ['p.active'];
    const params: unknown[] = [];
    const add = (cond: (n: string) => string, value: unknown) => where.push(cond(`$${params.push(value)}`));
    if (f.search) add((n) => `(p.title ILIKE ${n} OR p.description ILIKE ${n})`, `%${f.search.replace(/[\\%_]/g, '\\$&')}%`);
    if (f.deals) where.push('p.old_price > p.price');
    if (f.category) add((n) => `p.category_id=${n}`, f.category);
    if (f.min !== undefined) add((n) => `p.price>=${n}`, f.min);
    if (f.max !== undefined) add((n) => `p.price<=${n}`, f.max);
    if (f.size) add((n) => `EXISTS (SELECT 1 FROM variants v WHERE v.product_id=p.id AND v.size=${n} AND v.stock>0)`, f.size);
    const order = { new: 'p.id DESC', price_asc: 'p.price, p.id', price_desc: 'p.price DESC, p.id' }[f.sort];
    return q(`${LIST} WHERE ${where.join(' AND ')} ORDER BY ${order} LIMIT 20 OFFSET ${(f.page - 1) * 20}`, params);
  });

  app.get<{ Params: { id: string } }>('/products/:id', async (req) => {
    const pid = id.parse(req.params.id);
    const [p] = await q(`${LIST} WHERE p.id=$1 AND p.active`, [pid]);
    if (!p) throw new HttpError(404, 'Article introuvable');
    const [{ description }] = await q('SELECT description FROM products WHERE id=$1', [pid]);
    return {
      ...p,
      description,
      variants: await q('SELECT id, size, color, stock FROM variants WHERE product_id=$1 ORDER BY id', [pid]),
      reviews: await q(
        `SELECT u.name, r.rating, r.comment, r.created_at FROM reviews r JOIN users u ON u.id=r.user_id WHERE r.product_id=$1 ORDER BY r.created_at DESC LIMIT 50`,
        [pid],
      ),
    };
  });

  app.get('/seller/products', async (req) => {
    const user = await auth(req, 'seller');
    return q(`${LIST} WHERE p.seller_id=$1 AND p.active ORDER BY p.id DESC`, [user.id]);
  });

  async function save(sellerId: number, body: unknown, pid?: number) {
    const b = product.parse(body);
    return tx(async (c) => {
      if (!(await q('SELECT 1 FROM categories WHERE id=$1', [b.categoryId], c)).length) throw new HttpError(400, 'Catégorie inconnue');
      if (b.oldPrice && b.oldPrice <= b.price) throw new HttpError(400, 'L’ancien prix doit être supérieur au prix');
      const values = [b.title, b.description, b.categoryId, b.price, b.images, b.oldPrice ?? null];
      const [row] = pid
        ? await q(
            `UPDATE products SET title=$1, description=$2, category_id=$3, price=$4, images=$5, old_price=$6 WHERE id=$7 AND seller_id=$8 AND active RETURNING id`,
            [...values, pid, sellerId],
            c,
          )
        : await q(`INSERT INTO products (title, description, category_id, price, images, old_price, seller_id) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`, [...values, sellerId], c);
      if (!row) throw new HttpError(404, 'Article introuvable');
      const keep: number[] = [];
      for (const v of b.variants) {
        const [r] = await q(
          `INSERT INTO variants (product_id, size, color, stock) VALUES ($1,$2,$3,$4)
           ON CONFLICT (product_id, size, color) DO UPDATE SET stock=EXCLUDED.stock RETURNING id`,
          [row.id, v.size, v.color, v.stock],
          c,
        );
        keep.push(r.id);
      }
      await q('DELETE FROM variants WHERE product_id=$1 AND NOT (id = ANY($2))', [row.id, keep], c);
      return { id: row.id as number };
    });
  }

  app.post('/products', async (req, reply) => {
    const user = await auth(req, 'seller');
    reply.code(201);
    return save(user.id, req.body);
  });
  app.put<{ Params: { id: string } }>('/products/:id', async (req) => save((await auth(req, 'seller')).id, req.body, id.parse(req.params.id)));
  app.delete<{ Params: { id: string } }>('/products/:id', async (req) => {
    const user = await auth(req, 'seller', 'admin');
    const rows = await q(`UPDATE products SET active=FALSE WHERE id=$1 AND (seller_id=$2 OR $3) RETURNING id`, [
      id.parse(req.params.id),
      user.id,
      user.role === 'admin',
    ]);
    if (!rows.length) throw new HttpError(404, 'Article introuvable');
    return { ok: true };
  });

  app.post('/uploads', async (req, reply) => {
    await auth(req, 'seller');
    const file = await req.file();
    if (!file) throw new HttpError(400, 'Aucun fichier');
    const buf = await file.toBuffer();
    const ext = imageType(buf);
    if (!ext) throw new HttpError(400, 'Image JPEG, PNG ou WebP requise');
    const name = `${randomUUID()}.${ext}`;
    await writeFile(join(config.uploadDir, name), buf);
    reply.code(201);
    return { url: `/uploads/${name}` };
  });

  app.get('/favorites', async (req) => {
    const user = await auth(req, 'buyer');
    return q(`${LIST} JOIN favorites f ON f.product_id=p.id WHERE f.user_id=$1 AND p.active ORDER BY p.id DESC`, [user.id]);
  });
  app.put<{ Params: { id: string } }>('/favorites/:id', async (req) => {
    const user = await auth(req, 'buyer');
    await q('INSERT INTO favorites (user_id, product_id) SELECT $1, id FROM products WHERE id=$2 ON CONFLICT DO NOTHING', [user.id, id.parse(req.params.id)]);
    return { ok: true };
  });
  app.delete<{ Params: { id: string } }>('/favorites/:id', async (req) => {
    const user = await auth(req, 'buyer');
    await q('DELETE FROM favorites WHERE user_id=$1 AND product_id=$2', [user.id, id.parse(req.params.id)]);
    return { ok: true };
  });

  app.put<{ Params: { id: string } }>('/products/:id/review', async (req) => {
    const user = await auth(req, 'buyer');
    const pid = id.parse(req.params.id);
    const b = z.object({ rating: z.number().int().min(1).max(5), comment: z.string().max(1000).default('') }).parse(req.body);
    const bought = await q(
      `SELECT 1 FROM order_items i JOIN deliveries d ON d.order_id=i.order_id AND d.seller_id=i.seller_id
       WHERE i.product_id=$1 AND d.status='delivered' AND EXISTS (SELECT 1 FROM orders o WHERE o.id=i.order_id AND o.buyer_id=$2)`,
      [pid, user.id],
    );
    if (!bought.length) throw new HttpError(403, 'Avis réservé aux articles reçus');
    await q(
      `INSERT INTO reviews (user_id, product_id, rating, comment) VALUES ($1,$2,$3,$4)
       ON CONFLICT (user_id, product_id) DO UPDATE SET rating=$3, comment=$4, created_at=now()`,
      [user.id, pid, b.rating, b.comment],
    );
    return { ok: true };
  });
}
