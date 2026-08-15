import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { extractBearerToken } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Koleksiyon ID eksik' }, { status: 400 });
    }

    // 1. Koleksiyonu çek
    const { data: col, error: colError } = await supabaseAdmin
      .from('collections')
      .select(`
        *,
        creator:users!collections_user_id_fkey(username, display_name, avatar_url)
      `)
      .eq('id', id)
      .single();

    if (colError || !col) {
      return NextResponse.json({ error: 'Koleksiyon bulunamadı.' }, { status: 404 });
    }

    // Özel koleksiyon erişim kontrolü
    if (col.is_public === false) {
      const token = extractBearerToken(request.headers.get('Authorization'));
      if (!token) {
        return NextResponse.json({ error: 'Bu koleksiyonu görüntüleme yetkiniz yok.' }, { status: 403 });
      }

      try {
        const decoded = await verifyFirebaseToken(token);
        if (decoded.uid !== col.user_id) {
          return NextResponse.json({ error: 'Bu koleksiyonu görüntüleme yetkiniz yok.' }, { status: 403 });
        }
      } catch (authErr) {
        return NextResponse.json({ error: 'Bu koleksiyonu görüntüleme yetkiniz yok.' }, { status: 403 });
      }
    }

    // 2. Koleksiyon ögelerini çek
    const { data: ogeler, error: ogelerError } = await supabaseAdmin
      .from('collection_items')
      .select('*')
      .eq('koleksiyon_id', id);

    const itemsWithDetails = [];
    if (ogeler && ogeler.length > 0) {
      const articleIds = ogeler.filter(o => o.oge_tipi === 'article').map(o => o.oge_id);
      const forumIds = ogeler.filter(o => o.oge_tipi !== 'article').map(o => o.oge_id);

      const [articlesResult, forumsResult] = await Promise.all([
        articleIds.length > 0
          ? supabaseAdmin
              .from('articles')
              .select(`
                id, title, slug, excerpt, cover_image, views_count, created_at,
                author:users!articles_author_id_fkey(display_name, username)
              `)
              .in('id', articleIds)
          : Promise.resolve({ data: [] }),
        forumIds.length > 0
          ? supabaseAdmin
              .from('forum_threads')
              .select(`
                id, title, slug, created_at,
                creator:users(display_name, username)
              `)
              .in('id', forumIds)
          : Promise.resolve({ data: [] }),
      ]);

      const articleMap = new Map((articlesResult.data || []).map((a: { id: string }) => [a.id, a]));
      const forumMap = new Map((forumsResult.data || []).map((f: { id: string }) => [f.id, f]));

      for (const oge of ogeler) {
        if (oge.oge_tipi === 'article') {
          const art = articleMap.get(oge.oge_id);
          if (art) itemsWithDetails.push({ ...oge, details: art });
        } else {
          const frm = forumMap.get(oge.oge_id);
          if (frm) itemsWithDetails.push({ ...oge, details: frm });
        }
      }
    }

    return NextResponse.json({
      success: true,
      collection: col,
      ogeler: itemsWithDetails,
    });
  } catch (error) {
    console.error('Koleksiyon detay hatası:', error);
    return NextResponse.json({ error: 'Sunucu hatası' }, { status: 500 });
  }
}
