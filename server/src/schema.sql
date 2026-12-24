CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('buyer','seller','courier','admin')),
  approved BOOLEAN NOT NULL DEFAULT TRUE,
  address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  seller_id INT NOT NULL REFERENCES users(id),
  category_id INT NOT NULL REFERENCES categories(id),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price INT NOT NULL CHECK (price > 0),
  images TEXT[] NOT NULL DEFAULT '{}',
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS variants (
  id SERIAL PRIMARY KEY,
  product_id INT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  size TEXT NOT NULL,
  color TEXT NOT NULL,
  stock INT NOT NULL CHECK (stock >= 0),
  UNIQUE (product_id, size, color)
);
CREATE TABLE IF NOT EXISTS cart_items (
  user_id INT NOT NULL REFERENCES users(id),
  variant_id INT NOT NULL REFERENCES variants(id) ON DELETE CASCADE,
  quantity INT NOT NULL CHECK (quantity > 0),
  PRIMARY KEY (user_id, variant_id)
);
CREATE TABLE IF NOT EXISTS favorites (
  user_id INT NOT NULL REFERENCES users(id),
  product_id INT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, product_id)
);
CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  buyer_id INT NOT NULL REFERENCES users(id),
  status TEXT NOT NULL DEFAULT 'pending_payment'
    CHECK (status IN ('pending_payment','paid','delivered','cancelled')),
  address TEXT NOT NULL,
  items_total INT NOT NULL,
  delivery_total INT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id INT NOT NULL REFERENCES orders(id),
  product_id INT NOT NULL REFERENCES products(id),
  variant_id INT REFERENCES variants(id) ON DELETE SET NULL,
  seller_id INT NOT NULL REFERENCES users(id),
  title TEXT NOT NULL,
  size TEXT NOT NULL,
  color TEXT NOT NULL,
  unit_price INT NOT NULL,
  quantity INT NOT NULL
);
CREATE TABLE IF NOT EXISTS payments (
  reference UUID PRIMARY KEY,
  order_id INT NOT NULL REFERENCES orders(id),
  phone TEXT NOT NULL,
  amount INT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','successful','failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- Une livraison par vendeur et par commande (points de collecte différents).
CREATE TABLE IF NOT EXISTS deliveries (
  id SERIAL PRIMARY KEY,
  order_id INT NOT NULL REFERENCES orders(id),
  seller_id INT NOT NULL REFERENCES users(id),
  courier_id INT REFERENCES users(id),
  status TEXT NOT NULL DEFAULT 'preparing'
    CHECK (status IN ('preparing','ready','assigned','picked_up','delivered')),
  code TEXT NOT NULL,
  code_attempts INT NOT NULL DEFAULT 0,
  fee INT NOT NULL,
  UNIQUE (order_id, seller_id)
);
CREATE TABLE IF NOT EXISTS reviews (
  user_id INT NOT NULL REFERENCES users(id),
  product_id INT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, product_id)
);
-- Colonnes ajoutées après coup : IF NOT EXISTS pour les bases existantes.
ALTER TABLE products ADD COLUMN IF NOT EXISTS old_price INT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ;
ALTER TABLE deliveries ADD COLUMN IF NOT EXISTS ready_at TIMESTAMPTZ;
ALTER TABLE deliveries ADD COLUMN IF NOT EXISTS assigned_at TIMESTAMPTZ;
ALTER TABLE deliveries ADD COLUMN IF NOT EXISTS picked_up_at TIMESTAMPTZ;
ALTER TABLE deliveries ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMPTZ;
CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id),
  message TEXT NOT NULL,
  order_id INT REFERENCES orders(id),
  read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO categories (name) VALUES
  ('Femme'),('Homme'),('Enfant'),('Chaussures'),('Sacs'),('Accessoires'),('Traditionnel & Pagne')
ON CONFLICT DO NOTHING;
