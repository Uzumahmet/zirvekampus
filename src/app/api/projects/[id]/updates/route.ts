import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { supabaseAdmin } from '@/lib/supabase/server';
import { extractBearerToken } from '@/lib/utils';
import { sanitizeHtml } from '@/lib/sanitize';
import { deleteRemovedR2Media, extractAndDeleteR2Media } from '@/lib/storage/r2';

export const runtime = 'nodejs';

interface Params {
  params: { id: string };
}

// POST /api/projects/[id]/updates
// Projeye yeni bir timeline güncellemesi ekle
export async function POST(request: NextRequest, { params }: Params) {
  const projectId = params.id;
  const token = extractBearerToken(request.headers.get('Authorization'));
  if (!token) {
    return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
  }

  try {
    const decoded = await verifyFirebaseToken(token);
    const userId = decoded.uid;
    const body = await request.json();
    const { title, content, imageUrls } = body as {
      title: string;
      content: string;
      imageUrls?: string[];
    };

    if (!title?.trim() || !content?.trim()) {
      return NextResponse.json({ error: 'Başlık ve güncelleme içeriği zorunludur.' }, { status: 400 });
    }

    // 1. Projeyi kontrol et (Kullanıcı sahibi mi veya katkıda bulunanlardan biri mi?)
    const { data: project, error: projectError } = await supabaseAdmin
      .from('projects')
      .select('author_id, contributors')
      .eq('id', projectId)
      .single();

    if (projectError || !project) {
      return NextResponse.json({ error: 'Proje bulunamadı' }, { status: 404 });
    }

    const isOwner = project.author_id === userId;
    const isContributor = project.contributors && project.contributors.includes(userId);

    if (!isOwner && !isContributor) {
      return NextResponse.json({ error: 'Bu projeye güncelleme ekleme yetkiniz yok.' }, { status: 403 });
    }

    // 2. Güncellemeyi ekle
    const { data: newUpdate, error: insertError } = await supabaseAdmin
      .from('project_updates')
      .insert({
        project_id: projectId,
        author_id: userId,
        title: title.trim(),
        content: sanitizeHtml(content.trim()),
        image_urls: imageUrls || []
      })
      .select(`
        *,
        author:users!project_updates_author_id_fkey(username, display_name, avatar_url)
      `)
      .single();

    if (insertError) throw insertError;

    return NextResponse.json({
      success: true,
      update: {
        ...newUpdate,
        comments: [],
        likes_count: 0,
        liked_by_me: false
      }
    });
  } catch (err) {
    console.error('[Project Update POST Error]', err);
    return NextResponse.json({ error: 'Güncelleme paylaşılamadı' }, { status: 500 });
  }
}

// PUT /api/projects/[id]/updates
// Proje güncellemesini / kilometre taşını düzenle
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
    const { updateId, id, title, content, imageUrls, image_urls, is_featured } = body as {
      updateId?: string;
      id?: string;
      title?: string;
      content?: string;
      imageUrls?: string[];
      image_urls?: string[];
      is_featured?: boolean;
    };

    const targetUpdateId = updateId || id;
    if (!targetUpdateId) {
      return NextResponse.json({ error: 'Güncelleme ID zorunludur.' }, { status: 400 });
    }

    // 1. Projeyi ve Kullanıcı rolünü kontrol et
    const [{ data: project }, { data: userProfile }] = await Promise.all([
      supabaseAdmin.from('projects').select('author_id, contributors').eq('id', projectId).maybeSingle(),
      supabaseAdmin.from('users').select('role').eq('id', userId).maybeSingle(),
    ]);

    if (!project) {
      return NextResponse.json({ error: 'Proje bulunamadı' }, { status: 404 });
    }

    const isAdminOrEditor = ['admin', 'editor'].includes(userProfile?.role || '');
    const isProjectOwner = project.author_id === userId;
    const isProjectContributor = project.contributors && project.contributors.includes(userId);

    // 2. Mevcut güncellemeyi çek
    const { data: existingUpdate, error: updateFetchErr } = await supabaseAdmin
      .from('project_updates')
      .select('*')
      .eq('id', targetUpdateId)
      .eq('project_id', projectId)
      .maybeSingle();

    if (updateFetchErr || !existingUpdate) {
      return NextResponse.json({ error: 'Güncelleme bulunamadı' }, { status: 404 });
    }

    const isUpdateAuthor = existingUpdate.author_id === userId;

    if (!isUpdateAuthor && !isProjectOwner && !isProjectContributor && !isAdminOrEditor) {
      return NextResponse.json({ error: 'Bu güncellemeyi düzenleme yetkiniz yok.' }, { status: 403 });
    }

    // 3. Çıkarılan R2 medyalarını temizle
    await deleteRemovedR2Media(existingUpdate, body).catch((err) => {
      console.warn('[Project Update PUT] Removed R2 media cleanup warning:', err);
    });

    // 4. Güncelleme alanlarını oluştur
    const updateData: Record<string, any> = {};
    if (title && title.trim()) updateData.title = title.trim();
    if (content && content.trim()) updateData.content = sanitizeHtml(content.trim());
    const newImages = imageUrls || image_urls;
    if (newImages !== undefined) updateData.image_urls = newImages;
    if (is_featured !== undefined) updateData.is_featured = is_featured;

    const { data: updatedRecord, error: updateError } = await supabaseAdmin
      .from('project_updates')
      .update(updateData)
      .eq('id', targetUpdateId)
      .select(`
        *,
        author:users!project_updates_author_id_fkey(username, display_name, avatar_url)
      `)
      .single();

    if (updateError) throw updateError;

    return NextResponse.json({
      success: true,
      update: updatedRecord,
    });
  } catch (err) {
    console.error('[Project Update PUT Error]', err);
    return NextResponse.json({ error: 'Güncelleme düzenlenemedi' }, { status: 500 });
  }
}

