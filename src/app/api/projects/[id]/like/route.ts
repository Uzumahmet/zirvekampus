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

// POST /api/projects/[id]/like
// Beğeniyi aç/kapat (like toggle)
export async function POST(request: NextRequest, { params }: Params) {
  const projectId = params.id;

  // Rate limiting: 30 istek / 1 dakika
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  const limitResult = await rateLimit(ip, 'project:like', 30, 60 * 1000);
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

    // Gönderi mi proje mi kontrol et
    const { data: postData } = await supabaseAdmin
      .from('posts')
      .select('id')
      .eq('id', projectId)
      .maybeSingle();

    const isPost = !!postData;
    const likeTable = isPost ? 'post_likes' : 'project_likes';
    const idField = isPost ? 'post_id' : 'project_id';
    const targetTable = isPost ? 'posts' : 'projects';

    // Beğeni kaydının olup olmadığını kontrol et
    const { data: existingLike, error: checkError } = await supabaseAdmin
      .from(likeTable)
      .select('user_id')
      .eq(idField, projectId)
      .eq('user_id', userId)
      .maybeSingle();

    if (checkError) throw checkError;

    let liked = false;

    if (existingLike) {
      // Beğeniyi geri al
      const { error: deleteError } = await supabaseAdmin
        .from(likeTable)
        .delete()
        .eq(idField, projectId)
        .eq('user_id', userId);

      if (deleteError) throw deleteError;
      liked = false;
    } else {
      // Beğen
      const { error: insertError } = await supabaseAdmin
        .from(likeTable)
        .insert({
          [idField]: projectId,
          user_id: userId,
        });

      if (insertError) throw insertError;
      liked = true;
    }

    // Toplam beğeni sayısını çek
    const { count: likeCount } = await supabaseAdmin
      .from(likeTable)
      .select('*', { count: 'exact', head: true })
      .eq(idField, projectId);

    // İlgili tablodaki likes_count değerini güncelle
    const { error: updateCountError } = await supabaseAdmin
      .from(targetTable)
      .update({ likes_count: likeCount ?? 0 })
      .eq('id', projectId);

    if (updateCountError) {
      console.warn(`[Project Like] Failed to update likes_count on ${targetTable}:`, updateCountError);
    }

    return NextResponse.json({ liked, likes_count: likeCount ?? 0 });
  } catch (err) {
    console.error('[Project Like Toggle Error]', err);
    return NextResponse.json({ error: 'Beğeni işlemi gerçekleştirilemedi' }, { status: 500 });
  }
}
