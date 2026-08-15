import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyFirebaseToken, deleteFirebaseStorageFile } from '@/lib/firebase/admin';
import { supabaseAdmin } from '@/lib/supabase/server';
import { extractBearerToken } from '@/lib/utils';
import { sanitizeHtml } from '@/lib/sanitize';
import { deleteObjectFromR2, extractAndDeleteR2Media, deleteRemovedR2Media } from '@/lib/storage/r2';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const revalidate = 0;

interface Params {
  params: { id: string };
}

// GET /api/projects/[id]
// Tek proje getir, detayları ve yorumları ile birlikte
export async function GET(request: NextRequest, { params }: Params) {
  const projectId = params.id;

  // Oturum açmış kullanıcının kimliğini doğrula (opsiyonel)
  let currentUserId: string | null = null;
  const token = extractBearerToken(request.headers.get('Authorization'));
  if (token) {
    try {
      const decoded = await verifyFirebaseToken(token);
      currentUserId = decoded.uid;
    } catch (e) {}
  }

  try {
    // 1. Proje detayını çek
    let project = null;
    let isPost = false;

    const { data: projData, error: projectError } = await supabaseAdmin
      .from('projects')
      .select(`
        *,
        author:users!projects_author_id_fkey(username, display_name, avatar_url, role)
      `)
      .eq('id', projectId)
      .single();

    if (projData) {
      project = projData;
      isPost = projData.faculty === 'gonderi';
    } else {
      const { data: postData } = await supabaseAdmin
        .from('posts')
        .select(`
          *,
          author:users!posts_author_id_fkey(username, display_name, avatar_url, role)
        `)
        .eq('id', projectId)
        .single();
      
      if (postData) {
        project = postData;
        isPost = true;
      }
    }

    if (!project) {
      return NextResponse.json({ error: 'İçerik bulunamadı' }, { status: 404 });
    }

    // Gönderi ise (Post), yorumlarını ve beğenilerini çekip dön
    if (isPost) {
      const isFromGonderilerTable = !projData; // projeler tablosunda yoksa gonderiler tablosundadır
      
      const { data: comments, error: commError } = await supabaseAdmin
        .from(isFromGonderilerTable ? 'post_comments' : 'project_comments')
        .select(`
          *,
          author:users(username, display_name, avatar_url)
        `)
        .eq(isFromGonderilerTable ? 'post_id' : 'project_id', projectId)
        .order('created_at', { ascending: true });

      if (commError) throw commError;

      const { count: postLikeCount } = await supabaseAdmin
        .from(isFromGonderilerTable ? 'post_likes' : 'project_likes')
        .select('*', { count: 'exact', head: true })
        .eq(isFromGonderilerTable ? 'post_id' : 'project_id', projectId);

      let postLikedByMe = false;
      if (currentUserId) {
        const { data: likeRecord } = await supabaseAdmin
          .from(isFromGonderilerTable ? 'post_likes' : 'project_likes')
          .select('user_id')
          .eq(isFromGonderilerTable ? 'post_id' : 'project_id', projectId)
          .eq('user_id', currentUserId)
          .maybeSingle();
        postLikedByMe = !!likeRecord;
      }

      return NextResponse.json({
        ...project,
        fakulte: 'gonderi',
        comments: comments || [],
        likes_count: postLikeCount ?? 0,
        liked_by_me: postLikedByMe,
      });
    }

    // Görüntülenme sayısını artır (sessizce) - sadece projeler için
    await supabaseAdmin
      .from('projects')
      .update({ views_count: (project.views_count || 0) + 1 })
      .eq('id', projectId);

    // 2. Güncellemeleri çek (yazar bilgisiyle)
    const { data: updates, error: updatesError } = await supabaseAdmin
      .from('project_updates')
      .select(`
        *,
        author:users!project_updates_author_id_fkey(username, display_name, avatar_url)
      `)
      .eq('project_id', projectId)
      .order('created_at', { ascending: false });

    if (updatesError) throw updatesError;

    // Her güncelleme için beğeni ve yorum bilgilerini çek
    const updatesWithStats = await Promise.all(
      (updates ?? []).map(async (upd) => {
        // Yorumları çek
        const { data: comments, error: commError } = await supabaseAdmin
          .from('project_update_comments')
          .select(`
            *,
            author:users!project_update_comments_author_id_fkey(username, display_name, avatar_url)
          `)
          .eq('update_id', upd.id)
          .order('created_at', { ascending: true });

        if (commError) throw commError;

        // Beğeni sayısı
        const { count: likeCount } = await supabaseAdmin
          .from('project_update_likes')
          .select('*', { count: 'exact', head: true })
          .eq('update_id', upd.id);

        // Kullanıcı beğendi mi?
        let likedByMe = false;
        if (currentUserId) {
          const { data: likeRecord } = await supabaseAdmin
            .from('project_update_likes')
            .select('user_id')
            .eq('update_id', upd.id)
            .eq('user_id', currentUserId)
            .maybeSingle();
          likedByMe = !!likeRecord;
        }

        return {
          ...upd,
          comments: comments ?? [],
          likes_count: likeCount ?? 0,
          liked_by_me: likedByMe,
        };
      })
    );

    // 3. Katkıda bulunanların profil bilgilerini çek
    let contributorProfiles: { id: string; username: string; display_name: string | null; avatar_url: string | null }[] = [];
    if (project.contributors && project.contributors.length > 0) {
      const { data: profiles } = await supabaseAdmin
        .from('users')
        .select('id, username, display_name, avatar_url')
        .in('id', project.contributors);
      contributorProfiles = profiles || [];
    }

    // 4. Proje genel beğeni durumunu al
    const { count: projectLikeCount } = await supabaseAdmin
      .from('project_likes')
      .select('*', { count: 'exact', head: true })
      .eq('project_id', projectId);

    let projectLikedByMe = false;
    if (currentUserId) {
      const { data: likeRecord } = await supabaseAdmin
        .from('project_likes')
        .select('user_id')
        .eq('project_id', projectId)
        .eq('user_id', currentUserId)
        .maybeSingle();
      projectLikedByMe = !!likeRecord;
    }

    return NextResponse.json({
      ...project,
      updates: updatesWithStats,
      contributor_profiles: contributorProfiles,
      likes_count: projectLikeCount ?? 0,
      liked_by_me: projectLikedByMe,
    });
  } catch (err) {
    console.error('[Project Detail GET Error]', err);
    return NextResponse.json({ error: 'Proje yüklenirken hata oluştu' }, { status: 500 });
  }
}

