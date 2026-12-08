-- Migration number: 0005
-- Per-user API key access flag (default 0 = disabled for regular users; admins always allowed)

ALTER TABLE users ADD COLUMN allow_api_keys INTEGER NOT NULL DEFAULT 0;
