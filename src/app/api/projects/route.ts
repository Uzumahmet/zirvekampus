import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { supabaseAdmin } from '@/lib/supabase/server';
import { extractBearerToken } from '@/lib/utils';
import { sanitizeHtml } from '@/lib/sanitize';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const revalidate = 0;

// GET /api/projects
// Projeleri listele (arama veya fakülte filtresi ile)
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q');
  const faculty = searchParams.get('faculty') || searchParams.get('fakulte');
  const limit = parseInt(searchParams.get('limit') ?? '20', 10);

  // Oturum açmış kullanıcının kimliğini doğrula (beğenileri kontrol etmek için opsiyonel)
  let currentUserId: string | null = null;
  const token = extractBearerToken(request.headers.get('Authorization'));
  if (token) {
    try {
      const decoded = await verifyFirebaseToken(token);
      currentUserId = decoded.uid;
    } catch (e) {
      console.warn('[Projects API] Geçersiz token (opsiyonel auth):', e);
    }
  }

  try {
    if (faculty === 'gonderi') {
      let queryBuilder = supabaseAdmin
        .from('posts')
        .select(`
          *,
          author:users!posts_author_id_fkey(username, display_name, avatar_url)
        `)
        .order('created_at', { ascending: false });

      if (query) {
        queryBuilder = queryBuilder.ilike('description', `%${query}%`);
      }

      const { data: posts, error } = await queryBuilder.limit(limit);
      if (error) throw error;

      const postsWithStats = await Promise.all(
        (posts ?? []).map(async (post) => {
          const { count: commentCount } = await supabaseAdmin
            .from('post_comments')
            .select('*', { count: 'exact', head: true })
            .eq('post_id', post.id);

          const { count: likeCount } = await supabaseAdmin
            .from('post_likes')
            .select('*', { count: 'exact', head: true })
            .eq('post_id', post.id);

          let likedByMe = false;
          if (currentUserId) {
            const { data: likeRecord } = await supabaseAdmin
              .from('post_likes')
              .select('user_id')
              .eq('post_id', post.id)
              .eq('user_id', currentUserId)
              .maybeSingle();
            likedByMe = !!likeRecord;
          }

          return {
            ...post,
            fakulte: 'gonderi',
            comment_count: commentCount ?? 0,
            likes_count: likeCount ?? 0,
            liked_by_me: likedByMe,
          };
        })
      );

      return NextResponse.json(postsWithStats);
    }

    let queryBuilder = supabaseAdmin
      .from('projects')
      .select(`
        *,
        author:users!projects_author_id_fkey(username, display_name, avatar_url),
        comment_count:project_comments(count),
        likes_count:project_likes(count)
      `)
      .order('created_at', { ascending: false });

    if (faculty) {
      queryBuilder = queryBuilder.eq('faculty', faculty);
    } else {
      queryBuilder = queryBuilder.not('faculty', 'eq', 'gonderi');
    }

    if (query) {
      queryBuilder = queryBuilder.or(`title.ilike.%${query}%,description.ilike.%${query}%`);
    }

    const { data: projects, error } = await queryBuilder.limit(limit);

    if (error) throw error;

    // Yazar ilişkisi null olan projeler için toplu profil sorgusu
    const rawProjects = projects ?? [];
    const missingAuthorIds = Array.from(new Set(rawProjects.filter((p) => !p.author && p.author_id).map((p) => p.author_id)));
    const authorsMap = new Map<string, any>();
    if (missingAuthorIds.length > 0) {
      const { data: authors } = await supabaseAdmin
        .from('users')
        .select('id, username, display_name, avatar_url')
        .in('id', missingAuthorIds);

      if (authors) {
        authors.forEach((a) => authorsMap.set(a.id, a));
      }
    }

    // Kullanıcının beğendiği projeleri tek bir sorguyla topluca çek (N+1 önleme)
    const projectIds = rawProjects.map((p) => p.id);
    let likedProjectIds = new Set<string>();

    if (currentUserId && projectIds.length > 0) {
      const { data: userLikes, error: likesError } = await supabaseAdmin
        .from('project_likes')
        .select('project_id')
        .eq('user_id', currentUserId)
        .in('project_id', projectIds);

      if (!likesError && userLikes) {
        likedProjectIds = new Set(userLikes.map((l) => l.project_id));
      }
    }

    // İstatistikleri ve beğeni durumunu in-memory eşleştir
    const projectsWithStats = rawProjects.map((project) => {
      const commentCount = Array.isArray(project.comment_count)
        ? project.comment_count[0]?.count ?? 0
        : project.comment_count ?? 0;

      const likesCount = Array.isArray(project.likes_count)
        ? project.likes_count[0]?.count ?? 0
        : project.likes_count ?? 0;

      const author = project.author || (project.author_id ? authorsMap.get(project.author_id) : null);

      return {
        ...project,
        author,
        comment_count: Number(commentCount),
        likes_count: Number(likesCount),
        liked_by_me: likedProjectIds.has(project.id),
      };
    });

    return NextResponse.json(projectsWithStats);
  } catch (err) {
    console.error('[Projects GET Error]', err);
    return NextResponse.json({ error: 'Projeler yüklenemedi' }, { status: 500 });
  }
}

