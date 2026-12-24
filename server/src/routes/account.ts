import type { FastifyInstance } from 'fastify';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { notify, q } from '../db.ts';
import { auth, HttpError } from '../http.ts';

const phone = z.string().trim().regex(/^\+?\d{8,15}$/, 'Numéro invalide');
const register = z.object({
  name: z.string().trim().min(2).max(80),
  phone,
  password: z.string().min(8, '8 caractères minimum').max(72),
  role: z.enum(['buyer', 'seller', 'courier']),
});
const PUBLIC = 'id, name, phone, role, approved, address';

export default async function account(app: FastifyInstance) {
  const limit = { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } };

  app.post('/auth/register', limit, async (req, reply) => {
    const b = register.parse(req.body);
    const [user] = await q(
      `INSERT INTO users (name, phone, password_hash, role, approved) VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (phone) DO NOTHING RETURNING ${PUBLIC}`,
      [b.name, b.phone, await bcrypt.hash(b.password, 12), b.role, b.role !== 'courier'],
    );
    if (!user) throw new HttpError(409, 'Ce numéro a déjà un compte');
    reply.code(201);
    return { token: app.jwt.sign({ id: user.id }), user };
  });

  app.post('/auth/login', limit, async (req) => {
    const b = z.object({ phone, password: z.string().max(72) }).parse(req.body);
    const [row] = await q(`SELECT ${PUBLIC}, password_hash FROM users WHERE phone=$1`, [b.phone]);
    if (!row || !(await bcrypt.compare(b.password, row.password_hash))) throw new HttpError(401, 'Numéro ou mot de passe incorrect');
    const { password_hash, ...user } = row;
    return { token: app.jwt.sign({ id: user.id }), user };
  });

  app.get('/me', (req) => auth(req));

  app.put('/me', async (req) => {
    const user = await auth(req);
    const b = z.object({ name: z.string().trim().min(2).max(80).optional(), address: z.string().trim().min(5).max(300).optional() }).parse(req.body);
    const [u] = await q(`UPDATE users SET name=COALESCE($1,name), address=COALESCE($2,address) WHERE id=$3 RETURNING ${PUBLIC}`, [b.name, b.address, user.id]);
    return u;
  });

  app.put('/me/password', limit, async (req) => {
    const user = await auth(req);
    const b = z.object({ current: z.string().max(72), password: z.string().min(8, '8 caractères minimum').max(72) }).parse(req.body);
    const [row] = await q('SELECT password_hash FROM users WHERE id=$1', [user.id]);
    if (!(await bcrypt.compare(b.current, row.password_hash))) throw new HttpError(400, 'Mot de passe actuel incorrect');
    await q('UPDATE users SET password_hash=$1 WHERE id=$2', [await bcrypt.hash(b.password, 12), user.id]);
    return { ok: true };
  });

  app.get('/notifications', async (req) => {
    const user = await auth(req);
    return q('SELECT id, message, order_id, read, created_at FROM notifications WHERE user_id=$1 ORDER BY id DESC LIMIT 50', [user.id]);
  });
  app.post('/notifications/read', async (req) => {
    const user = await auth(req);
    await q('UPDATE notifications SET read=TRUE WHERE user_id=$1', [user.id]);
    return { ok: true };
  });

  app.get('/admin/couriers', async (req) => {
    await auth(req, 'admin');
    return q(`SELECT ${PUBLIC} FROM users WHERE role='courier' ORDER BY approved, id DESC`);
  });

  app.put<{ Params: { id: string } }>('/admin/couriers/:id', async (req) => {
    await auth(req, 'admin');
    const { approved } = z.object({ approved: z.boolean() }).parse(req.body);
    const [u] = await q(`UPDATE users SET approved=$1 WHERE id=$2 AND role='courier' RETURNING ${PUBLIC}`, [approved, z.coerce.number().int().parse(req.params.id)]);
    if (!u) throw new HttpError(404, 'Livreur introuvable');
    if (approved) await notify([u.id], 'Votre compte livreur est validé');
    return u;
  });
}
