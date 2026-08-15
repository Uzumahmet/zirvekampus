import { NextResponse } from 'next/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { supabaseAdmin } from '@/lib/supabase/server';
import { extractBearerToken } from '@/lib/utils';

export const runtime = 'nodejs';

// GET /api/article/comments?articleId=xyz
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const articleId = searchParams.get('articleId');

    if (!articleId) {
      return NextResponse.json({ error: 'articleId gereklidir.' }, { status: 400 });
    }

    const { data: comments, error } = await supabaseAdmin
      .from('article_comments')
      .select(`
        *,
        author:users(id, username, display_name, avatar_url)
      `)
      .eq('article_id', articleId)
      .order('created_at', { ascending: false });

    if (error) {
      console.warn('[Article Comments GET Warning]:', error.message);
      return NextResponse.json([]);
    }

    return NextResponse.json(comments || []);
  } catch (error) {
    console.error('[Article Comments GET Error]:', error);
    return NextResponse.json({ error: 'Yorumlar çekilemedi.' }, { status: 500 });
  }
}

// POST /api/article/comments
export async function POST(request: Request) {
  try {
    const token = extractBearerToken(request.headers.get('Authorization'));
    if (!token) {
      return NextResponse.json({ error: 'Yorum yapmak için giriş yapmalısınız.' }, { status: 401 });
    }

    const decoded = await verifyFirebaseToken(token);
    const userId = decoded.uid;

    const body = await request.json();
    const { articleId, content } = body;

    if (!articleId || !content || !content.trim()) {
      return NextResponse.json({ error: 'Lütfen geçerli bir yorum yazın.' }, { status: 400 });
    }

    // Ensure article exists
    const { data: article } = await supabaseAdmin
      .from('articles')
      .select('id')
      .eq('id', articleId)
      .maybeSingle();

    if (!article) {
      return NextResponse.json({ error: 'Makale bulunamadı.' }, { status: 404 });
    }

    const commentContent = content.trim().slice(0, 2000);

    const { data: newComment, error } = await supabaseAdmin
      .from('article_comments')
      .insert({
        article_id: articleId,
        author_id: userId,
        content: commentContent,
      })
      .select(`
        *,
        author:users(id, username, display_name, avatar_url)
      `)
      .single();

    if (error) {
      console.error('[Article Comments POST Error]:', error);
      return NextResponse.json({ error: 'Yorum kaydedilemedi.' }, { status: 500 });
    }

    return NextResponse.json({ success: true, comment: newComment });
  } catch (error) {
    console.error('[Article Comments POST Server Error]:', error);
    return NextResponse.json({ error: 'Sunucu hatası.' }, { status: 500 });
  }
}

// DELETE /api/article/comments?id=xyz
export async function DELETE(request: Request) {
  try {
    const token = extractBearerToken(request.headers.get('Authorization'));
    if (!token) {
      return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
    }

    const decoded = await verifyFirebaseToken(token);
    const userId = decoded.uid;

    const { searchParams } = new URL(request.url);
    const commentId = searchParams.get('id');

    if (!commentId) {
      return NextResponse.json({ error: 'Yorum ID gereklidir.' }, { status: 400 });
    }

    // Check comment & user role
    const { data: comment } = await supabaseAdmin
      .from('article_comments')
      .select('*, article:articles(author_id)')
      .eq('id', commentId)
      .maybeSingle();

    if (!comment) {
      return NextResponse.json({ error: 'Yorum bulunamadı.' }, { status: 404 });
    }

    const { data: user } = await supabaseAdmin
      .from('users')
      .select('role')
      .eq('id', userId)
      .maybeSingle();

    const isCommentOwner = comment.author_id === userId;
    const isArticleOwner = (comment.article as any)?.author_id === userId;
    const isStaff = ['admin', 'editor'].includes(user?.role || '');

    if (!isCommentOwner && !isArticleOwner && !isStaff) {
      return NextResponse.json({ error: 'Bu yorumu silme yetkiniz yok.' }, { status: 403 });
    }

    const { error: delErr } = await supabaseAdmin
      .from('article_comments')
      .delete()
      .eq('id', commentId);

    if (delErr) {
      return NextResponse.json({ error: 'Yorum silinemedi.' }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[Article Comments DELETE Error]:', error);
    return NextResponse.json({ error: 'Sunucu hatası.' }, { status: 500 });
  }
}
