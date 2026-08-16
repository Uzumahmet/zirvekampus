import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { supabaseAdmin } from '@/lib/supabase/server';
import { extractBearerToken } from '@/lib/utils';
import { rateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface Params {
  params: { id: string };
}

/**
 * POST /api/author/[id]/like
 * ─────────────────────────
 * Yazarı beğenme / beğeniyi geri alma (toggle).
 * Parametre: id (yazar / kullanıcı UID)
 * Yanıt: { liked: boolean, likes_count: number }
 */
export async function POST(request: NextRequest, { params }: Params) {
  const authorId = params.id;

  // Rate limiting: 20 istek / 1 dakika
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  const limitResult = await rateLimit(ip, 'author:like', 20, 60 * 1000);
  if (!limitResult.success) {
    return NextResponse.json(
      { error: 'Çok fazla istek. Lütfen daha sonra tekrar deneyin.' },
      { status: 429 }
    );
  }

  const token = extractBearerToken(request.headers.get('Authorization'));
  if (!token) {
    return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 });
  }

  try {
    const decoded = await verifyFirebaseToken(token);
    const userId = decoded.uid;

    if (!authorId || typeof authorId !== 'string') {
      return NextResponse.json({ error: 'Geçersiz yazar ID' }, { status: 400 });
    }

    if (userId === authorId) {
      return NextResponse.json({ error: 'Kendinizi beğenemezsiniz' }, { status: 400 });
    }

    // Mevcut beğeni kaydını kontrol et
    const { data: existingLike, error: checkError } = await supabaseAdmin
      .from('user_likes')
      .select('user_id')
      .eq('user_id', userId)
      .eq('author_id', authorId)
      .maybeSingle();

    if (checkError) throw checkError;

    let liked = false;

    if (existingLike) {
      // Beğeniyi geri al
      const { error: deleteError } = await supabaseAdmin
        .from('user_likes')
        .delete()
        .eq('user_id', userId)
        .eq('author_id', authorId);

      if (deleteError) throw deleteError;
      liked = false;
    } else {
      // Beğen
      const { error: insertError } = await supabaseAdmin
        .from('user_likes')
        .insert({ user_id: userId, author_id: authorId });

      if (insertError) throw insertError;
      liked = true;
    }

    // Toplam beğeni sayısını çek
    const { count: likeCount } = await supabaseAdmin
      .from('user_likes')
      .select('*', { count: 'exact', head: true })
      .eq('author_id', authorId);

    return NextResponse.json({ liked, likes_count: likeCount ?? 0 });
  } catch (err) {
    console.error('[Author Like API Error]', err);
    return NextResponse.json({ error: 'İşlem başarısız' }, { status: 500 });
  }
}
