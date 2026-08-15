import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { supabaseAdmin } from '@/lib/supabase/server';
import { extractBearerToken } from '@/lib/utils';

export const runtime = 'nodejs';

interface Params {
  params: { id: string; updateId: string };
}

// POST /api/projects/[id]/updates/[updateId]/like
// Proje güncellemesini beğen veya beğeniyi kaldır (Toggle)
export async function POST(request: NextRequest, { params }: Params) {
  const { updateId } = params;
  const token = extractBearerToken(request.headers.get('Authorization'));

  if (!token) {
    return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
  }

  try {
    const decoded = await verifyFirebaseToken(token);
    const userId = decoded.uid;

    // 1. Beğeninin var olup olmadığını kontrol et
    const { data: existingLike, error: checkError } = await supabaseAdmin
      .from('project_update_likes')
      .select('user_id')
      .eq('update_id', updateId)
      .eq('user_id', userId)
      .maybeSingle();

    let liked = false;

    if (existingLike) {
      // Beğeniyi kaldır
      const { error: deleteError } = await supabaseAdmin
        .from('project_update_likes')
        .delete()
        .eq('update_id', updateId)
        .eq('user_id', userId);

      if (deleteError) throw deleteError;
      liked = false;
    } else {
      // Beğeni ekle
      const { error: insertError } = await supabaseAdmin
        .from('project_update_likes')
        .insert({
          update_id: updateId,
          user_id: userId
        });

      if (insertError) throw insertError;
      liked = true;
    }

    // Güncel beğeni sayısını çek
    const { count: likeCount } = await supabaseAdmin
      .from('project_update_likes')
      .select('*', { count: 'exact', head: true })
      .eq('update_id', updateId);

    return NextResponse.json({ liked, likes_count: likeCount ?? 0 });
  } catch (err) {
    console.error('[Update Like Toggle Error]', err);
    return NextResponse.json({ error: 'Beğeni işlemi başarısız oldu' }, { status: 500 });
  }
}
