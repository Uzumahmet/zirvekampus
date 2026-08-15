import { supabaseAdmin } from '@/lib/supabase/server';

export async function rateLimit(
  ip: string,
  endpoint: string,
  limit: number = 5,
  windowMs: number = 15 * 60 * 1000
): Promise<{ success: boolean; remaining: number; resetTime: number }> {
  const now = Date.now();
  const windowStart = new Date(now - windowMs).toISOString();
  const identifier = `${ip}:${endpoint}`;

  try {
    // Pencere içindeki istek sayısını say
    const { count, error: countError } = await supabaseAdmin
      .from('rate_limits')
      .select('*', { count: 'exact', head: true })
      .eq('identifier', identifier)
      .gte('created_at', windowStart);

    if (countError) {
      console.error('[RateLimit] DB sorgu hatası:', countError);
      // DB hatası durumunda isteği engelleme (fail-open)
      return { success: true, remaining: limit, resetTime: now + windowMs };
    }

    const currentCount = count || 0;

    if (currentCount >= limit) {
      return { success: false, remaining: 0, resetTime: now + windowMs };
    }

    // Bu isteği kaydet
    const { error: insertError } = await supabaseAdmin
      .from('rate_limits')
      .insert({ identifier, created_at: new Date().toISOString() });

    if (insertError) {
      console.error('[RateLimit] DB insert hatası:', insertError);
    }

    return { success: true, remaining: limit - currentCount - 1, resetTime: now + windowMs };
  } catch (err) {
    console.error('[RateLimit] Beklenmeyen hata:', err);
    return { success: true, remaining: limit, resetTime: now + windowMs };
  }
}
