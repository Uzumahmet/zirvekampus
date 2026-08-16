import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { supabaseAdmin } from '@/lib/supabase/server';
import { extractBearerToken } from '@/lib/utils';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// GET /api/admin/stats
// Admin panel istatistikleri
export async function GET(request: NextRequest) {
  const token = extractBearerToken(request.headers.get('Authorization'));
  if (!token) {
    return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
  }

  try {
    const decoded = await verifyFirebaseToken(token);
    const userId = decoded.uid;

    const { data: userProfile } = await supabaseAdmin
      .from('users')
      .select('role')
      .eq('id', userId)
      .single();

    if (!userProfile || !['admin', 'editor'].includes(userProfile.role)) {
      return NextResponse.json({ error: 'Yetkisiz rol.' }, { status: 403 });
    }

    // İstatistik sorguları
    const [
      { count: totalUsers },
      { count: activeWriters },
      { count: pendingApplications },
      { count: totalArticles },
      { count: totalProjects },
      { count: totalPosts },
      { count: pendingReports },
      { count: totalReports }
    ] = await Promise.all([
      supabaseAdmin.from('users').select('*', { count: 'exact', head: true }),
      supabaseAdmin.from('users').select('*', { count: 'exact', head: true }).eq('role', 'author'),
      supabaseAdmin.from('author_applications').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
      supabaseAdmin.from('articles').select('*', { count: 'exact', head: true }),
      supabaseAdmin.from('projects').select('*', { count: 'exact', head: true }),
      supabaseAdmin.from('posts').select('*', { count: 'exact', head: true }),
      supabaseAdmin.from('reports').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
      supabaseAdmin.from('reports').select('*', { count: 'exact', head: true })
    ]);

    return NextResponse.json({
      success: true,
      stats: {
        totalUsers: totalUsers || 0,
        activeWriters: activeWriters || 0,
        pendingApplications: pendingApplications || 0,
        totalArticles: totalArticles || 0,
        totalProjects: totalProjects || 0,
        totalPosts: totalPosts || 0,
        pendingReports: pendingReports || 0,
        totalReports: totalReports || 0
      }
    });
  } catch (err) {
    console.error('[Admin Stats GET Error]', err);
    return NextResponse.json({ error: 'İstatistikler yüklenemedi.' }, { status: 500 });
  }
}
