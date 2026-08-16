import { supabaseAdmin } from '@/lib/supabase/server';

export async function rateLimit(
  identifier: string,
  action: string = 'default',
  limit: number = 5,
  windowMs: number = 15 * 60 * 1000,
  options: { failClosed?: boolean } = {}
): Promise<{ success: boolean; remaining: number; resetTime: number }> {
  const now = Date.now();
  const windowStart = new Date(now - windowMs).toISOString();
  const fullKey = `${identifier}:${action}`;

  try {
    const { count, error: countError } = await supabaseAdmin
      .from('rate_limits')
      .select('*', { count: 'exact', head: true })
      .eq('identifier', fullKey)
      .gte('created_at', windowStart);

    if (countError) {
      console.error('[RateLimit DB Error]:', countError.message);
      if (options.failClosed) {
        return { success: false, remaining: 0, resetTime: now + windowMs };
      }
      return { success: true, remaining: 1, resetTime: now + windowMs };
    }

    const currentCount = count || 0;

    if (currentCount >= limit) {
      return { success: false, remaining: 0, resetTime: now + windowMs };
    }

    await supabaseAdmin.from('rate_limits').insert({
      identifier: fullKey,
      action,
      created_at: new Date().toISOString()
    });

    return { success: true, remaining: limit - currentCount - 1, resetTime: now + windowMs };
  } catch (err) {
    console.error('[RateLimit Exception]:', err);
    if (options.failClosed) {
      return { success: false, remaining: 0, resetTime: now + windowMs };
    }
    return { success: true, remaining: limit, resetTime: now + windowMs };
  }
}
