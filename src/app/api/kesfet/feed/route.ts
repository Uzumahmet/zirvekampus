import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function parseMediaUrls(val: any): string[] {
  if (!val) return [];
  if (Array.isArray(val)) return val.filter(Boolean);
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      if (Array.isArray(parsed)) return parsed.filter(Boolean);
      return [val];
    } catch {
      return [val];
    }
  }
  return [];
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
  const limit = Math.min(36, Math.max(6, parseInt(searchParams.get('limit') || '18', 10)));
  const type = searchParams.get('type') || 'all';
  const q = searchParams.get('q')?.trim().toLowerCase() || '';
  const faculty = searchParams.get('faculty')?.trim() || '';

  const offset = (page - 1) * limit;

  try {
    let items: Record<string, any>[] = [];

    // 1. Projeler
    if (type === 'all' || type === 'project') {
      let projectsData: any[] = [];
      const { data: projects, error } = await supabaseAdmin
        .from('projects')
        .select('*, author:users!projects_author_id_fkey(id, username, display_name, avatar_url, faculty)')
        .order('created_at', { ascending: false })
        .limit(50);

      if (error || !projects) {
        const { data: fbProjects } = await supabaseAdmin
          .from('projects')
          .select('*, author:users(id, username, display_name, avatar_url, faculty)')
          .order('created_at', { ascending: false })
          .limit(50);
        projectsData = fbProjects || [];
      } else {
        projectsData = projects;
      }

      if (faculty) {
        projectsData = projectsData.filter(
          (p) => p.faculty === faculty || p.author?.faculty === faculty
        );
      }
      if (q) {
        projectsData = projectsData.filter(
          (p) =>
            p.title?.toLowerCase().includes(q) ||
            p.description?.toLowerCase().includes(q) ||
            p.author?.username?.toLowerCase().includes(q)
        );
      }

      items.push(
        ...projectsData.map((p) => ({
          ...p,
          itemType: 'project' as const,
          image_urls: parseMediaUrls(p.image_urls || p.cover_image_url || p.media_urls),
        }))
      );
    }

    // 2. Gönderiler (Posts & Videos)
    if (type === 'all' || type === 'post') {
      let postsData: any[] = [];
      const { data: posts, error } = await supabaseAdmin
        .from('posts')
        .select('*, author:users!posts_author_id_fkey(id, username, display_name, avatar_url, faculty)')
        .order('created_at', { ascending: false })
        .limit(60);

      if (error || !posts) {
        const { data: fbPosts } = await supabaseAdmin
          .from('posts')
          .select('*, author:users(id, username, display_name, avatar_url, faculty)')
          .order('created_at', { ascending: false })
          .limit(60);
        postsData = fbPosts || [];
      } else {
        postsData = posts;
      }

      if (faculty) {
        postsData = postsData.filter((p) => p.author?.faculty === faculty);
      }
      if (q) {
        postsData = postsData.filter(
          (p) =>
            p.description?.toLowerCase().includes(q) ||
            p.author?.username?.toLowerCase().includes(q) ||
            p.author?.display_name?.toLowerCase().includes(q)
        );
      }

      items.push(
        ...postsData.map((p) => {
          const mediaUrls = parseMediaUrls(p.image_urls || p.media_urls || p.video_url);
          return {
            ...p,
            itemType: 'post' as const,
            image_urls: mediaUrls,
            isVideo: mediaUrls.some(
              (url) =>
                url.includes('.mp4') ||
                url.includes('.webm') ||
                url.includes('.mov') ||
                url.includes('videos_')
            ),
          };
        })
      );
    }

    // 3. Makaleler
    if (type === 'all' || type === 'article') {
      let articlesData: any[] = [];
      const { data: articles, error } = await supabaseAdmin
        .from('articles')
        .select('*, author:users!articles_author_id_fkey(id, username, display_name, avatar_url, faculty)')
        .eq('status', 'published')
        .order('created_at', { ascending: false })
        .limit(40);

      if (error || !articles) {
        const { data: fbArticles } = await supabaseAdmin
          .from('articles')
          .select('*, author:users(id, username, display_name, avatar_url, faculty)')
          .eq('status', 'published')
          .order('created_at', { ascending: false })
          .limit(40);
        articlesData = fbArticles || [];
      } else {
        articlesData = articles;
      }

      if (faculty) {
        articlesData = articlesData.filter((a) => a.author?.faculty === faculty);
      }
      if (q) {
        articlesData = articlesData.filter(
          (a) =>
            a.title?.toLowerCase().includes(q) ||
            a.content?.toLowerCase().includes(q) ||
            a.author?.username?.toLowerCase().includes(q)
        );
      }

      items.push(
        ...articlesData.map((a) => ({
          ...a,
          itemType: 'article' as const,
        }))
      );
    }

    // 4. Öğrenciler
    if (type === 'all' || type === 'user') {
      let { data: users } = await supabaseAdmin
        .from('users')
        .select('id, username, display_name, avatar_url, faculty, bio, created_at')
        .order('created_at', { ascending: false })
        .limit(30);

      let usersData = users || [];

      if (faculty) {
        usersData = usersData.filter((u) => u.faculty === faculty);
      }
      if (q) {
        usersData = usersData.filter(
          (u) =>
            u.username?.toLowerCase().includes(q) ||
            u.display_name?.toLowerCase().includes(q) ||
            u.bio?.toLowerCase().includes(q)
        );
      }

      items.push(
        ...usersData.map((u) => ({
          ...u,
          itemType: 'user' as const,
        }))
      );
    }

    // 5. Kulüpler
    if (type === 'all' || type === 'club') {
      let { data: clubs } = await supabaseAdmin
        .from('clubs')
        .select('*, president:president_id(username, display_name, avatar_url)')
        .order('name', { ascending: true })
        .limit(20);

      let clubsData = clubs || [];

      if (q) {
        clubsData = clubsData.filter(
          (c) =>
            c.name?.toLowerCase().includes(q) ||
            c.description?.toLowerCase().includes(q)
        );
      }

      items.push(
        ...clubsData.map((c) => ({
          ...c,
          itemType: 'club' as const,
        }))
      );
    }

    // Tümü modunda tarih bazlı karışım (yeni gelenler önce)
    if (type === 'all') {
      items.sort((a, b) => {
        const dateA = new Date(a.created_at || 0).getTime();
        const dateB = new Date(b.created_at || 0).getTime();
        return dateB - dateA;
      });
    }

    // Dilimleme (Pagination)
    const paginatedItems = items.slice(offset, offset + limit);
    const hasMore = offset + limit < items.length;

    // Bento Grid boyutsal kalıpları (1x1, 2x3, 3x2, 2x2, 4x5)
    const spanPatterns = ['1x1', '2x3', '1x1', '3x2', '1x1', '2x2', '1x1', '4x5', '1x1', '2x3'];
    const formattedItems = paginatedItems.map((item, index) => {
      const globalIndex = offset + index;
      const spanPattern =
        item.itemType === 'user' || item.itemType === 'club'
          ? '1x1'
          : spanPatterns[globalIndex % spanPatterns.length];

      return {
        ...item,
        spanPattern,
      };
    });

    return NextResponse.json({
      items: formattedItems,
      page,
      limit,
      hasMore,
      totalCount: items.length,
    });
  } catch (error) {
    console.error('[Keşfet Feed API Error]:', error);
    return NextResponse.json({ error: 'Keşfet akışı yüklenirken hata oluştu.' }, { status: 500 });
  }
}
