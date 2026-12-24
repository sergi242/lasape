import { readFileSync } from 'node:fs';
import pg from 'pg';
import bcrypt from 'bcryptjs';
import { config } from './config.ts';

export const pool = new pg.Pool({ connectionString: config.databaseUrl });

export async function q<T = any>(sql: string, params: unknown[] = [], client: pg.Pool | pg.PoolClient = pool): Promise<T[]> {
  return (await client.query(sql, params)).rows as T[];
}

export async function tx<T>(fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    const out = await fn(c);
    await c.query('COMMIT');
    return out;
  } catch (e) {
    await c.query('ROLLBACK');
    throw e;
  } finally {
    c.release();
  }
}

export async function notify(userIds: number[], message: string, orderId: number | null = null, client: pg.Pool | pg.PoolClient = pool) {
  await q('INSERT INTO notifications (user_id, message, order_id) SELECT unnest($1::int[]), $2, $3', [userIds, message, orderId], client);
}

export async function migrate() {
  await pool.query(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
  const { ADMIN_PHONE, ADMIN_PASSWORD } = process.env;
  if (ADMIN_PHONE && ADMIN_PASSWORD) {
    await q(
      `INSERT INTO users (name, phone, password_hash, role) VALUES ('Admin', $1, $2, 'admin') ON CONFLICT (phone) DO NOTHING`,
      [ADMIN_PHONE, await bcrypt.hash(ADMIN_PASSWORD, 12)],
    );
  }
}
