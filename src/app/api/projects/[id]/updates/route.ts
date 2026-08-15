import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { supabaseAdmin } from '@/lib/supabase/server';
import { extractBearerToken } from '@/lib/utils';
import { sanitizeHtml } from '@/lib/sanitize';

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