// PUT /api/projects/[id]
// Projeyi veya gönderiyi güncelle
export async function PUT(request: NextRequest, { params }: Params) {
  const projectId = params.id;
  const token = extractBearerToken(request.headers.get('Authorization'));

  if (!token) {
    return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
  }

  try {
    const decoded = await verifyFirebaseToken(token);
    const userId = decoded.uid;
    const body = await request.json();

    // Kullanıcının sistem rolünü al
    const { data: userProfile } = await supabaseAdmin
      .from('users')
      .select('role')
      .eq('id', userId)
      .single();
    const isAdminOrEditor = ['admin', 'editor'].includes(userProfile?.role || '');

    // Projeyi veya gönderiyi kontrol et
    let isPost = false;
    let authorId = null;
    let existingContributors: string[] = [];
    let existingRecord: any = null;

    const { data: projData } = await supabaseAdmin
      .from('projects')
      .select('*')
      .eq('id', projectId)
      .maybeSingle();

    if (projData) {
      existingRecord = projData;
      authorId = projData.author_id;
      existingContributors = projData.contributors || [];
    } else {
      const { data: postData } = await supabaseAdmin
        .from('posts')
        .select('*')
        .eq('id', projectId)
        .maybeSingle();
      
      if (postData) {
        existingRecord = postData;
        authorId = postData.author_id;
        isPost = true;
      }
    }

    if (!authorId) {
      return NextResponse.json({ error: 'İçerik bulunamadı' }, { status: 404 });
    }

    const isOwner = authorId === userId;
    const isContributor = existingContributors.includes(userId);

    if (!isOwner && !isContributor && !isAdminOrEditor) {
      return NextResponse.json({ error: 'Bu içeriği düzenlemeye yetkiniz yok.' }, { status: 403 });
    }

    if (isPost) {
      const { content } = body as { content: string };
      if (!content || !content.trim()) {
        return NextResponse.json({ error: 'İçerik boş olamaz.' }, { status: 400 });
      }

      const { error: updateError } = await supabaseAdmin
        .from('posts')
        .update({ description: sanitizeHtml(content.trim()) })
        .eq('id', projectId);

      if (updateError) throw updateError;
    } else {
      const {
        title,
        description,
        status,
        faculty,
        githubUrl,
        figmaUrl,
        demoUrl,
        techStack,
        contributors,
        imageUrls,
        coverImageUrl,
        bannerImageUrl,
        documentFiles,
        presentationUrl,
        progressPercentage,
        targetGoals,
        tags,
      } = body as {
        title?: string;
        description?: string;
        status?: string;
        faculty?: string;
        githubUrl?: string;
        figmaUrl?: string;
        demoUrl?: string;
        techStack?: string[];
        contributors?: string[];
        imageUrls?: string[];
        coverImageUrl?: string | null;
        bannerImageUrl?: string | null;
        documentFiles?: { name: string; url: string; size?: number }[];
        presentationUrl?: string | null;
        progressPercentage?: number;
        targetGoals?: string[];
        tags?: string[];
      };

      if (!title || !title.trim() || !description || !description.trim()) {
        return NextResponse.json({ error: 'Başlık ve açıklama boş olamaz.' }, { status: 400 });
      }

      const updateData: Record<string, unknown> = {
        title: title.trim(),
        description: sanitizeHtml(description.trim()),
        github_url: githubUrl !== undefined ? (githubUrl || null) : undefined,
        figma_url: figmaUrl !== undefined ? (figmaUrl || null) : undefined,
        demo_url: demoUrl !== undefined ? (demoUrl || null) : undefined,
        tech_stack: techStack !== undefined ? techStack : undefined,
        tags: tags !== undefined ? tags : undefined,
        cover_image_url: coverImageUrl !== undefined ? (coverImageUrl || null) : undefined,
        banner_image_url: bannerImageUrl !== undefined ? (bannerImageUrl || null) : undefined,
        presentation_url: presentationUrl !== undefined ? (presentationUrl || null) : undefined,
        document_files: documentFiles !== undefined ? documentFiles : undefined,
        progress_percentage: progressPercentage !== undefined ? progressPercentage : undefined,
        target_goals: targetGoals !== undefined ? targetGoals : undefined,
      };

      if (status) updateData.status = status;
      if (faculty !== undefined) updateData.faculty = faculty || null;
      // Sadece proje sahibi veya admin/editor üyeleri değiştirebilir
      if (contributors !== undefined && (isOwner || isAdminOrEditor)) {
        updateData.contributors = contributors;
      }
      if (imageUrls !== undefined) updateData.image_urls = imageUrls;

      // Undefined alanları temizle
      Object.keys(updateData).forEach((key) => {
        if (updateData[key] === undefined) delete updateData[key];
      });

      const { error: updateError } = await supabaseAdmin
        .from('projects')
        .update(updateData)
        .eq('id', projectId);

      if (updateError) throw updateError;
    }

    // Düzenleme sırasında içeriğin nesnesinden/metninden çıkarılan eski R2 medya dosyalarını temizle (Kapak, Arka Plan vb.)
    await deleteRemovedR2Media(existingRecord, body).catch((err) => {
      console.warn('[Project/Post Update] Removed R2 media delete warning:', err);
    });

    return NextResponse.json({ success: true, message: 'İçerik güncellendi' });
  } catch (err) {
    console.error('[Project/Post UPDATE Error]', err);
    return NextResponse.json({ error: 'Güncelleme yapılamadı' }, { status: 500 });
  }
}

