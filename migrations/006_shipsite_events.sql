-- The measurement kit's record, in the table the platform's reviewer reads
-- (shipsite_events, one row per in-page event, id "evt_" + 16 hex). Written
-- by backend/events.mjs from POST /api/_site/events.
CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT NOT NULL,
  sid TEXT NOT NULL,
  props TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_shipsite_events_created
  ON shipsite_events(created_at);
