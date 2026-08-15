import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { supabaseAdmin } from '@/lib/supabase/server';
import { extractBearerToken } from '@/lib/utils';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const token = extractBearerToken(request.headers.get('Authorization'));

  if (!token) {
    return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const projectId = body.projectId || body.id;

    if (!projectId) {
      return NextResponse.json({ error: 'Proje / Gönderi ID belirtilmedi' }, { status: 400 });
    }

    const decoded = await verifyFirebaseToken(token);
    const userId = decoded.uid;

    const { data: postData } = await supabaseAdmin
      .from('posts')
      .select('id')
      .eq('id', projectId)
      .maybeSingle();

    const isPost = !!postData;
    const likeTable = isPost ? 'post_likes' : 'project_likes';
    const idField = isPost ? 'post_id' : 'project_id';
    const targetTable = isPost ? 'gonderiler' : 'projeler';

    const { data: existingLike, error: checkError } = await supabaseAdmin
      .from(likeTable)
      .select('user_id')
      .eq(idField, projectId)
      .eq('user_id', userId)
      .maybeSingle();

    if (checkError) throw checkError;

    let liked = false;

    if (existingLike) {
      const { error: deleteError } = await supabaseAdmin
        .from(likeTable)
        .delete()
        .eq(idField, projectId)
        .eq('user_id', userId);

      if (deleteError) throw deleteError;
      liked = false;
    } else {
      const { error: insertError } = await supabaseAdmin
        .from(likeTable)
        .insert({
          [idField]: projectId,
          user_id: userId,
        });

      if (insertError) throw insertError;
      liked = true;
    }

    const { count: likeCount } = await supabaseAdmin
      .from(likeTable)
      .select('*', { count: 'exact', head: true })
      .eq(idField, projectId);

    await supabaseAdmin
      .from(targetTable)
      .update({ likes_count: likeCount ?? 0 })
      .eq('id', projectId);

    return NextResponse.json({ liked, likes_count: likeCount ?? 0 });
  } catch (err) {
    console.error('[Projects Like Toggle Error]', err);
    return NextResponse.json({ error: 'Beğeni işlemi gerçekleştirilemedi' }, { status: 500 });
  }
}
