import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database.types';

/**
 * Supabase Sunucu Taraflı Bağlantısı (Admin/Service Role Client)
 * ---------------------------------------------------------------
 * Bu istemci SADECE sunucu ortamında kullanılmalıdır.
 * Service Role Key ile bağlanır → Tüm RLS politikalarını bypass eder.
 */

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !supabaseServiceRoleKey) {
  throw new Error(
    '[Supabase Server] NEXT_PUBLIC_SUPABASE_URL veya SUPABASE_SERVICE_ROLE_KEY tanımlı değil. ' +
    '.env.local dosyanızı kontrol edin.'
  );
}

// any gerekli: Supabase CLI ilişkisel (Relationships) tip tanımları tam üretilmediğinden join sorgularının (Supabase v2) 'never' tipine düşmesini önlemek için istemci any ile oluşturulmalıdır.
export const supabaseAdmin = createClient<any>(
  supabaseUrl,
  supabaseServiceRoleKey,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  }
);

// any gerekli: Supabase CLI ilişkisel (Relationships) tip tanımları tam üretilmediğinden join sorgularının 'never' tipine düşmesini önlemek için
export function createSupabaseAdmin() {
  return createClient<any>(supabaseUrl, supabaseServiceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