// DELETE /api/projects/[id]/updates
// Proje güncellemesini / kilometre taşını sil
export async function DELETE(request: NextRequest, { params }: Params) {
  const projectId = params.id;
  const token = extractBearerToken(request.headers.get('Authorization'));
  if (!token) {
    return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
  }

  try {
    const decoded = await verifyFirebaseToken(token);
    const userId = decoded.uid;

    // Update ID'yi query param veya body'den al
    let targetUpdateId = request.nextUrl.searchParams.get('updateId') || request.nextUrl.searchParams.get('id');
    if (!targetUpdateId) {
      try {
        const body = await request.json();
        targetUpdateId = body.updateId || body.id;
      } catch (_) {}
    }

    if (!targetUpdateId) {
      return NextResponse.json({ error: 'Güncelleme ID zorunludur.' }, { status: 400 });
    }

    // 1. Projeyi ve Kullanıcı rolünü kontrol et
    const [{ data: project }, { data: userProfile }] = await Promise.all([
      supabaseAdmin.from('projects').select('author_id, contributors').eq('id', projectId).maybeSingle(),
      supabaseAdmin.from('users').select('role').eq('id', userId).maybeSingle(),
    ]);

    if (!project) {
      return NextResponse.json({ error: 'Proje bulunamadı' }, { status: 404 });
    }

    const isAdminOrEditor = ['admin', 'editor'].includes(userProfile?.role || '');
    const isProjectOwner = project.author_id === userId;

    // 2. Mevcut güncellemeyi çek
    const { data: existingUpdate, error: updateFetchErr } = await supabaseAdmin
      .from('project_updates')
      .select('*')
      .eq('id', targetUpdateId)
      .eq('project_id', projectId)
      .maybeSingle();

    if (updateFetchErr || !existingUpdate) {
      return NextResponse.json({ error: 'Güncelleme bulunamadı' }, { status: 404 });
    }

    const isUpdateAuthor = existingUpdate.author_id === userId;

    if (!isUpdateAuthor && !isProjectOwner && !isAdminOrEditor) {
      return NextResponse.json({ error: 'Bu güncellemeyi silme yetkiniz yok.' }, { status: 403 });
    }

    // 3. R2 üzerindeki medyaları temizle
    await extractAndDeleteR2Media([existingUpdate]).catch((err) => {
      console.warn('[Project Update DELETE] R2 media cleanup warning:', err);
    });

    // 4. Alt ilişkili beğenileri ve yorumları temizle
    await Promise.allSettled([
      supabaseAdmin.from('project_update_likes').delete().eq('update_id', targetUpdateId),
      supabaseAdmin.from('project_update_comments').delete().eq('update_id', targetUpdateId),
    ]);

    // 5. Güncellemeyi sil
    const { error: deleteError } = await supabaseAdmin
      .from('project_updates')
      .delete()
      .eq('id', targetUpdateId);

    if (deleteError) throw deleteError;

    return NextResponse.json({
      success: true,
      message: 'Proje güncellemesi başarıyla silindi',
    });
  } catch (err) {
    console.error('[Project Update DELETE Error]', err);
    return NextResponse.json({ error: 'Güncelleme silinemedi' }, { status: 500 });
  }
}

