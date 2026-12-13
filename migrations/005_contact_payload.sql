-- 005: contact messages carry the page path and a payload object with the
-- visitor's name, email and message (the inbox checker's expected shape).
ALTER TABLE shipsite_contact_messages RENAME TO shipsite_contact_messages_old;
CREATE TABLE shipsite_contact_messages (
  id TEXT PRIMARY KEY,
  path TEXT NOT NULL DEFAULT '',
  payload TEXT NOT NULL,
  created_at TEXT NOT NULL
);
INSERT INTO shipsite_contact_messages (id, path, payload, created_at)
SELECT id, '', json_object('email', email, 'message', message), created_at
  FROM shipsite_contact_messages_old;
DROP TABLE shipsite_contact_messages_old;