// POST /api/projects
// Yeni proje oluştur
export async function POST(request: NextRequest) {
  const token = extractBearerToken(request.headers.get('Authorization'));
  if (!token) {
    return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
  }

  try {
    const decoded = await verifyFirebaseToken(token);
    const body = await request.json();
    const {
      title,
      description,
      imageUrls,
      faculty,
      githubUrl,
      figmaUrl,
      demoUrl,
      status,
      techStack,
      contributors,
      spotVideoUrl,
      presentationVideoUrl,
      documentFiles,
      coverImageUrl,
      bannerImageUrl,
    } = body as {
      title: string;
      description: string;
      imageUrls: string[];
      faculty: string;
      githubUrl?: string;
      figmaUrl?: string;
      demoUrl?: string;
      status?: string;
      techStack?: string[];
      contributors?: string[];
      spotVideoUrl?: string;
      presentationVideoUrl?: string;
      documentFiles?: { name: string; url: string; size?: number }[];
      coverImageUrl?: string;
      bannerImageUrl?: string;
      tags?: string[];
    };

    if (!title?.trim() || !description?.trim()) {
      return NextResponse.json({ error: 'Başlık ve açıklama alanları zorunludur.' }, { status: 400 });
    }
    if (!title || title.length > 200) {
      return NextResponse.json({ error: 'Proje başlığı 1-200 karakter olmalıdır.' }, { status: 400 });
    }
    if (description && description.length > 5000) {
      return NextResponse.json({ error: 'Proje açıklaması en fazla 5000 karakter olabilir.' }, { status: 400 });
    }

    const selectedFaculty = faculty?.trim() || (body as any).fakulte?.trim();

    if (!selectedFaculty) {
      return NextResponse.json({ error: 'Lütfen bir fakülte seçin.' }, { status: 400 });
    }

    const effectivePresentationUrl = (presentationVideoUrl || spotVideoUrl)?.trim() || null;

    let project: any = null;
    const insertPayload: Record<string, any> = {
      title: title.trim(),
      description: sanitizeHtml(description.trim()),
      image_urls: imageUrls || [],
      cover_image_url: coverImageUrl?.trim() || (imageUrls && imageUrls[0]) || null,
      banner_image_url: bannerImageUrl?.trim() || null,
      author_id: decoded.uid,
      faculty: selectedFaculty,
      github_url: githubUrl?.trim() || null,
      figma_url: figmaUrl?.trim() || null,
      demo_url: demoUrl?.trim() || null,
      status: status || 'in_progress',
      tech_stack: techStack || [],
      contributors: [decoded.uid],
      document_files: documentFiles || [],
      presentation_url: effectivePresentationUrl,
    };

    if (Array.isArray((body as any).tags)) {
      insertPayload.tags = (body as any).tags;
    }

    // Supabase'e kaydet
    const { data: insertedProject, error: insertError } = await supabaseAdmin
      .from('projects')
      .insert(insertPayload)
      .select('*')
      .single();

    if (insertError) {
      console.warn('[POST /api/projects] Birincil ekleme başarısız, etiket olmadan deneniyor:', insertError.message);
      // Fallback: DB şemasında tags sütunu henüz yoksa tags süzülüp tekrar denenir
      delete insertPayload.tags;
      const { data: fallbackProject, error: fallbackError } = await supabaseAdmin
        .from('projects')
        .insert(insertPayload)
        .select('*')
        .single();

      if (fallbackError) {
        console.error('[POST /api/projects] Veritabanı ekleme hatası:', fallbackError);
        throw fallbackError;
      }
      project = fallbackProject;
    } else {
      project = insertedProject;
    }

    // Etiketlenen ekip arkadaşlarına davet gönder
    const taggedContributors = (contributors || []).filter((id) => id !== decoded.uid);
    if (taggedContributors.length > 0 && project?.id) {
      try {
        const inviteRecords = taggedContributors.map((inviteeId) => ({
          target_type: 'project',
          target_id: project.id,
          target_title: title.trim(),
          inviter_id: decoded.uid,
          invitee_id: inviteeId,
          status: 'pending',
        }));
        await supabaseAdmin
          .from('contributor_invitations')
          .upsert(inviteRecords, { onConflict: 'target_type,target_id,invitee_id' });
      } catch (inviteErr) {
        console.warn('[POST /api/projects] Davet oluşturulurken uyarı:', inviteErr);
      }
    }

    // Proje Sunum videosu varsa videos tablosuna kaydet
    if (effectivePresentationUrl && project?.id) {
      try {
        await supabaseAdmin.from('videos').insert({
          user_id: decoded.uid,
          title: `${title.trim()} - Proje Sunumu 🎬`,
          description: `Proje Sunum Videosu`,
          category: 'proje_sunumu',
          video_url: effectivePresentationUrl,
          duration_seconds: 180,
          project_id: project.id,
          video_type: 'presentation',
        });
      } catch (err) {
        console.warn('Presentation video insert warn:', err);
      }
    }

    // İlk güncelleme (Milestone) girdisini otomatik ekle (Proje Açıklaması ve Kapak Resmi ile)
    const initialCover = coverImageUrl?.trim() || (imageUrls && imageUrls[0]) || null;
    const initialImages = initialCover ? [initialCover] : (imageUrls || []);

    if (project?.id) {
      try {
        await supabaseAdmin
          .from('project_updates')
          .insert({
            project_id: project.id,
            author_id: decoded.uid,
            title: 'Proje Başlatıldı 🚀',
            content: sanitizeHtml(description.trim()),
            image_urls: initialImages
          });
      } catch (updErr) {
        console.warn('Initial project update error:', updErr);
      }
    }

    return NextResponse.json({ success: true, project });
  } catch (err: any) {
    console.error('[Projects POST Error]', err);
    return NextResponse.json({ error: err?.message || 'Proje paylaşılamadı' }, { status: 500 });
  }
}
