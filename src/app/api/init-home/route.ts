import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { supabaseAdmin } from '@/lib/supabase/server';
import { extractBearerToken, formatVideoUrl } from '@/lib/utils';
import type { MakaleWithAuthor, ProjeWithAuthor } from '@/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request: NextRequest) {
  // 1. Kimlik Doğrulama (Opsiyonel)
  let currentUserId: string | null = null;
  const token = extractBearerToken(request.headers.get('Authorization'));
  if (token) {
    try {
      const decoded = await verifyFirebaseToken(token);
      currentUserId = decoded.uid;
    } catch (e) {
      console.warn('[Init-Home API] Geçersiz token (opsiyonel auth):', e);
    }
  }

  try {
    // Safe query wrappers to prevent 500 errors if any DB relation or table differs
    const getProjects = async () => {
      let projectsList: any[] = [];
      const { data, error } = await supabaseAdmin
        .from('projects')
        .select(`
          *,
          author:users!projects_author_id_fkey(username, display_name, avatar_url),
          comment_count:project_comments(count),
          likes_count:project_likes(count)
        `)
        .not('faculty', 'eq', 'gonderi')
        .order('created_at', { ascending: false })
        .limit(30);

      if (!error && data) {
        projectsList = data;
      } else {
        console.error('[Init-Home API] Projeler ana sorgu hatası, fallback deneniyor:', error);
        const { data: fbData, error: fbErr } = await supabaseAdmin
          .from('projects')
          .select('*, author:users(username, display_name, avatar_url)')
          .not('faculty', 'eq', 'gonderi')
          .order('created_at', { ascending: false })
          .limit(30);

        if (!fbErr && fbData) {
          projectsList = fbData;
        } else {
          console.error('[Init-Home API] Projeler fallback hatası:', fbErr);
          const { data: rawData } = await supabaseAdmin.from('projects').select('*').limit(30);
          projectsList = rawData || [];
        }
      }

      // Yazar ilişkisi eksik kalan projeler için toplu kullanıcı tamamlama
      const missingUserIds = Array.from(new Set(projectsList.filter((p) => !p.author && p.author_id).map((p) => p.author_id)));
      if (missingUserIds.length > 0) {
        const { data: authors } = await supabaseAdmin
          .from('users')
          .select('id, username, display_name, avatar_url')
          .in('id', missingUserIds);

        if (authors && authors.length > 0) {
          const userMap = new Map(authors.map((u) => [u.id, u]));
          projectsList = projectsList.map((p) => {
            if (!p.author && p.author_id && userMap.has(p.author_id)) {
              return { ...p, author: userMap.get(p.author_id) };
            }
            return p;
          });
        }
      }

      return projectsList;
    };

    const getPosts = async () => {
      const { data, error } = await supabaseAdmin
        .from('posts')
        .select(`
          *,
          author:users!posts_author_id_fkey(username, display_name, avatar_url),
          comment_count:post_comments(count),
          likes_count:post_likes(count)
        `)
        .order('created_at', { ascending: false })
        .limit(60);

      if (!error && data) return data;
      console.error('[Init-Home API] Gönderiler ana sorgu hatası, fallback deneniyor:', error);

      const { data: fbData, error: fbErr } = await supabaseAdmin
        .from('posts')
        .select('*, author:users!posts_author_id_fkey(username, display_name, avatar_url)')
        .order('created_at', { ascending: false })
        .limit(60);

      if (!fbErr && fbData) return fbData;

      const { data: fbData2, error: fbErr2 } = await supabaseAdmin
        .from('posts')
        .select('*, author:users(username, display_name, avatar_url)')
        .order('created_at', { ascending: false })
        .limit(60);

      if (!fbErr2 && fbData2) return fbData2;

      console.error('[Init-Home API] Gönderiler tüm fallbackler başarısız:', fbErr2);
      const { data: rawData } = await supabaseAdmin.from('posts').select('*').order('created_at', { ascending: false }).limit(15);
      return rawData || [];
    };

    const getArticles = async () => {
      const { data, error } = await supabaseAdmin
        .from('articles')
        .select(`
          *,
          author:users!articles_author_id_fkey(username, display_name, avatar_url, faculty),
          article_topics!left(topic_id)
        `)
        .eq('status', 'published')
        .order('created_at', { ascending: false })
        .limit(30);

      if (!error && data) return data;
      console.error('[Init-Home API] Makaleler sorgu hatası:', error);
      const { data: fbData } = await supabaseAdmin.from('articles').select('*').eq('status', 'published').limit(6);
      return fbData || [];
    };

    const getForumTopics = async () => {
      const { data, error } = await supabaseAdmin
        .from('forum_threads')
        .select(`
          *,
          creator:users!author_id(username, display_name)
        `)
        .order('created_at', { ascending: false })
        .limit(8);

      let topics = data;
      if (error || !topics) {
        console.error('[Init-Home API] Forum sorgu hatası:', error);
        const { data: fbData } = await supabaseAdmin
          .from('forum_threads')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(8);
        topics = fbData || [];
      }

      if (topics && topics.length > 0) {
        const topicIds = topics.map((t: any) => t.id);
        const { data: entries } = await supabaseAdmin
          .from('forum_entries')
          .select('topic_id')
          .in('topic_id', topicIds);

        const countsMap: Record<string, number> = {};
        if (entries) {
          entries.forEach((e: any) => {
            if (e.topic_id) {
              countsMap[e.topic_id] = (countsMap[e.topic_id] || 0) + 1;
            }
          });
        }

        topics = topics.map((t: any) => ({
          ...t,
          entry_count: countsMap[t.id] || 0,
        }));
      }

      return topics || [];
    };

    const getClubs = async () => {
      const { data, error } = await supabaseAdmin
        .from('clubs')
        .select('id, name, slug, logo_url, created_at, president:president_id(username, display_name, avatar_url)')
        .order('name', { ascending: true });

      if (!error && data) return data;
      console.error('[Init-Home API] Kulüpler sorgu hatası:', error);
      const { data: fbData } = await supabaseAdmin.from('clubs').select('*');
      return fbData || [];
    };

    const getMemberships = async () => {
      const { data, error } = await supabaseAdmin
        .from('club_members')
        .select('club_id')
        .eq('status', 'approved');

      if (error) {
        console.error('[Init-Home API] Kulüp üye sorgu hatası:', error);
        return [];
      }
      return data || [];
    };

    const getVideos = async () => {
      const { data, error } = await supabaseAdmin
        .from('videos')
        .select(`
          *,
          author:users!videos_user_id_fkey(id, username, display_name, avatar_url, faculty, is_verified_edu),
          related_project:projects!videos_project_id_fkey(id, title, slug)
        `)
        .order('created_at', { ascending: false })
        .limit(10);

      if (!error && data) return data;
      console.error('[Init-Home API] Videolar sorgu hatası:', error);
      const { data: fbData } = await supabaseAdmin.from('videos').select('*').limit(10);
      return fbData || [];
    };

    const [rawProjects, rawPosts, rawArticles, rawForumTopics, rawClubs, rawMemberships, rawVideos] = await Promise.all([
      getProjects(),
      getPosts(),
      getArticles(),
      getForumTopics(),
      getClubs(),
      getMemberships(),
      getVideos(),
    ]);

    // 3. Beğenilerin Toplu Kontrolü (N+1 Önleme)
    const projectIds = rawProjects.map((p) => p.id).filter(Boolean);
    const postIds = rawPosts.map((p) => p.id).filter(Boolean);
    const videoIds = rawVideos.map((v) => v.id).filter(Boolean);
    const articleIds = rawArticles.map((a) => a.id).filter(Boolean);
    let likedProjectIds = new Set<string>();
    let likedPostIds = new Set<string>();
    let likedVideoIds = new Set<string>();
    let likedArticleIds = new Set<string>();

    if (currentUserId) {
      const [userLikesRes, userPostLikesRes, userVideoLikesRes, userArticleLikesRes] = await Promise.all([
        projectIds.length > 0
          ? supabaseAdmin.from('project_likes').select('project_id').eq('user_id', currentUserId).in('project_id', projectIds)
          : Promise.resolve({ data: null }),
        postIds.length > 0
          ? supabaseAdmin.from('post_likes').select('post_id').eq('user_id', currentUserId).in('post_id', postIds)
          : Promise.resolve({ data: null }),
        videoIds.length > 0
          ? supabaseAdmin.from('video_likes').select('video_id').eq('user_id', currentUserId).in('video_id', videoIds)
          : Promise.resolve({ data: null }),
        articleIds.length > 0
          ? supabaseAdmin.from('article_likes').select('article_id').eq('user_id', currentUserId).in('article_id', articleIds)
          : Promise.resolve({ data: null })
      ]);

      if (userLikesRes.data) likedProjectIds = new Set(userLikesRes.data.map((l: { project_id: string }) => l.project_id));
      if (userPostLikesRes.data) likedPostIds = new Set(userPostLikesRes.data.map((l: { post_id: string }) => l.post_id));
      if (userVideoLikesRes.data) likedVideoIds = new Set(userVideoLikesRes.data.map((l: { video_id: string }) => l.video_id));
      if (userArticleLikesRes.data) likedArticleIds = new Set(userArticleLikesRes.data.map((l: { article_id: string }) => l.article_id));
    }

    // Projeleri Eşleştir
    const projects = rawProjects.map((project) => {
      const commentCount = Array.isArray(project.comment_count)
        ? project.comment_count[0]?.count ?? 0
        : project.comment_count ?? 0;

      const likesCount = Array.isArray(project.likes_count)
        ? project.likes_count[0]?.count ?? 0
        : project.likes_count ?? 0;

      return {
        ...project,
        comment_count: Number(commentCount),
        likes_count: Number(likesCount),
        liked_by_me: likedProjectIds.has(project.id),
      };
    });

    // Gönderileri Eşleştir
    const posts = rawPosts.map((post) => {
      const commentCount = Array.isArray(post.comment_count)
        ? post.comment_count[0]?.count ?? 0
        : post.comment_count ?? 0;

      const likesCount = Array.isArray(post.likes_count)
        ? post.likes_count[0]?.count ?? 0
        : post.likes_count ?? 0;

      const finalImageUrls = (Array.isArray(post.image_urls) && post.image_urls.length > 0)
        ? post.image_urls
        : (Array.isArray(post.media_urls) && post.media_urls.length > 0)
        ? post.media_urls
        : typeof post.image_urls === 'string' && post.image_urls
        ? [post.image_urls]
        : typeof post.media_urls === 'string' && post.media_urls
        ? [post.media_urls]
        : [];

      return {
        ...post,
        image_urls: finalImageUrls,
        media_urls: finalImageUrls,
        fakulte: post.faculty || 'gonderi',
        comment_count: Number(commentCount),
        likes_count: Number(likesCount),
        liked_by_me: likedPostIds.has(post.id),
      };
    });

    // Videoları Eşleştir ve URL'lerini tam HTTPS adresine dönüştür
    const videos = rawVideos.map((v) => ({
      ...v,
      video_url: formatVideoUrl(v.video_url),
      author: {
        id: v.author?.id || v.user_id,
        name: v.author?.display_name || v.author?.username || 'Kullanıcı',
        username: v.author?.username || 'kullanici',
        avatar_url: v.author?.avatar_url,
        university: v.author?.faculty,
        is_verified_edu: v.author?.is_verified_edu,
      },
      is_liked_by_user: likedVideoIds.has(v.id),
    }));

    // 4. Kulüp Üye Sayılarını Hafızada Hesapla (N+1 Önleme)
    const clubMemberCounts: Record<string, number> = {};
    rawMemberships.forEach((row) => {
      if (row.club_id) {
        clubMemberCounts[row.club_id] = (clubMemberCounts[row.club_id] || 0) + 1;
      }
    });

    const clubs = rawClubs.map((club) => ({
      ...club,
      member_count: clubMemberCounts[club.id] || 0,
    }));

    const articles = rawArticles.map((article) => ({
      ...article,
      likes_count: article.likes_count ?? 0,
      liked_by_me: likedArticleIds.has(article.id),
    }));

    // 5. Sonuçları Dön
    return NextResponse.json({
      projects,
      posts,
      articles,
      forumTopics: rawForumTopics,
      clubs,
      videos,
    });
  } catch (err) {
    console.error('[Init-Home API] Genel Hata:', err);
    return NextResponse.json({ error: 'Veriler yüklenemedi' }, { status: 500 });
  }
}
