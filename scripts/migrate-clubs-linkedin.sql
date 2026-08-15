-- Migration script for clubs enhancements
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS banner_url TEXT;
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS university TEXT;
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'Genel';
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS website_url TEXT;
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS instagram_url TEXT;
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS linkedin_url TEXT;

CREATE TABLE IF NOT EXISTS club_announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
  author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  media_urls TEXT[] DEFAULT '{}'::text[],
  is_pinned BOOLEAN DEFAULT false NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_club_announcements_club_id ON club_announcements(club_id);

ALTER TABLE club_announcements ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE policyname = 'Public read for club_announcements'
  ) THEN
    CREATE POLICY "Public read for club_announcements" ON club_announcements FOR SELECT USING (true);
  END IF;
END $$;
