import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { extractBearerToken } from '@/lib/utils';
import { sanitizeHtml } from '@/lib/sanitize';

// GET /api/video/[id]/comment - Fetch comments for a video
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const videoId = params.id;

    const { data: comments, error } = await supabaseAdmin
      .from('video_comments')
      .select(`
        id,
        video_id,
        user_id,
        content,
        created_at,
        author:kullanicilar(
          id,
          display_name,
          username,
          avatar_url
        )
      `)
      .eq('video_id', videoId)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Fetch video comments DB error:', error);
      return NextResponse.json({ comments: [] });
    }

    const formatted = (comments || []).map((c: Record<string, unknown>) => {
      const authorObj = Array.isArray(c.author) ? (c.author as Record<string, unknown>[])[0] : (c.author as Record<string, unknown>);
      return {
        id: c.id,
        content: c.content,
        created_at: c.created_at,
        author: {
          id: authorObj?.id || c.user_id,
          name: authorObj?.display_name || 'ideora Üyesi',
          username: authorObj?.username || 'kampuslu',
          avatar_url: authorObj?.avatar_url,
        },
      };
    });

    return NextResponse.json({ comments: formatted });
  } catch (err: unknown) {
    console.error('Fetch video comments error:', err);
    return NextResponse.json({ comments: [] });
  }
}

// POST /api/video/[id]/comment - Add a comment to a video
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const videoId = params.id;
    const token = extractBearerToken(req.headers.get('Authorization'));

    if (!token) {
      return NextResponse.json({ error: 'Yorum yapmak için giriş yapmalısınız.' }, { status: 401 });
    }

    let decoded;
    try {
      decoded = await verifyFirebaseToken(token);
    } catch (authErr) {
      return NextResponse.json({ error: 'Geçersiz oturum. Lütfen tekrar giriş yapın.' }, { status: 401 });
    }

    const { content } = await req.json();
    if (!content || !content.trim()) {
      return NextResponse.json({ error: 'Yorum boş olamaz.' }, { status: 400 });
    }

    const sanitizedContent = sanitizeHtml(content.trim());

    const { data: newComment, error } = await supabaseAdmin
      .from('video_comments')
      .insert({
        video_id: videoId,
        user_id: decoded.uid,
        content: sanitizedContent,
      })
      .select(`
        id,
        video_id,
        user_id,
        content,
        created_at,
        author:kullanicilar(
          id,
          display_name,
          username,
          avatar_url
        )
      `)
      .single();

    if (error) {
      console.error('Post video comment insert error:', error);
      return NextResponse.json({ error: 'Yorum veritabanına eklenemedi.' }, { status: 500 });
    }

    const typedComment = newComment as unknown as { id: string; content: string; created_at: string; author: { id?: string; display_name?: string; username?: string; avatar_url?: string } | { id?: string; display_name?: string; username?: string; avatar_url?: string }[] };
    const authorObj = Array.isArray(typedComment.author)
      ? typedComment.author[0]
      : typedComment.author;

    return NextResponse.json({
      success: true,
      comment: {
        id: newComment.id,
        content: newComment.content,
        created_at: newComment.created_at,
        author: {
          id: authorObj?.id || decoded.uid,
          name: authorObj?.display_name || 'ideora Üyesi',
          username: authorObj?.username || 'kampuslu',
          avatar_url: authorObj?.avatar_url,
        },
      },
    });
  } catch (err: unknown) {
    console.error('Post video comment error:', err);
    return NextResponse.json({ error: 'Yorum eklenemedi.' }, { status: 500 });
  }
}
