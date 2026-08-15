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

// POST /api/projects/[id]/comment
// Projeye yorum yap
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
    const { content } = body as { content: string };

    if (!content || !content.trim()) {
      return NextResponse.json({ error: 'Yorum içeriği boş olamaz.' }, { status: 400 });
    }

    // Gönderi mi proje mi kontrol et
    const { data: postData } = await supabaseAdmin
      .from('posts')
      .select('id')
      .eq('id', projectId)
      .maybeSingle();

    const isPost = !!postData;
    const commentTable = isPost ? 'post_comments' : 'project_comments';
    const idField = isPost ? 'post_id' : 'project_id';
    const fkeyLabel = isPost ? 'post_comments_author_id_fkey' : 'project_comments_author_id_fkey';

    // Yorum kaydını oluştur
    const { data: newComment, error: insertError } = await supabaseAdmin
      .from(commentTable)
      .insert({
        [idField]: projectId,
        author_id: userId,
        content: sanitizeHtml(content.trim()),
      })
      .select(`
        *,
        author:users(username, display_name, avatar_url)
      `)
      .single();

    if (insertError) throw insertError;

    return NextResponse.json({ success: true, comment: newComment });
  } catch (err) {
    console.error('[Project Comment Error]', err);
    return NextResponse.json({ error: 'Yorum paylaşılamadı' }, { status: 500 });
  }
}

// PUT /api/projects/[id]/comment
// Yorum düzenle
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

    // Yorumun hangi tabloda olduğunu bul
    let targetTable: 'post_comments' | 'project_comments' | null = null;
    
    // 1. Gönderi yorumlarında ara
    const { data: gComm } = await supabaseAdmin
      .from('post_comments')
      .select('author_id')
      .eq('id', commentId)
      .maybeSingle();

    if (gComm) {
      targetTable = 'post_comments';
      if (gComm.author_id !== userId) {
        return NextResponse.json({ error: 'Bu yorumu düzenlemeye yetkiniz yok.' }, { status: 403 });
      }
    } else {
      // 2. Proje yorumlarında ara
      const { data: pComm } = await supabaseAdmin
        .from('project_comments')
        .select('author_id')
        .eq('id', commentId)
        .maybeSingle();

      if (pComm) {
        targetTable = 'project_comments';
        if (pComm.author_id !== userId) {
          return NextResponse.json({ error: 'Bu yorumu düzenlemeye yetkiniz yok.' }, { status: 403 });
        }
      }
    }

    if (!targetTable) {
      return NextResponse.json({ error: 'Yorum bulunamadı.' }, { status: 404 });
    }

    // Güncelle
    const { data: updatedComment, error: updateError } = await supabaseAdmin
      .from(targetTable)
      .update({ content: sanitizeHtml(content.trim()) })
      .eq('id', commentId)
      .select(`
        *,
        author:users(username, display_name, avatar_url)
      `)
      .single();

    if (updateError) throw updateError;

    return NextResponse.json({ success: true, comment: updatedComment });
  } catch (err) {
    console.error('[Comment Update Error]', err);
    return NextResponse.json({ error: 'Yorum güncellenemedi.' }, { status: 500 });
  }
}

// DELETE /api/projects/[id]/comment
// Yorum sil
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

    // Yorumun hangi tabloda olduğunu bul
    let targetTable: 'post_comments' | 'project_comments' | null = null;
    let authorId = null;

    const { data: gComm } = await supabaseAdmin
      .from('post_comments')
      .select('author_id')
      .eq('id', commentId)
      .maybeSingle();

    if (gComm) {
      targetTable = 'post_comments';
      authorId = gComm.author_id;
    } else {
      const { data: pComm } = await supabaseAdmin
        .from('project_comments')
        .select('author_id')
        .eq('id', commentId)
        .maybeSingle();

      if (pComm) {
        targetTable = 'project_comments';
        authorId = pComm.author_id;
      }
    }

    if (!targetTable) {
      return NextResponse.json({ error: 'Yorum bulunamadı.' }, { status: 404 });
    }

    if (authorId !== userId && !isAdminOrEditor) {
      return NextResponse.json({ error: 'Bu yorumu silmeye yetkiniz yok.' }, { status: 403 });
    }

    const { error: deleteError } = await supabaseAdmin
      .from(targetTable)
      .delete()
      .eq('id', commentId);

    if (deleteError) throw deleteError;

    return NextResponse.json({ success: true, message: 'Yorum silindi.' });
  } catch (err) {
    console.error('[Comment Delete Error]', err);
    return NextResponse.json({ error: 'Yorum silinemedi.' }, { status: 500 });
  }
}
