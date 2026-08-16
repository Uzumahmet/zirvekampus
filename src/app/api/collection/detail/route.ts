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
      .or(`koleksiyon_id.eq.${id},collection_id.eq.${id}`);

    const itemsWithDetails = [];
    if (ogeler && ogeler.length > 0) {
      const articleIds = ogeler.filter(o => (o.oge_tipi || o.item_type) === 'article').map(o => o.oge_id || o.item_id);
      const forumIds = ogeler.filter(o => ['forum', 'forum_topic'].includes(o.oge_tipi || o.item_type)).map(o => o.oge_id || o.item_id);
      const videoIds = ogeler.filter(o => (o.oge_tipi || o.item_type) === 'video').map(o => o.oge_id || o.item_id);
      const projectIds = ogeler.filter(o => (o.oge_tipi || o.item_type) === 'project').map(o => o.oge_id || o.item_id);
      const postIds = ogeler.filter(o => ['post', 'gonderi'].includes(o.oge_tipi || o.item_type)).map(o => o.oge_id || o.item_id);

      const [articlesResult, forumsResult, videosResult, projectsResult, postsResult] = await Promise.all([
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
        videoIds.length > 0
          ? supabaseAdmin
              .from('videos')
              .select(`
                id, title, description, video_url, thumbnail_url, duration_seconds, category, views_count, likes_count, comments_count, created_at,
                profiles(id, name, username, avatar_url),
                author:users(id, display_name, username, avatar_url)
              `)
              .in('id', videoIds)
          : Promise.resolve({ data: [] }),
        projectIds.length > 0
          ? supabaseAdmin
              .from('projects')
              .select(`
                id, title, slug, description, cover_image_url, views_count, created_at,
                author:users!projects_author_id_fkey(display_name, username)
              `)
              .in('id', projectIds)
          : Promise.resolve({ data: [] }),
        postIds.length > 0
          ? supabaseAdmin
              .from('posts')
              .select(`
                id, content, media_urls, created_at,
                author:users!posts_author_id_fkey(display_name, username, avatar_url)
              `)
              .in('id', postIds)
          : Promise.resolve({ data: [] }),
      ]);

      const articleMap = new Map((articlesResult.data || []).map((a: any) => [a.id, a]));
      const forumMap = new Map((forumsResult.data || []).map((f: any) => [f.id, f]));
      const videoMap = new Map((videosResult.data || []).map((v: any) => [v.id, v]));
      const projectMap = new Map((projectsResult.data || []).map((p: any) => [p.id, p]));
      const postMap = new Map((postsResult.data || []).map((p: any) => [p.id, p]));

      for (const oge of ogeler) {
        const type = oge.oge_tipi || oge.item_type;
        const ogeId = oge.oge_id || oge.item_id;

        if (type === 'article') {
          const art = articleMap.get(ogeId);
          if (art) itemsWithDetails.push({ ...oge, oge_id: ogeId, oge_tipi: 'article', details: art });
        } else if (type === 'video') {
          const vid: any = videoMap.get(ogeId);
          if (vid) {
            const authorObj = vid.author || vid.profiles || {};
            itemsWithDetails.push({
              ...oge,
              oge_id: ogeId,
              oge_tipi: 'video',
              details: {
                ...vid,
                author: {
                  display_name: authorObj.display_name || authorObj.name || 'ideora Üyesi',
                  username: authorObj.username || 'kampuslu',
                  avatar_url: authorObj.avatar_url,
                },
              },
            });
          }
        } else if (type === 'project') {
          const prj = projectMap.get(ogeId);
          if (prj) itemsWithDetails.push({ ...oge, oge_id: ogeId, oge_tipi: 'project', details: prj });
        } else if (type === 'post' || type === 'gonderi') {
          const pst = postMap.get(ogeId);
          if (pst) itemsWithDetails.push({ ...oge, oge_id: ogeId, oge_tipi: 'post', details: pst });
        } else {
          const frm = forumMap.get(ogeId);
          if (frm) itemsWithDetails.push({ ...oge, oge_id: ogeId, oge_tipi: 'forum', details: frm });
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
