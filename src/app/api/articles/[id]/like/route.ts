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

// POST /api/articles/[id]/like
// Makale beğenisini aç/kapat (like toggle)
export async function POST(request: NextRequest, { params }: Params) {
  const articleId = params.id;

  // Rate limiting: 20 istek / 1 dakika
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  const limitResult = await rateLimit(ip, 'article:like', 20, 60 * 1000);
  if (!limitResult.success) {
    return NextResponse.json(
      { error: 'Çok fazla istek. Lütfen daha sonra tekrar deneyin.' },
      { status: 429 }
    );
  }

  const token = extractBearerToken(request.headers.get('Authorization'));

  if (!token) {
    return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
  }

  try {
    const decoded = await verifyFirebaseToken(token);
    const userId = decoded.uid;

    // Makalenin varlığını kontrol et
    const { data: articleData, error: articleError } = await supabaseAdmin
      .from('articles')
      .select('id')
      .eq('id', articleId)
      .maybeSingle();

    if (articleError || !articleData) {
      return NextResponse.json({ error: 'Makale bulunamadı' }, { status: 404 });
    }

    // Beğeni kaydının olup olmadığını kontrol et
    const { data: existingLike, error: checkError } = await supabaseAdmin
      .from('article_likes')
      .select('user_id')
      .eq('article_id', articleId)
      .eq('user_id', userId)
      .maybeSingle();

    if (checkError) throw checkError;

    let liked = false;

    if (existingLike) {
      // Beğeniyi geri al
      const { error: deleteError } = await supabaseAdmin
        .from('article_likes')
        .delete()
        .eq('article_id', articleId)
        .eq('user_id', userId);

      if (deleteError) throw deleteError;
      liked = false;
    } else {
      // Beğen
      const { error: insertError } = await supabaseAdmin
        .from('article_likes')
        .insert({
          article_id: articleId,
          user_id: userId,
        });

      if (insertError) throw insertError;
      liked = true;
    }

    // Toplam beğeni sayısını çek
    const { count: likeCount } = await supabaseAdmin
      .from('article_likes')
      .select('*', { count: 'exact', head: true })
      .eq('article_id', articleId);

    // makaleler tablosundaki likes_count değerini güncelle
    const { error: updateCountError } = await supabaseAdmin
      .from('articles')
      .update({ likes_count: likeCount ?? 0 })
      .eq('id', articleId);

    if (updateCountError) {
      console.warn('[Article Like] Failed to update likes_count on articles table:', updateCountError);
    }

    return NextResponse.json({ liked, likes_count: likeCount ?? 0 });
  } catch (err) {
    console.error('[Article Like Toggle Error]', err);
    return NextResponse.json({ error: 'Beğeni işlemi gerçekleştirilemedi' }, { status: 500 });
  }
}
