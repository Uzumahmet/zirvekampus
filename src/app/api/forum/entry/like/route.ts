import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { supabaseAdmin } from '@/lib/supabase/server';
import { extractBearerToken } from '@/lib/utils';

export const runtime = 'nodejs';

/**
 * POST /api/forum/entry/like
 * ───────────────────────────
 * Forum entry'sini beğen/beğenmekten vazgeç.
 * Öncelikli olarak 'forum_entry_likes' tablosunu dener, bulunmazsa 'user_likes' tablosuna yazar.
 */
export async function POST(request: NextRequest) {
  const token = extractBearerToken(request.headers.get('Authorization'));
  if (!token) {
    return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
  }

  try {
    const decoded = await verifyFirebaseToken(token);
    const { entryId } = await request.json();

    if (!entryId) {
      return NextResponse.json({ error: 'Entry ID zorunludur' }, { status: 400 });
    }

    let isLiked = false;
    let likesCount = 0;

    // 1. 'forum_entry_likes' tablosunu dene
    const { data: dedicatedLike, error: dedicatedCheckErr } = await supabaseAdmin
      .from('forum_entry_likes')
      .select('*')
      .eq('user_id', decoded.uid)
      .eq('entry_id', entryId)
      .maybeSingle();

    if (!dedicatedCheckErr) {
      if (dedicatedLike) {
        await supabaseAdmin
          .from('forum_entry_likes')
          .delete()
          .eq('user_id', decoded.uid)
          .eq('entry_id', entryId);
        isLiked = false;
      } else {
        await supabaseAdmin
          .from('forum_entry_likes')
          .insert({
            user_id: decoded.uid,
            entry_id: entryId,
          });
        isLiked = true;
      }

      const { count } = await supabaseAdmin
        .from('forum_entry_likes')
        .select('*', { count: 'exact', head: true })
        .eq('entry_id', entryId);

      likesCount = count ?? 0;
      return NextResponse.json({ success: true, isLiked, likesCount });
    }

    // 2. Fallback: 'user_likes' genel tablosu
    const { data: existingLike } = await supabaseAdmin
      .from('user_likes')
      .select('*')
      .eq('user_id', decoded.uid)
      .eq('target_id', entryId)
      .eq('target_type', 'forum_entry')
      .maybeSingle();

    if (existingLike) {
      await supabaseAdmin
        .from('user_likes')
        .delete()
        .eq('user_id', decoded.uid)
        .eq('target_id', entryId)
        .eq('target_type', 'forum_entry');
      isLiked = false;
    } else {
      await supabaseAdmin
        .from('user_likes')
        .insert({
          user_id: decoded.uid,
          target_id: entryId,
          target_type: 'forum_entry',
        });
      isLiked = true;
    }

    const { count } = await supabaseAdmin
      .from('user_likes')
      .select('*', { count: 'exact', head: true })
      .eq('target_id', entryId)
      .eq('target_type', 'forum_entry');

    likesCount = count ?? 0;
    return NextResponse.json({ success: true, isLiked, likesCount });
  } catch (err) {
    console.error('[Forum Entry Like Error]', err);
    return NextResponse.json({ error: 'İşlem başarısız' }, { status: 500 });
  }
}
