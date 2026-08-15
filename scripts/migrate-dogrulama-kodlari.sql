-- ==============================================================================
-- IDEORA: Doğrulama Kodları Tablosu (Email & Şifre Sıfırlama)
-- ==============================================================================
-- Supabase Dashboard > SQL Editor ekranına yapıştırıp "Run" butonuna basarak çalıştırın.

CREATE TABLE IF NOT EXISTS public.dogrulama_kodlari (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    email TEXT NOT NULL,
    code TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'register', -- 'register' veya 'reset'
    is_verified BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL
);

-- Hızlı Arama İndeksleri
CREATE INDEX IF NOT EXISTS idx_dogrulama_kodlari_email_code ON public.dogrulama_kodlari(email, code);
CREATE INDEX IF NOT EXISTS idx_dogrulama_kodlari_created_at ON public.dogrulama_kodlari(created_at);

-- RLS Güvenlik Politikası (Sunucu/Service Role tam yetkili)
ALTER TABLE public.dogrulama_kodlari ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Service Role full access on dogrulama_kodlari" ON public.dogrulama_kodlari;
CREATE POLICY "Service Role full access on dogrulama_kodlari" 
ON public.dogrulama_kodlari 
FOR ALL 
TO service_role 
USING (true) 
WITH CHECK (true);
