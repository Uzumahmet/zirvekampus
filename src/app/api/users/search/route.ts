import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/server';

export const runtime = 'nodejs';

/**
 * GET /api/users/search?q=<query>
 * ─────────────────────────
 * Kullanıcı adına (username) veya ad soyad bilgisine (display_name) göre arama yapar.
 * Projeye üye ekleme ve etiketleme işlemlerinde kullanılır.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q')?.trim();

  if (!query || query.length < 1) {
    return NextResponse.json({ users: [] });
  }

  try {
    const { data: users, error } = await supabaseAdmin
      .from('users')
      .select('id, username, display_name, avatar_url, role, fakulte')
      .or(`username.ilike.%${query}%,display_name.ilike.%${query}%`)
      .limit(10);

    if (error) {
      console.error('[Users Search API] Hata:', error);
      return NextResponse.json({ error: 'Kullanıcı araması yapılamadı' }, { status: 500 });
    }

    return NextResponse.json({ users: users || [] });
  } catch (err) {
    console.error('[Users Search API] Beklenmeyen hata:', err);
    return NextResponse.json({ error: 'Sunucu hatası' }, { status: 500 });
  }
}
