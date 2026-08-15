-- Migration: 0004_add_unique_constraints_and_triggers.sql
-- 1. club_handover_approvals tablosuna (handover_id, user_id) UNIQUE kısıtı ekle
DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'club_handover_approvals_handover_user_unique'
    ) THEN
        ALTER TABLE club_handover_approvals 
        ADD CONSTRAINT club_handover_approvals_handover_user_unique UNIQUE (handover_id, user_id);
    END IF;
END $$;

-- 2. base_email hesap sınırı için atomik DB trigger'ı
CREATE OR REPLACE FUNCTION check_base_email_account_limit()
RETURNS TRIGGER AS $$
DECLARE
    account_count INTEGER;
BEGIN
    IF NEW.base_email IS NOT NULL AND NEW.base_email <> '' THEN
        SELECT COUNT(*) INTO account_count
        FROM users
        WHERE base_email = NEW.base_email AND id <> NEW.id;

        IF account_count >= 3 THEN
            RAISE EXCEPTION 'Bu e-posta adresi ile en fazla 3 hesap oluşturabilirsiniz.' USING ERRCODE = '23505';
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_check_base_email_account_limit ON users;
CREATE TRIGGER trg_check_base_email_account_limit
BEFORE INSERT OR UPDATE OF base_email ON users
FOR EACH ROW
EXECUTE FUNCTION check_base_email_account_limit();
