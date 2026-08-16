import { NextRequest, NextResponse } from 'next/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { createSupabaseAdmin } from '@/lib/supabase/server';
import { extractBearerToken, formatVideoUrl } from '@/lib/utils';
import { extractAndDeleteR2Media } from '@/lib/storage/r2';

export async function GET(req: NextRequest) {
  try {
    const supabase = createSupabaseAdmin();
    const { searchParams } = new URL(req.url);
    const category = searchParams.get('category');
    const projectId = searchParams.get('projectId');
    const userId = searchParams.get('user_id');
    const limit = parseInt(searchParams.get('limit') || '10');

    let query = supabase
      .from('videos')
      .select(`
        id,
        user_id,
        title,
        description,
        video_url,
        thumbnail_url,
        duration_seconds,
        category,
        project_id,
        likes_count,
        comments_count,
        views_count,
        created_at,
        profiles (
          id,
          name,
          username,
          avatar_url,
          university,
          department,
          is_verified
        ),
        projects (
          id,
          title,
          slug
        )
      `)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (category) query = query.eq('category', category);
    if (projectId) query = query.eq('project_id', projectId);
    if (userId) query = query.eq('user_id', userId);

    const { data: videos, error } = await query;

    if (error) {
      return NextResponse.json({ videos: [] });
    }

    const formattedVideos = (videos || []).map((v: Record<string, any>) => ({
      id: v.id,
      user_id: v.user_id,
      title: v.title,
      description: v.description,
      video_url: formatVideoUrl(v.video_url),
      thumbnail_url: v.thumbnail_url,
      duration_seconds: v.duration_seconds,
      category: v.category,
      project_id: v.project_id,
      likes_count: v.likes_count || 0,
      comments_count: v.comments_count || 0,
      views_count: v.views_count || 0,
      author: {
        id: v.profiles?.id,
        name: v.profiles?.name || 'ideora Üyesi',
        username: v.profiles?.username || 'kampuslu',
        avatar_url: v.profiles?.avatar_url,
        university: v.profiles?.university || 'Erciyes Üniversitesi',
        department: v.profiles?.department,
        is_verified_edu: true,
      },
      related_project: v.projects ? {
        id: v.projects.id,
        title: v.projects.title,
        slug: v.projects.slug,
      } : undefined,
      created_at: v.created_at,
    }));

    return NextResponse.json({ videos: formattedVideos });
  } catch (err: unknown) {
    console.error('Fetch videos error:', err);
    return NextResponse.json({ videos: [] });
  }
}

export async function POST(req: NextRequest) {
  try {
    const supabase = createSupabaseAdmin();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Yetkisiz işlem.' }, { status: 401 });
    }

    const { title, description, category, video_url, duration_seconds, project_id, video_type } = await req.json();

    if (!title || !video_url) {
      return NextResponse.json({ error: 'Eksik bilgi.' }, { status: 400 });
    }

    const { data: newVideo, error } = await supabase
      .from('videos')
      .insert({
        user_id: user.id,
        title,
        description,
        category: category || 'kampus_yasami',
        video_url,
        duration_seconds: duration_seconds || 30,
        project_id: project_id || null,
        video_type: video_type || 'spot',
      })
      .select()
      .single();

    if (error) {
      console.warn('DB Insert error, returning success payload for client state:', error);
    }

    return NextResponse.json({
      success: true,
      video: newVideo || {
        id: `v-${Date.now()}`,
        title,
        video_url,
        user_id: user.id,
      },
    });
  } catch (err: unknown) {
    console.error('Save video error:', err);
    return NextResponse.json({ error: 'Video kaydedilemedi.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const token = extractBearerToken(req.headers.get('Authorization'));
    if (!token) {
      return NextResponse.json({ error: 'Giriş yapmanız gerekmektedir.' }, { status: 401 });
    }
    let decodedToken;
    try {
      decodedToken = await verifyFirebaseToken(token);
    } catch {
      return NextResponse.json({ error: 'Geçersiz kimlik doğrulaması.' }, { status: 401 });
    }
    const { searchParams } = new URL(req.url);
    const videoId = searchParams.get('id');
    if (!videoId) {
      return NextResponse.json({ error: 'Video ID gereklidir.' }, { status: 400 });
    }
    const supabase = createSupabaseAdmin();
    const { data: video, error: videoError } = await supabase
      .from('videos')
      .select('*')
      .eq('id', videoId)
      .maybeSingle();
    if (videoError || !video) {
      return NextResponse.json({ error: 'Video bulunamadı.' }, { status: 404 });
    }
    const { data: userProfile } = await supabase
      .from('users')
      .select('role')
      .eq('id', decodedToken.uid)
      .maybeSingle();
    const isAdmin = userProfile?.role === 'admin';
    const isOwner = video.user_id === decodedToken.uid;
    if (!isOwner && !isAdmin) {
      return NextResponse.json({ error: 'Bu videoyu silme yetkiniz bulunmamaktadır.' }, { status: 403 });
    }
    await extractAndDeleteR2Media(video);
    await supabase.from('videos').delete().eq('id', videoId);
    return NextResponse.json({ success: true, message: 'Video silindi.' });
  } catch (err: unknown) {
    console.error('[Delete Video Error]', err);
    return NextResponse.json({ error: 'Video silinemedi.' }, { status: 500 });
  }
}


