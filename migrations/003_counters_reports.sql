-- Rate limits and per-account monthly usage live in one counters table
-- (visitor hashes are short-lived and scoped away from account subjects),
-- and generated reports are stored without raw birthdays or prompts.
CREATE TABLE IF NOT EXISTS usage_counters (
  scope TEXT NOT NULL,
  subject TEXT NOT NULL,
  operation TEXT NOT NULL,
  window_start TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  expires_at INTEGER NOT NULL,
  PRIMARY KEY (scope, subject, operation, window_start)
);
CREATE INDEX IF NOT EXISTS idx_usage_counters_expiry
  ON usage_counters(expires_at);

CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  request_key TEXT NOT NULL,
  input_digest TEXT NOT NULL,
  window_start TEXT NOT NULL,
  status TEXT NOT NULL,
  lease_until INTEGER,
  text TEXT,
  delivery_state TEXT,
  created_at INTEGER NOT NULL,
  UNIQUE (account_id, request_key)
);
CREATE INDEX IF NOT EXISTS idx_reports_status_lease
  ON reports(status, lease_until);
CREATE INDEX IF NOT EXISTS idx_reports_account_created
  ON reports(account_id, created_at);
