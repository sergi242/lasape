// Démo locale : PostgreSQL embarqué + comptes et articles d'exemple. Ne pas utiliser en production.
import { randomBytes } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import EmbeddedPostgres from 'embedded-postgres';
import bcrypt from 'bcryptjs';

const path = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const dir = path('../.demo-v2/');
const dataDir = `${dir}db`;
mkdirSync(`${dir}uploads`, { recursive: true });
const secretFile = `${dir}secret`;
if (!existsSync(secretFile)) writeFileSync(secretFile, randomBytes(32).toString('hex'));

const PG_PORT = 5433;
const postgres = new EmbeddedPostgres({
  databaseDir: dataDir,
  user: 'lasape',
  password: 'lasape',
  port: PG_PORT,
  persistent: true,
  // UTF-8 explicite : sous Windows l'encodage par défaut casse les accents.
  initdbFlags: ['--encoding=UTF8', '--locale=C'],
  // PostgreSQL refuse de tourner en root (Linux).
  createPostgresUser: process.getuid?.() === 0,
  onLog: () => {},
  onError: (e: unknown) => console.error(e),
});

const fresh = !existsSync(`${dataDir}/PG_VERSION`);
if (fresh) await postgres.initialise();
await postgres.start();
if (fresh) await postgres.createDatabase('lasape');

Object.assign(process.env, {
  DATABASE_URL: `postgres://lasape:lasape@localhost:${PG_PORT}/lasape`,
  JWT_SECRET: readFileSync(secretFile, 'utf8'),
  UPLOAD_DIR: `${dir}uploads`,
  MOMO_MODE: 'mock',
});

const { migrate, q } = await import('./db.ts');
const { buildApp } = await import('./app.ts');
const { config } = await import('./config.ts');
await migrate();

const PASSWORD = 'demo1234';
const accounts = [
  ['Admin', '+242060000001', 'admin'],
  ['Boutique Mwana', '+242060000002', 'seller'],
  ['Grace', '+242060000003', 'buyer'],
  ['Junior Livreur', '+242060000004', 'courier'],
];
if (!(await q('SELECT 1 FROM users LIMIT 1')).length) {
  const hash = await bcrypt.hash(PASSWORD, 12);
  for (const [name, phone, role] of accounts)
    await q('INSERT INTO users (name, phone, password_hash, role, address) VALUES ($1,$2,$3,$4,$5)', [
      name, phone, hash, role, role === 'seller' ? 'Marché Total, Bacongo' : null,
    ]);
  const [seller] = await q(`SELECT id FROM users WHERE role='seller'`);
  const sizes = { costume: ['48', '50', '52'], pointure: ['37', '38', '39'], unique: ['Unique'], vetement: ['M', 'L', 'XL'] };
  const products: [string, string, number, string, keyof typeof sizes, number?][] = [
    ['Cravate Violette', 'Accessoires', 3500, 'cravate-violette', 'unique'],
    ['Robe de fête fillette', 'Enfant', 9000, 'robe-fillette', 'vetement'],
    ['Haut Corail', 'Femme', 7500, 'haut-corail', 'vetement', 9500],
    ['Chapeau Fedora', 'Accessoires', 8000, 'chapeau-fedora', 'unique'],
    ['Sandales Vertes', 'Chaussures', 15000, 'sandales-vertes', 'pointure'],
    ['Sandales Dorées', 'Chaussures', 18000, 'sandales-dorees', 'pointure', 24000],
    ['Sac Gris Perle', 'Sacs', 14000, 'sac-gris', 'unique'],
    ['Sac brodé Violette', 'Sacs', 12500, 'sac-brode', 'unique'],
    ['Costume Noir', 'Homme', 55000, 'costume-noir', 'costume'],
    ['Costume Prune', 'Homme', 45000, 'costume-prune', 'costume', 60000],
  ];
  for (const [title, category, price, image, size, oldPrice] of products) {
    copyFileSync(path(`../demo/${image}.jpg`), `${dir}uploads/${image}.jpg`);
    const [p] = await q(
      `INSERT INTO products (seller_id, category_id, title, description, price, old_price, images)
       VALUES ($1, (SELECT id FROM categories WHERE name=$2), $3, 'Article de démonstration.', $4, $5, $6) RETURNING id`,
      [seller.id, category, title, price, oldPrice ?? null, [`/uploads/${image}.jpg`]],
    );
    for (const x of sizes[size]) await q(`INSERT INTO variants (product_id, size, color, stock) VALUES ($1,$2,'Original',10)`, [p.id, x]);
  }
}

const app = await buildApp({ logger: false });
await app.listen({ port: config.port, host: '0.0.0.0' });

console.log(`\nAPI de démo prête sur le port ${config.port}. Comptes (mot de passe : ${PASSWORD}) :`);
for (const [name, phone, role] of accounts) console.log(`  ${role.padEnd(8)} ${phone}  ${name}`);
console.log('Administration (validation des livreurs) : http://localhost:3000/back-office/');

for (const signal of ['SIGINT', 'SIGTERM'] as const)
  process.once(signal, async () => {
    await app.close();
    await postgres.stop();
    process.exit(0);
  });
