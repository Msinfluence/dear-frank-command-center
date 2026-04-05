-- Phase 4: Sales tracking with Stripe integration
-- Products, Orders, and Order Items tables

-- Products table: digital products and physical prints
CREATE TABLE products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stripe_product_id text UNIQUE,
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text,
  price_cents integer NOT NULL,
  currency text NOT NULL DEFAULT 'gbp',
  product_type text NOT NULL CHECK (product_type IN ('digital', 'physical', 'subscription')),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Orders table: payment intent tracking
CREATE TABLE orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stripe_session_id text UNIQUE,
  stripe_payment_intent_id text,
  customer_email text NOT NULL,
  customer_name text,
  amount_total_cents integer NOT NULL,
  currency text NOT NULL DEFAULT 'gbp',
  status text NOT NULL CHECK (status IN ('pending', 'paid', 'refunded', 'failed')) DEFAULT 'pending',
  utm_source text,
  utm_medium text,
  utm_campaign text,
  referrer_path text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  paid_at timestamp with time zone
);

-- Order items: line items per order
CREATE TABLE order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  quantity integer NOT NULL DEFAULT 1,
  unit_price_cents integer NOT NULL,
  subtotal_cents integer NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Indexes for common queries
CREATE INDEX idx_orders_created_at ON orders(created_at DESC);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_stripe_session_id ON orders(stripe_session_id);
CREATE INDEX idx_orders_utm ON orders(utm_source, utm_campaign);
CREATE INDEX idx_order_items_order_id ON order_items(order_id);
CREATE INDEX idx_order_items_product_id ON order_items(product_id);
CREATE INDEX idx_products_slug ON products(slug);

-- Seed placeholder products
INSERT INTO products (name, slug, description, price_cents, product_type, is_active)
VALUES
  (
    'Memorial Keepsake Box',
    'memorial-keepsake-box',
    'A beautifully designed digital guide to creating lasting memories of your beloved pet.',
    2900,
    'digital',
    true
  ),
  (
    'Grief Journey Guide (PDF)',
    'grief-journey-guide-pdf',
    'A comprehensive 30-page guide to navigating pet loss with compassion and grace.',
    900,
    'digital',
    true
  ),
  (
    'Custom Pet Portrait',
    'custom-pet-portrait',
    'A bespoke commissioned portrait of your pet, hand-illustrated and printed on premium paper.',
    4900,
    'physical',
    true
  );
