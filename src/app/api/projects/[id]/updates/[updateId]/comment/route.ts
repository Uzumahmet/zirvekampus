import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { supabaseAdmin } from '@/lib/supabase/server';
import { extractBearerToken } from '@/lib/utils';
import { sanitizeHtml } from '@/lib/sanitize';

export const runtime = 'nodejs';

interface Params {
  params: { id: string; updateId: string };
}

// POST /api/projects/[id]/updates/[updateId]/comment
// Proje güncellemesine yeni yorum ekle
export async function POST(request: NextRequest, { params }: Params) {
  const { updateId } = params;
  const token = extractBearerToken(request.headers.get('Authorization'));

  if (!token) {
    return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
  }

  try {
    const decoded = await verifyFirebaseToken(token);
    const userId = decoded.uid;
    const body = await request.json();
    const { content } = body as { content: string };

    if (!content?.trim()) {
      return NextResponse.json({ error: 'Yorum içeriği boş olamaz.' }, { status: 400 });
    }

    // Yorum ekle
    const { data: newComment, error: insertError } = await supabaseAdmin
      .from('project_update_comments')
      .insert({
        update_id: updateId,
        author_id: userId,
        content: sanitizeHtml(content.trim())
      })
      .select(`
        *,
        author:users!project_update_comments_author_id_fkey(username, display_name, avatar_url)
      `)
      .single();

    if (insertError) throw insertError;

    return NextResponse.json({ success: true, comment: newComment });
  } catch (err) {
    console.error('[Update Comment POST Error]', err);
    return NextResponse.json({ error: 'Yorum paylaşılamadı' }, { status: 500 });
  }
}

// PUT /api/projects/[id]/updates/[updateId]/comment
// Güncelleme yorumu düzenle
export async function PUT(request: NextRequest) {
  const token = extractBearerToken(request.headers.get('Authorization'));
  if (!token) {
    return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
  }

  try {
    const decoded = await verifyFirebaseToken(token);
    const userId = decoded.uid;
    const { commentId, content } = await request.json();

    if (!commentId || !content || !content.trim()) {
      return NextResponse.json({ error: 'Geçersiz parametreler.' }, { status: 400 });
    }

    const { data: comment } = await supabaseAdmin
      .from('project_update_comments')
      .select('author_id')
      .eq('id', commentId)
      .maybeSingle();

    if (!comment) {
      return NextResponse.json({ error: 'Yorum bulunamadı.' }, { status: 404 });
    }

    if (comment.author_id !== userId) {
      return NextResponse.json({ error: 'Bu yorumu düzenlemeye yetkiniz yok.' }, { status: 403 });
    }

    const { data: updatedComment, error: updateError } = await supabaseAdmin
      .from('project_update_comments')
      .update({ content: sanitizeHtml(content.trim()) })
      .eq('id', commentId)
      .select(`
        *,
        author:kullanicilar(username, display_name, avatar_url)
      `)
      .single();

    if (updateError) throw updateError;

    return NextResponse.json({ success: true, comment: updatedComment });
  } catch (err) {
    console.error('[Update Comment Update Error]', err);
    return NextResponse.json({ error: 'Yorum güncellenemedi.' }, { status: 500 });
  }
}

// DELETE /api/projects/[id]/updates/[updateId]/comment
// Güncelleme yorumu sil
export async function DELETE(request: NextRequest) {
  const token = extractBearerToken(request.headers.get('Authorization'));
  if (!token) {
    return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
  }

  try {
    const decoded = await verifyFirebaseToken(token);
    const userId = decoded.uid;
    const { searchParams } = new URL(request.url);
    const commentId = searchParams.get('commentId');

    if (!commentId) {
      return NextResponse.json({ error: 'Comment ID eksik.' }, { status: 400 });
    }

    // Kullanıcının rolünü al (Admin/Editor de silebilir)
    const { data: userProfile } = await supabaseAdmin
      .from('users')
      .select('role')
      .eq('id', userId)
      .single();

    const isAdminOrEditor = ['admin', 'editor'].includes(userProfile?.role || '');

    const { data: comment } = await supabaseAdmin
      .from('project_update_comments')
      .select('author_id')
      .eq('id', commentId)
      .maybeSingle();

    if (!comment) {
      return NextResponse.json({ error: 'Yorum bulunamadı.' }, { status: 404 });
    }

    if (comment.author_id !== userId && !isAdminOrEditor) {
      return NextResponse.json({ error: 'Bu yorumu silmeye yetkiniz yok.' }, { status: 403 });
    }

    const { error: deleteError } = await supabaseAdmin
      .from('project_update_comments')
      .delete()
      .eq('id', commentId);

    if (deleteError) throw deleteError;

    return NextResponse.json({ success: true, message: 'Yorum silindi.' });
  } catch (err) {
    console.error('[Update Comment Delete Error]', err);
    return NextResponse.json({ error: 'Yorum silinemedi.' }, { status: 500 });
  }
}
