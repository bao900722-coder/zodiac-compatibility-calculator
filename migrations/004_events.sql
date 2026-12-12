-- The site's own record of in-page measurement events (page views and
-- tool steps), keyed by the measurement kit's short-lived session id.
CREATE TABLE IF NOT EXISTS site_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  path TEXT NOT NULL,
  sid TEXT NOT NULL,
  props TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_site_events_created
  ON site_events(created_at);
