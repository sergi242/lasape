import { buildApp } from './app.ts';
import { config } from './config.ts';
import { migrate } from './db.ts';
import { expireOrders } from './orders.ts';

await migrate();
const app = await buildApp();
await app.listen({ port: config.port, host: '0.0.0.0' });
setInterval(() => void expireOrders().catch((e) => app.log.error(e)), 5 * 60_000).unref();
