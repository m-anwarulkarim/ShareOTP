-- Migration number: 0004
-- Free Regex / All-notification support + per-grant content_mode and show_body controls

ALTER TABLE code_mails ADD COLUMN code_type TEXT NOT NULL DEFAULT 'otp';
ALTER TABLE code_mails ADD COLUMN message_preview TEXT;

ALTER TABLE grants ADD COLUMN content_mode TEXT NOT NULL DEFAULT 'otp_and_link';
ALTER TABLE grants ADD COLUMN show_body INTEGER NOT NULL DEFAULT 0;

CREATE INDEX idx_code_mails_type ON code_mails (code_type);