// DELETE /api/projects/[id]
// Projeyi sil (Sadece Proje Yöneticisi)
export async function DELETE(request: NextRequest, { params }: Params) {
  const projectId = params.id;
  const token = extractBearerToken(request.headers.get('Authorization'));

  if (!token) {
    return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
  }

  try {
    const decoded = await verifyFirebaseToken(token);
    const userId = decoded.uid;

    // Kullanıcının rolünü al
    const { data: userProfile } = await supabaseAdmin
      .from('users')
      .select('role')
      .eq('id', userId)
      .single();

    // Projeyi veya gönderiyi kontrol et
    let project: any = null;
    let isPost = false;

    const { data: projData } = await supabaseAdmin
      .from('projects')
      .select('*')
      .eq('id', projectId)
      .maybeSingle();

    if (projData) {
      project = projData;
    } else {
      const { data: postData } = await supabaseAdmin
        .from('posts')
        .select('*')
        .eq('id', projectId)
        .maybeSingle();
      
      if (postData) {
        project = postData;
        isPost = true;
      }
    }

    if (!project) {
      return NextResponse.json({ error: 'İçerik bulunamadı' }, { status: 404 });
    }

    const isAdminOrEditor = ['admin', 'editor'].includes(userProfile?.role || '');
    const isOwner = project.author_id === userId;

    if (!isOwner && !isAdminOrEditor) {
      return NextResponse.json({ error: 'Bu projeyi silmeye sadece ana proje yöneticisinin yetkisi vardır.' }, { status: 403 });
    }

    // İlişkili project_updates, recruitment ads ve videos verilerini de çek
    const [{ data: updatesData }, { data: recruitmentData }, { data: videosData }] = await Promise.all([
      supabaseAdmin.from('project_updates').select('*').eq('project_id', projectId),
      supabaseAdmin.from('project_recruitment_ads').select('*').eq('project_id', projectId),
      supabaseAdmin.from('videos').select('*').eq('project_id', projectId),
    ]);

    // Cloudflare R2 üzerindeki kapak resmi, arka plan resmi, dokümanlar, gönderiler ve videolar dâhil TÜM medyaları sil
    await extractAndDeleteR2Media([project, updatesData, recruitmentData, videosData]).catch((err) => {
      console.warn('[Project/Post Delete] Cloudflare R2 medya temizleme uyarısı:', err);
    });

    const updateIds = (updatesData || []).map((u: any) => u.id).filter(Boolean);

    // Bağımlı (child) tüm ilişkili veritabanı kayıtlarını temizle (Cascade Delete)
    await Promise.allSettled([
      supabaseAdmin.from('post_comments').delete().eq('post_id', projectId),
      supabaseAdmin.from('post_likes').delete().eq('post_id', projectId),
      supabaseAdmin.from('project_likes').delete().eq('project_id', projectId),
      supabaseAdmin.from('project_comments').delete().eq('project_id', projectId),
      supabaseAdmin.from('saved_posts').delete().eq('post_id', projectId),
      supabaseAdmin.from('collection_items').delete().eq('project_id', projectId),
      supabaseAdmin.from('reposts').delete().eq('post_id', projectId),
      ...(updateIds.length > 0
        ? [
            supabaseAdmin.from('project_update_likes').delete().in('update_id', updateIds),
            supabaseAdmin.from('project_update_comments').delete().in('update_id', updateIds),
          ]
        : []),
      supabaseAdmin.from('project_updates').delete().eq('project_id', projectId),
      supabaseAdmin.from('project_recruitment_ads').delete().eq('project_id', projectId),
      supabaseAdmin.from('project_handover_requests').delete().eq('project_id', projectId),
      supabaseAdmin.from('videos').delete().eq('project_id', projectId),
    ]);

    // Projeyi ana tablodan sil
    const { error: deleteError } = await supabaseAdmin
      .from('projects')
      .delete()
      .eq('id', projectId);

    if (deleteError) {
      await supabaseAdmin.from('posts').delete().eq('id', projectId);
    }

    // Firebase Storage üzerindeki eski görselleri / videoları da temizle (varsa)
    const mediaUrls: string[] = [];
    if (project) {
      if (Array.isArray(project.image_urls)) mediaUrls.push(...project.image_urls);
      if (Array.isArray(project.media_urls)) mediaUrls.push(...project.media_urls);
      if (typeof project.thumbnail_url === 'string') mediaUrls.push(project.thumbnail_url);
      if (typeof project.cover_image_url === 'string') mediaUrls.push(project.cover_image_url);
      if (typeof project.banner_url === 'string') mediaUrls.push(project.banner_url);
      if (typeof project.video_url === 'string') mediaUrls.push(project.video_url);
    }

    if (mediaUrls.length > 0) {
      Promise.allSettled(
        mediaUrls.map((url) => {
          if (url.includes('firebasestorage.googleapis.com')) {
            return deleteFirebaseStorageFile(url);
          }
          return Promise.resolve(false);
        })
      ).catch((err) => {
        console.warn('[Project/Post Delete] Firebase Storage medya temizleme uyarısı:', err);
      });
    }


    return NextResponse.json({ success: true, message: 'İçerik başarıyla silindi' });
  } catch (err: unknown) {
    console.error('[Project DELETE Error]', err);
    return NextResponse.json({ error: (err as Error)?.message || 'Gönderi silinemedi' }, { status: 500 });
  }
}
