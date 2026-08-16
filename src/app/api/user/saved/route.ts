import { NextResponse } from 'next/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { supabaseAdmin } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const username = searchParams.get('username');

    if (!username) {
      return NextResponse.json({ error: 'Kullanıcı adı eksik' }, { status: 400 });
    }

    // 1. Kullanıcıyı bul
    const { data: user, error: userError } = await supabaseAdmin
      .from('users')
      .select('id')
      .eq('username', username)
      .single();

    if (userError || !user) {
      return NextResponse.json({ error: 'Kullanıcı bulunamadı.' }, { status: 404 });
    }

    // İstek atan kullanıcının kendisi mi kontrol et
    const authHeader = request.headers.get('Authorization');
    let isOwnProfile = false;
    let requestUserId: string | null = null;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const token = authHeader.split('Bearer ')[1];
        const decodedToken = await verifyFirebaseToken(token);
        requestUserId = decodedToken.uid;
        isOwnProfile = requestUserId === user.id;
      } catch {}
    }

    // 2. Geçmiş Mesajlar (Forum entryleri + başlık bilgisi)
    let entryler: unknown[] = [];
    if (isOwnProfile) {
      try {
        const { data: userEntries } = await supabaseAdmin
          .from('forum_entries')
          .select(`
            *,
            topic:forum_threads(title, slug)
          `)
          .eq('author_id', user.id)
          .order('created_at', { ascending: false })
          .limit(30);

        entryler = userEntries || [];
      } catch (err) {
        console.warn('forum_entries fetch error:', err);
      }
    }

    // 3. Koleksiyonlar
    const koleksiyonlarWithItems = [];
    try {
      let colQuery = supabaseAdmin
        .from('collections')
        .select('*')
        .eq('user_id', user.id);

      if (!isOwnProfile) {
        colQuery = colQuery.eq('is_public', true);
      }
      const { data: koleksiyonlar } = await colQuery.order('created_at', { ascending: false });

      if (koleksiyonlar && koleksiyonlar.length > 0) {
        const colIds = koleksiyonlar.map((c: { id: string }) => c.id);
        const { data: allOgeler } = await supabaseAdmin
          .from('collection_items')
          .select('*')
          .in('koleksiyon_id', colIds);

        const ogelerData = allOgeler || [];
        const articleIds = Array.from(new Set(ogelerData.filter(o => (o.oge_tipi || o.item_type) === 'article').map(o => o.oge_id || o.item_id)));
        const forumIds = Array.from(new Set(ogelerData.filter(o => ['forum', 'forum_topic'].includes(o.oge_tipi || o.item_type)).map(o => o.oge_id || o.item_id)));
        const videoIds = Array.from(new Set(ogelerData.filter(o => (o.oge_tipi || o.item_type) === 'video').map(o => o.oge_id || o.item_id)));
        const projectIds = Array.from(new Set(ogelerData.filter(o => (o.oge_tipi || o.item_type) === 'project').map(o => o.oge_id || o.item_id)));
        const postIds = Array.from(new Set(ogelerData.filter(o => ['post', 'gonderi'].includes(o.oge_tipi || o.item_type)).map(o => o.oge_id || o.item_id)));

        const [articlesResult, forumsResult, videosResult, projectsResult, postsResult] = await Promise.all([
          articleIds.length > 0
            ? supabaseAdmin.from('articles').select('id, title, slug').in('id', articleIds)
            : Promise.resolve({ data: [] }),
          forumIds.length > 0
            ? supabaseAdmin.from('forum_threads').select('id, title, slug').in('id', forumIds)
            : Promise.resolve({ data: [] }),
          videoIds.length > 0
            ? supabaseAdmin.from('videos').select('id, title, thumbnail_url, video_url').in('id', videoIds)
            : Promise.resolve({ data: [] }),
          projectIds.length > 0
            ? supabaseAdmin.from('projects').select('id, title, slug').in('id', projectIds)
            : Promise.resolve({ data: [] }),
          postIds.length > 0
            ? supabaseAdmin.from('posts').select('id, content, media_urls').in('id', postIds)
            : Promise.resolve({ data: [] }),
        ]);

        const articleMap = new Map((articlesResult.data || []).map((a: any) => [a.id, a]));
        const forumMap = new Map((forumsResult.data || []).map((f: any) => [f.id, f]));
        const videoMap = new Map((videosResult.data || []).map((v: any) => [v.id, v]));
        const projectMap = new Map((projectsResult.data || []).map((p: any) => [p.id, p]));
        const postMap = new Map((postsResult.data || []).map((p: any) => [p.id, p]));

        const ogelerByColId: Record<string, unknown[]> = {};
        ogelerData.forEach((oge: any) => {
          const colId = oge.koleksiyon_id || oge.collection_id;
          const ogeType = oge.oge_tipi || oge.item_type;
          const ogeId = oge.oge_id || oge.item_id;

          if (!ogelerByColId[colId]) ogelerByColId[colId] = [];
          let details = null;
          if (ogeType === 'article') {
            const art = articleMap.get(ogeId);
            if (art) details = { title: art.title, slug: art.slug };
          } else if (ogeType === 'video') {
            const vid = videoMap.get(ogeId);
            if (vid) details = { title: vid.title, thumbnail_url: vid.thumbnail_url, video_url: vid.video_url };
          } else if (ogeType === 'project') {
            const prj = projectMap.get(ogeId);
            if (prj) details = { title: prj.title, slug: prj.slug };
          } else if (ogeType === 'post' || ogeType === 'gonderi') {
            const pst = postMap.get(ogeId);
            if (pst) details = { title: (pst.content || 'Gönderi').slice(0, 40), content: pst.content };
          } else {
            const frm = forumMap.get(ogeId);
            if (frm) details = { title: frm.title, slug: frm.slug };
          }
          if (details) {
            ogelerByColId[colId].push({ ...oge, oge_id: ogeId, oge_tipi: ogeType, ...details });
          }
        });

        for (const col of koleksiyonlar) {
          koleksiyonlarWithItems.push({ ...col, ogeler: ogelerByColId[col.id] || [] });
        }
      }
    } catch (err) {
      console.warn('collections fetch error:', err);
    }

    // 4. Kaydedilen Makaleler
    let kaydedilenMakaleler: unknown[] = [];
    if (isOwnProfile) {
      try {
        const { data: savedArt } = await supabaseAdmin
          .from('saved_articles')
          .select(`
            created_at,
            makale:articles(id, title, slug, excerpt, cover_image, views_count, created_at)
          `)
          .eq('user_id', user.id);
        
        if (savedArt) {
          kaydedilenMakaleler = savedArt.map(item => item.makale).filter(Boolean);
        }
      } catch (err) {
        console.warn('saved_articles fetch error:', err);
      }
    }

    // 5. Kaydedilen Forumlar
    let kaydedilenForumlar: unknown[] = [];
    if (isOwnProfile) {
      try {
        const { data: savedFrm } = await supabaseAdmin
          .from('saved_forum_threads')
          .select(`
            created_at,
            forum:forum_threads(id, title, slug, created_at)
          `)
          .eq('user_id', user.id);
        
        if (savedFrm) {
          kaydedilenForumlar = savedFrm.map(item => item.forum).filter(Boolean);
        }
      } catch (err) {
        console.warn('saved_forum_threads fetch error:', err);
      }
    }

    // 5b. Kaydedilen Gönderiler
    let kaydedilenGonderiler: unknown[] = [];
    if (isOwnProfile) {
      try {
        const { data: savedPost } = await supabaseAdmin
          .from('saved_posts')
          .select(`
            created_at,
            post:posts(id, content, media_urls, media_type, created_at, author:users!posts_author_id_fkey(username, display_name, avatar_url))
          `)
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });
        
        if (savedPost) {
          kaydedilenGonderiler = savedPost.map((item: { post: unknown }) => item.post).filter(Boolean);
        }
      } catch (err) {
        console.warn('saved_posts fetch error:', err);
      }
    }

    // 6. Yorumlar Geçmişi
    let gonderiYorumlari: unknown[] = [];
    let projeYorumlari: unknown[] = [];
    let guncellemeYorumlari: unknown[] = [];

    if (isOwnProfile) {
      try {
        const { data: gComms } = await supabaseAdmin
          .from('post_comments')
          .select(`
            id,
            content,
            created_at,
            post_id,
            posts(content, author_id, users!posts_author_id_fkey(username, display_name))
          `)
          .eq('author_id', user.id)
          .order('created_at', { ascending: false });

        if (gComms) gonderiYorumlari = gComms;
      } catch (err) {
        console.warn('post_comments fetch error:', err);
      }

      try {
        const { data: pComms } = await supabaseAdmin
          .from('project_comments')
          .select(`
            id,
            content,
            created_at,
            project_id,
            projects(title, author_id, users!projects_author_id_fkey(username, display_name))
          `)
          .eq('author_id', user.id)
          .order('created_at', { ascending: false });

        if (pComms) projeYorumlari = pComms;
      } catch (err) {
        console.warn('project_comments fetch error:', err);
      }

      try {
        const { data: uComms } = await supabaseAdmin
          .from('project_update_comments')
          .select(`
            id,
            content,
            created_at,
            update_id,
            project_updates(title, project_id, projects(title, author_id, users!projects_author_id_fkey(username, display_name)))
          `)
          .eq('author_id', user.id)
          .order('created_at', { ascending: false });

        if (uComms) guncellemeYorumlari = uComms;
      } catch (err) {
        console.warn('project_update_comments fetch error:', err);
      }
    }

    // 7. Beğenilen İçerikler
    let gonderiBegenileri: unknown[] = [];
    let projeBegenileri: unknown[] = [];

    if (isOwnProfile) {
      try {
        const { data: gLikes } = await supabaseAdmin
          .from('post_likes')
          .select(`
            created_at,
            post:posts(*, author:users!posts_author_id_fkey(username, display_name, avatar_url))
          `)
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });

        if (gLikes) gonderiBegenileri = gLikes.map(item => item.post).filter(Boolean);
      } catch (err) {
        console.warn('post_likes fetch error:', err);
      }

      try {
        const { data: pLikes } = await supabaseAdmin
          .from('project_likes')
          .select(`
            created_at,
            project:projects(*, author:users!projects_author_id_fkey(username, display_name, avatar_url))
          `)
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });

        if (pLikes) projeBegenileri = pLikes.map(item => item.project).filter(Boolean);
      } catch (err) {
        console.warn('project_likes fetch error:', err);
      }
    }

    return NextResponse.json({
      success: true,
      isOwnProfile,
      entryler: entryler ?? [],
      koleksiyonlar: koleksiyonlarWithItems,
      kaydedilenMakaleler,
      kaydedilenForumlar,
      kaydedilenGonderiler,
      comments: {
        gonderi: gonderiYorumlari,
        proje: projeYorumlari,
        guncelleme: guncellemeYorumlari
      },
      likes: {
        gonderi: gonderiBegenileri,
        proje: projeBegenileri
      }
    });
  } catch (error) {
    console.error('Saved items hatası:', error);
    return NextResponse.json({ error: 'Sunucu hatası' }, { status: 500 });
  }
}
