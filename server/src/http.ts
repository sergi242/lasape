import type { FastifyRequest } from 'fastify';
import { q } from './db.ts';

export class HttpError extends Error {
  statusCode: number;
  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

export type Role = 'buyer' | 'seller' | 'courier' | 'admin';
export type User = { id: number; name: string; phone: string; role: Role; approved: boolean; address: string | null };

// Le rôle est relu en base : un retrait d'approbation prend effet immédiatement.
export async function auth(req: FastifyRequest, ...roles: Role[]): Promise<User> {
  let id: number;
  try {
    id = (await req.jwtVerify<{ id: number }>()).id;
  } catch {
    throw new HttpError(401, 'Connexion requise');
  }
  const [user] = await q<User>('SELECT id, name, phone, role, approved, address FROM users WHERE id=$1', [id]);
  if (!user) throw new HttpError(401, 'Connexion requise');
  if (roles.length && !roles.includes(user.role)) throw new HttpError(403, 'Accès refusé');
  if (roles.includes('courier') && user.role === 'courier' && !user.approved)
    throw new HttpError(403, 'Compte livreur en attente de validation');
  return user;
}
