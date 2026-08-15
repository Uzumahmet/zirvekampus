-- Migration: 0006_clubs_linkedin_enhancements.sql
-- LinkedIn-style club page features: university, category, social links, cover banners & announcements

-- 1. Add missing columns to clubs table
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS banner_url TEXT;
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS university TEXT;
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'Genel';
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS website_url TEXT;
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS instagram_url TEXT;
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS linkedin_url TEXT;

-- 2. Create club_announcements table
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

-- Index for fast query
CREATE INDEX IF NOT EXISTS idx_club_announcements_club_id ON club_announcements(club_id);

-- Enable RLS & Add Public Read Policy
ALTER TABLE club_announcements ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE policyname = 'Public read for club_announcements'
  ) THEN
    CREATE POLICY "Public read for club_announcements" ON club_announcements FOR SELECT USING (true);
  END IF;
END $$;
