-- Unified /api/pay/ tables (customer-account mapping, subscription
-- entitlements, processed events, checkout-session reuse) plus the Studio
-- contact-message table. No card numbers are stored anywhere; entitlements
-- key on the account (Google sub), never on an email address.
CREATE TABLE IF NOT EXISTS pay_customers (
  user_sub TEXT PRIMARY KEY,
  stripe_customer_id TEXT NOT NULL UNIQUE,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS pay_entitlements (
  user_sub TEXT PRIMARY KEY,
  tier TEXT,
  period TEXT,
  status TEXT,
  current_period_start INTEGER,
  current_period_end INTEGER,
  price_id TEXT,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS pay_events (
  event_id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  received_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS pay_checkouts (
  request_key TEXT NOT NULL,
  user_sub TEXT NOT NULL,
  price_id TEXT NOT NULL,
  checkout_url TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (request_key, user_sub)
);

CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_contact_messages_created
  ON shipsite_contact_messages(created_at);
