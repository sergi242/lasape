import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';

process.env.DATABASE_URL ??= 'postgres://lasape:lasape@localhost:5432/lasape_test';
process.env.JWT_SECRET = 'x'.repeat(40);
process.env.MOMO_MODE = 'mock';
process.env.UPLOAD_DIR = '/tmp/lasape-test-uploads';
process.env.ADMIN_PHONE = '+242060000001';
process.env.ADMIN_PASSWORD = 'adminpass123';

const { buildApp } = await import('../src/app.ts');
const { migrate, pool } = await import('../src/db.ts');
const { expireOrders } = await import('../src/orders.ts');

let app: Awaited<ReturnType<typeof buildApp>>;
before(async () => {
  await pool.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public');
  await migrate();
  app = await buildApp({ logger: false });
});
after(async () => {
  await app.close();
  await pool.end();
});

async function call(method: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, token?: string, payload?: object) {
  const res = await app.inject({ method, url, payload, headers: token ? { authorization: `Bearer ${token}` } : {} });
  return { status: res.statusCode, body: res.json() };
}

test('parcours complet : vente, paiement MoMo, livraison, avis', async () => {
  const signup = async (role: string, phone: string) =>
    (await call('POST', '/auth/register', undefined, { name: role, phone, password: 'password123', role })).body;
  const seller = await signup('seller', '+242060000010');
  const buyer = await signup('buyer', '+242060000011');
  const courier = await signup('courier', '+242060000012');

  assert.equal((await call('POST', '/auth/register', undefined, { name: 'xx', phone: '+242060000099', password: 'password123', role: 'admin' })).status, 400);

  const body = { title: 'Chemise wax', categoryId: 2, price: 5000, variants: [{ size: 'M', color: 'Bleu', stock: 2 }] };
  assert.equal((await call('POST', '/products', buyer.token, body)).status, 403);
  const { body: product } = await call('POST', '/products', seller.token, body);
  assert.equal((await call('GET', '/products?search=wax&category=2&size=M')).body.length, 1);
  assert.equal((await call('GET', '/products?search=%25')).body.length, 0);

  const variant = (await call('GET', `/products/${product.id}`)).body.variants[0];
  // Chaque rôle est limité à ses actions.
  for (const token of [seller.token, courier.token]) {
    assert.equal((await call('PUT', `/cart/${variant.id}`, token, { quantity: 1 })).status, 403);
    assert.equal((await call('POST', '/orders', token, { address: 'Poto-Poto, rue 12' })).status, 403);
    assert.equal((await call('GET', '/favorites', token)).status, 403);
  }
  assert.equal((await call('GET', '/seller/deliveries', buyer.token)).status, 403);
  assert.equal((await call('GET', '/courier/deliveries', seller.token)).status, 403);
  assert.equal((await call('PUT', `/cart/${variant.id}`, buyer.token, { quantity: 3 })).status, 409);
  await call('PUT', `/cart/${variant.id}`, buyer.token, { quantity: 2 });
  const { body: order } = await call('POST', '/orders', buyer.token, { address: 'Poto-Poto, rue 12' });
  assert.equal((await call('GET', `/products/${product.id}`)).body.stock, 0);

  // Échec de paiement puis nouvel essai.
  assert.equal((await call('POST', `/orders/${order.id}/pay`, buyer.token, { phone: '+242060000000' })).status, 202);
  assert.equal((await call('GET', `/orders/${order.id}`, buyer.token)).body.status, 'pending_payment');
  await call('POST', `/orders/${order.id}/pay`, buyer.token, { phone: '+242060000011' });
  const paid = (await call('GET', `/orders/${order.id}`, buyer.token)).body;
  assert.equal(paid.status, 'paid');
  assert.equal(paid.items_total + paid.delivery_total, 11000);
  assert.equal((await call('POST', `/orders/${order.id}/cancel`, buyer.token)).status, 409);
  assert.equal((await call('GET', `/orders/${order.id}`, seller.token)).status, 403);

  const [d] = paid.deliveries;
  assert.equal((await call('POST', `/seller/deliveries/${d.id}/ready`, seller.token)).status, 200);
  assert.equal((await call('GET', '/courier/available', courier.token)).status, 403);
  assert.equal((await app.inject({ url: '/back-office/' })).statusCode, 200);
  const admin = (await call('POST', '/auth/login', undefined, { phone: '+242060000001', password: 'adminpass123' })).body;
  await call('PUT', `/admin/couriers/${courier.user.id}`, admin.token, { approved: true });
  const available = (await call('GET', '/courier/available', courier.token)).body;
  assert.equal(available.length, 1);
  assert.equal(available[0].dropoff_address, undefined);
  assert.equal((await call('PUT', `/products/${product.id}/review`, buyer.token, { rating: 5 })).status, 403);

  await call('POST', `/courier/deliveries/${d.id}/accept`, courier.token);
  assert.equal((await call('POST', `/courier/deliveries/${d.id}/accept`, courier.token)).status, 409);
  await call('POST', `/courier/deliveries/${d.id}/pickup`, courier.token);
  const wrong = d.code === '000000' ? '111111' : '000000';
  assert.equal((await call('POST', `/courier/deliveries/${d.id}/deliver`, courier.token, { code: wrong })).status, 400);
  assert.equal((await call('POST', `/courier/deliveries/${d.id}/deliver`, courier.token, { code: d.code })).status, 200);
  assert.equal((await call('GET', `/orders/${order.id}`, buyer.token)).body.status, 'delivered');
  assert.equal((await call('PUT', `/products/${product.id}/review`, buyer.token, { rating: 5 })).status, 200);
  assert.equal((await call('GET', '/seller/stats', seller.token)).body.earnings, 9000);
  const notes = (await call('GET', '/notifications', buyer.token)).body;
  assert.equal(notes.length, 4);
  assert.match(notes[0].message, /livré/);
});

