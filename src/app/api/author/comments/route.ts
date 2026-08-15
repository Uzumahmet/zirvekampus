import { NextResponse } from 'next/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { supabaseAdmin } from '@/lib/supabase/server';
import { extractBearerToken } from '@/lib/utils';

export const runtime = 'nodejs';

// GET /api/author/comments
// Yazarın kendi makalelerine gelen tüm yorumları getirir
export async function GET(request: Request) {
  try {
    const token = extractBearerToken(request.headers.get('Authorization'));
    if (!token) {
      return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
    }

    const decoded = await verifyFirebaseToken(token);
    const userId = decoded.uid;

    // 1. Fetch article IDs authored by user
    const { data: userArticles, error: artErr } = await supabaseAdmin
      .from('articles')
      .select('id, title, slug')
      .eq('author_id', userId);

    if (artErr || !userArticles || userArticles.length === 0) {
      return NextResponse.json([]);
    }

    const articleIds = userArticles.map((a) => a.id);
    const articleMap = new Map(userArticles.map((a) => [a.id, a]));

    // 2. Fetch comments for those articles
    const { data: comments, error: commErr } = await supabaseAdmin
      .from('article_comments')
      .select(`
        *,
        author:users(id, username, display_name, avatar_url)
      `)
      .in('article_id', articleIds)
      .order('created_at', { ascending: false });

    if (commErr) {
      console.warn('[Author Comments GET Warning]:', commErr.message);
      return NextResponse.json([]);
    }

    const formattedComments = (comments || []).map((c: any) => ({
      ...c,
      article: articleMap.get(c.article_id) || null,
    }));

    return NextResponse.json(formattedComments);
  } catch (error) {
    console.error('[Author Comments GET Error]:', error);
    return NextResponse.json({ error: 'Sunucu hatası' }, { status: 500 });
  }
}
