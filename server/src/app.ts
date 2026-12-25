import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import multipart from '@fastify/multipart';
import rateLimit from '@fastify/rate-limit';
import fastifyStatic from '@fastify/static';
import { ZodError } from 'zod';
import { config } from './config.ts';
import account from './routes/account.ts';
import catalog from './routes/catalog.ts';
import shopping from './routes/shopping.ts';
import delivery from './routes/delivery.ts';

export async function buildApp({ logger = true } = {}) {
  const app = Fastify({ logger });
  mkdirSync(config.uploadDir, { recursive: true });
  await app.register(cors, { origin: config.corsOrigin, methods: ['GET', 'POST', 'PUT', 'DELETE'] });
  await app.register(jwt, { secret: config.jwtSecret, sign: { expiresIn: '7d' } });
  await app.register(rateLimit, { global: false });
  await app.register(multipart, { limits: { fileSize: 5 * 1024 * 1024, files: 1 } });
  await app.register(fastifyStatic, { root: resolve(config.uploadDir), prefix: '/uploads/' });
  // Application d'administration, distincte de l'application mobile.
  await app.register(fastifyStatic, { root: fileURLToPath(new URL('../../admin', import.meta.url)), prefix: '/back-office/', decorateReply: false });

  app.setErrorHandler((err: any, req, reply) => {
    if (err instanceof ZodError) return reply.code(400).send({ error: err.issues[0].message, field: err.issues[0].path.join('.') });
    const status = err.statusCode ?? 500;
    if (status >= 500) req.log.error(err);
    reply.code(status).send({ error: status === 500 ? 'Erreur serveur' : err.message });
  });

  await app.register(account);
  await app.register(catalog);
  await app.register(shopping);
  await app.register(delivery);
  return app;
}
