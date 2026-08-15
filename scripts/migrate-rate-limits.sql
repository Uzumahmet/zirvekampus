-- Rate Limits tablosu: Supabase tabanlı merkezi rate limiting
-- Bu SQL'i Supabase Dashboard > SQL Editor'de çalıştırın.

CREATE TABLE IF NOT EXISTS rate_limits (
  id BIGSERIAL PRIMARY KEY,
  identifier TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_identifier_created
  ON rate_limits (identifier, created_at DESC);

-- RLS: Sadece service_role erişebilir
ALTER TABLE rate_limits ENABLE ROW LEVEL SECURITY;

-- Eski kayıtları temizleyen fonksiyon (her 15 dakikada bir çalıştırılabilir)
CREATE OR REPLACE FUNCTION cleanup_rate_limits()
RETURNS void AS $$
BEGIN
  DELETE FROM rate_limits WHERE created_at < NOW() - INTERVAL '1 hour';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
