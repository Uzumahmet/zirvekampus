import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { supabaseAdmin } from '@/lib/supabase/server';
import { extractBearerToken } from '@/lib/utils';

export const runtime = 'nodejs';

interface Params {
  params: { id: string; updateId: string };
}

// POST /api/projects/[id]/updates/[updateId]/feature
// Proje güncellemesini / gönderisini öne çıkar (pin / feature toggle)
export async function POST(request: NextRequest, { params }: Params) {
  const { id: projectId, updateId } = params;
  const token = extractBearerToken(request.headers.get('Authorization'));

  if (!token) {
    return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
  }

  try {
    const decoded = await verifyFirebaseToken(token);
    const userId = decoded.uid;

    // 1. Projeyi kontrol et (Sadece proje sahibi veya admin/editor öne çıkarabilir)
    const { data: project } = await supabaseAdmin
      .from('projects')
      .select('author_id, contributors')
      .eq('id', projectId)
      .single();

    if (!project) {
      return NextResponse.json({ error: 'Proje bulunamadı' }, { status: 404 });
    }

    const { data: userProfile } = await supabaseAdmin
      .from('users')
      .select('role')
      .eq('id', userId)
      .single();

    const isAdminOrEditor = ['admin', 'editor'].includes(userProfile?.role || '');
    const isOwner = project.author_id === userId;
    const isContributor = project.contributors && project.contributors.includes(userId);

    if (!isOwner && !isContributor && !isAdminOrEditor) {
      return NextResponse.json({ error: 'Bu işlemi yapmaya yetkiniz yok.' }, { status: 403 });
    }

    // 2. Mevcut güncelleme durumunu al
    const { data: currentUpdate } = await supabaseAdmin
      .from('project_updates')
      .select('is_featured')
      .eq('id', updateId)
      .single();

    const newFeaturedState = !(currentUpdate?.is_featured ?? false);

    // 3. Güncelle
    const { error: updateError } = await supabaseAdmin
      .from('project_updates')
      .update({ is_featured: newFeaturedState })
      .eq('id', updateId);

    if (updateError) throw updateError;

    return NextResponse.json({
      success: true,
      is_featured: newFeaturedState,
      message: newFeaturedState ? 'Gönderi öne çıkarıldı' : 'Gönderi öne çıkarılanlardan kaldırıldı',
    });
  } catch (err) {
    console.error('[Feature Update POST Error]', err);
    return NextResponse.json({ error: 'İşlem gerçekleştirilemedi.' }, { status: 500 });
  }
}
