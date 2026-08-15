-- Migration: 0005_add_account_status_and_ban_system.sql
-- Add account status enum, fields, RLS policies and trigger for user suspensions/bans

-- 1. Create account_status ENUM idempotently
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'account_status') THEN
        CREATE TYPE account_status AS ENUM ('active', 'warned', 'suspended', 'banned');
    END IF;
END $$;

-- 2. Add columns to users table idempotently
ALTER TABLE users ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active' NOT NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS account_status account_status DEFAULT 'active' NOT NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS suspended_until TIMESTAMPTZ NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS banned_until TIMESTAMPTZ NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS ban_reason TEXT NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS ban_description TEXT NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS banned_by TEXT NULL REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS banned_at TIMESTAMPTZ NULL;

-- 3. Helper function to check if a user is allowed to write content (not banned or currently suspended)
CREATE OR REPLACE FUNCTION is_user_allowed_to_write(user_id_input TEXT)
RETURNS BOOLEAN AS $$
DECLARE
    u_status TEXT;
    u_acc_status account_status;
    u_until TIMESTAMPTZ;
BEGIN
    IF user_id_input IS NULL THEN
        RETURN FALSE;
    END IF;

    SELECT status, account_status, COALESCE(banned_until, suspended_until) INTO u_status, u_acc_status, u_until
    FROM users
    WHERE id = user_id_input;

    IF u_status = 'banned' OR u_acc_status = 'banned' THEN
        RETURN FALSE;
    END IF;

    IF (u_status = 'suspended' OR u_acc_status = 'suspended') AND (u_until IS NULL OR u_until > now()) THEN
        RETURN FALSE;
    END IF;

    RETURN TRUE;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- 4. Trigger function to block banned or suspended users from inserting or updating content
CREATE OR REPLACE FUNCTION check_user_not_banned_trigger()
RETURNS TRIGGER AS $$
DECLARE
    target_user_id TEXT;
BEGIN
    IF (TG_OP = 'INSERT' OR TG_OP = 'UPDATE') THEN
        -- Extract target user ID column
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = TG_TABLE_NAME AND column_name = 'author_id') THEN
            target_user_id := NEW.author_id;
        ELSIF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = TG_TABLE_NAME AND column_name = 'user_id') THEN
            target_user_id := NEW.user_id;
        END IF;

        IF target_user_id IS NOT NULL AND NOT is_user_allowed_to_write(target_user_id) THEN
            RAISE EXCEPTION 'Hesabınız askıya alındığı veya kapatıldığı için içerik oluşturamazsınız.' USING ERRCODE = '42501';
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 5. Attach triggers to content tables
DROP TRIGGER IF EXISTS trg_check_banned_articles ON articles;
CREATE TRIGGER trg_check_banned_articles BEFORE INSERT OR UPDATE ON articles FOR EACH ROW EXECUTE FUNCTION check_user_not_banned_trigger();

DROP TRIGGER IF EXISTS trg_check_banned_projects ON projects;
CREATE TRIGGER trg_check_banned_projects BEFORE INSERT OR UPDATE ON projects FOR EACH ROW EXECUTE FUNCTION check_user_not_banned_trigger();

DROP TRIGGER IF EXISTS trg_check_banned_posts ON posts;
CREATE TRIGGER trg_check_banned_posts BEFORE INSERT OR UPDATE ON posts FOR EACH ROW EXECUTE FUNCTION check_user_not_banned_trigger();

DROP TRIGGER IF EXISTS trg_check_banned_project_comments ON project_comments;
CREATE TRIGGER trg_check_banned_project_comments BEFORE INSERT OR UPDATE ON project_comments FOR EACH ROW EXECUTE FUNCTION check_user_not_banned_trigger();

DROP TRIGGER IF EXISTS trg_check_banned_post_comments ON post_comments;
CREATE TRIGGER trg_check_banned_post_comments BEFORE INSERT OR UPDATE ON post_comments FOR EACH ROW EXECUTE FUNCTION check_user_not_banned_trigger();

DROP TRIGGER IF EXISTS trg_check_banned_forum_threads ON forum_threads;
CREATE TRIGGER trg_check_banned_forum_threads BEFORE INSERT OR UPDATE ON forum_threads FOR EACH ROW EXECUTE FUNCTION check_user_not_banned_trigger();

DROP TRIGGER IF EXISTS trg_check_banned_forum_entries ON forum_entries;
CREATE TRIGGER trg_check_banned_forum_entries BEFORE INSERT OR UPDATE ON forum_entries FOR EACH ROW EXECUTE FUNCTION check_user_not_banned_trigger();

-- 6. Add/Update RLS Policies for content write access
DO $$ BEGIN
    -- Articles
    IF EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Owner write for articles') THEN
        DROP POLICY "Owner write for articles" ON articles;
    END IF;
    CREATE POLICY "Owner write for articles" ON articles FOR ALL
        USING (auth.uid()::text = author_id AND is_user_allowed_to_write(auth.uid()::text));

    -- Projects
    IF EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Owner write for projects') THEN
        DROP POLICY "Owner write for projects" ON projects;
    END IF;
    CREATE POLICY "Owner write for projects" ON projects FOR ALL
        USING (auth.uid()::text = author_id AND is_user_allowed_to_write(auth.uid()::text));

    -- Posts
    IF EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Owner write for posts') THEN
        DROP POLICY "Owner write for posts" ON posts;
    END IF;
    CREATE POLICY "Owner write for posts" ON posts FOR ALL
        USING (auth.uid()::text = author_id AND is_user_allowed_to_write(auth.uid()::text));

    -- Project Comments
    IF EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Owner write for project_comments') THEN
        DROP POLICY "Owner write for project_comments" ON project_comments;
    END IF;
    CREATE POLICY "Owner write for project_comments" ON project_comments FOR ALL
        USING (auth.uid()::text = author_id AND is_user_allowed_to_write(auth.uid()::text));

    -- Post Comments
    IF EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Owner write for post_comments') THEN
        DROP POLICY "Owner write for post_comments" ON post_comments;
    END IF;
    CREATE POLICY "Owner write for post_comments" ON post_comments FOR ALL
        USING (auth.uid()::text = author_id AND is_user_allowed_to_write(auth.uid()::text));

    -- Forum Threads
    IF EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Owner write for forum_threads') THEN
        DROP POLICY "Owner write for forum_threads" ON forum_threads;
    END IF;
    CREATE POLICY "Owner write for forum_threads" ON forum_threads FOR ALL
        USING (auth.uid()::text = author_id AND is_user_allowed_to_write(auth.uid()::text));

    -- Forum Entries
    IF EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Owner write for forum_entries') THEN
        DROP POLICY "Owner write for forum_entries" ON forum_entries;
    END IF;
    CREATE POLICY "Owner write for forum_entries" ON forum_entries FOR ALL
        USING (auth.uid()::text = author_id AND is_user_allowed_to_write(auth.uid()::text));
END $$;
