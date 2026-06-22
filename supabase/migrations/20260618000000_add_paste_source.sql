ALTER TABLE paste_events ADD COLUMN IF NOT EXISTS source text DEFAULT 'clipboard';