test('stock : pas de survente, et une commande impayée expire', async () => {
  const login = async (phone: string) => (await call('POST', '/auth/login', undefined, { phone, password: 'password123' })).body.token;
  const seller = await login('+242060000010');
  const buyer = await login('+242060000011');
  const { body: product } = await call('POST', '/products', seller, { title: 'Sac', categoryId: 5, price: 100, variants: [{ size: 'U', color: 'Noir', stock: 1 }] });
  const variant = (await call('GET', `/products/${product.id}`)).body.variants[0];
  const other = (await call('POST', '/auth/register', undefined, { name: 'autre', phone: '+242060000013', password: 'password123', role: 'buyer' })).body.token;
  await call('PUT', `/cart/${variant.id}`, buyer, { quantity: 1 });
  await call('PUT', `/cart/${variant.id}`, other, { quantity: 1 });

  const results = await Promise.all([buyer, other].map((t) => call('POST', '/orders', t, { address: 'Bacongo, avenue 3' })));
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);

  await expireOrders(0);
  assert.equal((await call('GET', `/products/${product.id}`)).body.stock, 1);
});

test('promos et commande d’une partie du panier', async () => {
  const login = async (phone: string) => (await call('POST', '/auth/login', undefined, { phone, password: 'password123' })).body.token;
  const seller = await login('+242060000010');
  const buyer = await login('+242060000011');
  const make = (title: string, extra = {}) =>
    call('POST', '/products', seller, { title, categoryId: 1, price: 1000, variants: [{ size: 'M', color: 'Noir', stock: 5 }], ...extra });
  assert.equal((await make('Faux rabais', { oldPrice: 500 })).status, 400);
  const promo = (await make('Promo', { oldPrice: 2000 })).body;
  const plain = (await make('Normal')).body;
  assert.deepEqual((await call('GET', '/products?deals=1')).body.map((p: any) => p.id), [promo.id]);
  const variant = async (pid: number) => (await call('GET', `/products/${pid}`)).body.variants[0].id;
  const [a, b] = [await variant(promo.id), await variant(plain.id)];
  await call('PUT', `/cart/${a}`, buyer, { quantity: 1 });
  await call('PUT', `/cart/${b}`, buyer, { quantity: 1 });
  assert.equal((await call('POST', '/orders', buyer, { address: 'Ouenzé, rue 4', variantIds: [a] })).status, 201);
  assert.deepEqual((await call('GET', '/cart', buyer)).body.map((i: any) => i.variant_id), [b]);
});
