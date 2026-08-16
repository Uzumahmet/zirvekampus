import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { supabaseAdmin } from '@/lib/supabase/server';
import { extractBearerToken } from '@/lib/utils';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// GET /api/admin/reports
// Şikayetleri listele
export async function GET(request: NextRequest) {
  const token = extractBearerToken(request.headers.get('Authorization'));
  if (!token) {
    return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
  }

  try {
    const decoded = await verifyFirebaseToken(token);
    const userId = decoded.uid;

    // Admin/Editor kontrolü
    const { data: userProfile } = await supabaseAdmin
      .from('users')
      .select('role')
      .eq('id', userId)
      .single();

    if (!userProfile || !['admin', 'editor'].includes(userProfile.role)) {
      return NextResponse.json({ error: 'Yetkisiz rol.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') || 'pending';
    const contentTypeParam = searchParams.get('contentType') || searchParams.get('type') || searchParams.get('content_type');

    let query = supabaseAdmin
      .from('reports')
      .select(`
        *,
        reporter:users!reports_reporter_id_fkey(username, display_name, avatar_url)
      `)
      .eq('status', status);

    if (contentTypeParam && contentTypeParam !== 'all') {
      query = query.eq('content_type', contentTypeParam);
    }

    const { data: reports, error } = await query.order('created_at', { ascending: false });

    if (error) throw error;

    // Şikayet edilen içerikleri eşleştirerek doldur
    const enrichedReports = await Promise.all(
      (reports || []).map(async (report) => {
        let contentData: { title?: string; text?: string; url?: string } | null = null;
        let authorData: unknown = null;

        try {
          if (report.content_type === 'article') {
            const { data } = await supabaseAdmin
              .from('articles')
              .select('title, content, slug, author_id, users(username, display_name)')
              .eq('id', report.content_id)
              .maybeSingle();
            if (data) {
              contentData = { title: data.title, text: data.content, url: `/makale/${data.slug}` };
              authorData = data.users;
            }
          } else if (report.content_type === 'project') {
            const { data } = await supabaseAdmin
              .from('projects')
              .select('title, description, author_id, users(username, display_name)')
              .eq('id', report.content_id)
              .maybeSingle();
            if (data) {
              contentData = { title: data.title, text: data.description, url: `/projeler/${report.content_id}` };
              authorData = data.users;
            }
          } else if (report.content_type === 'gonderi') {
            const { data } = await supabaseAdmin
              .from('posts')
              .select('description, author_id, users(username, display_name)')
              .eq('id', report.content_id)
              .maybeSingle();
            if (data) {
              contentData = { title: 'Gönderi', text: data.description, url: `/gonderi/${report.content_id}` };
              authorData = data.users;
            }
          } else if (report.content_type === 'forum_entry') {
            const { data } = await supabaseAdmin
              .from('forum_entries')
              .select('content, author_id, topic_id, users(username, display_name), forum_threads(title, slug)')
              .eq('id', report.content_id)
              .maybeSingle();
            if (data) {
              const entry = data as unknown as { content?: string; users?: unknown; forum_threads?: { title?: string; slug?: string } };
              const threadSlug = entry.forum_threads?.slug || report.content_id;
              contentData = { title: `Forum: ${entry.forum_threads?.title || ''}`, text: entry.content, url: `/forum/${threadSlug}` };
              authorData = entry.users;
            }
          } else if (report.content_type === 'comment') {
            // Yorum 5 farklı tabloda olabilir: post_comments, project_comments, project_update_comments, video_comments, article_comments
            let found = false;

            // 1. Gönderi Yorumları
            const { data: gYorum } = await supabaseAdmin
              .from('post_comments')
              .select('content, author_id, post_id, users(username, display_name)')
              .eq('id', report.content_id)
              .maybeSingle();
            
            if (gYorum) {
              contentData = {
                title: 'Gönderi Yorumu',
                text: gYorum.content,
                url: `/gonderi/${gYorum.post_id}#comment-${report.content_id}`
              };
              authorData = gYorum.users;
              found = true;
            }

            // 2. Proje Yorumları
            if (!found) {
              const { data: pYorum } = await supabaseAdmin
                .from('project_comments')
                .select('content, author_id, project_id, users(username, display_name)')
                .eq('id', report.content_id)
                .maybeSingle();
              if (pYorum) {
                contentData = {
                  title: 'Proje Yorumu',
                  text: pYorum.content,
                  url: `/projeler/${pYorum.project_id}#comment-${report.content_id}`
                };
                authorData = pYorum.users;
                found = true;
              }
            }

            // 3. Güncelleme Yorumları
            if (!found) {
              const { data: uYorum } = await supabaseAdmin
                .from('project_update_comments')
                .select('content, author_id, update_id, users(username, display_name)')
                .eq('id', report.content_id)
                .maybeSingle();
              if (uYorum) {
                const { data: updateData } = await supabaseAdmin
                  .from('project_updates')
                  .select('project_id')
                  .eq('id', uYorum.update_id)
                  .maybeSingle();
                contentData = {
                  title: 'Güncelleme Yorumu',
                  text: uYorum.content,
                  url: updateData?.project_id ? `/projeler/${updateData.project_id}#comment-${report.content_id}` : undefined
                };
                authorData = uYorum.users;
                found = true;
              }
            }

            // 4. Video Yorumları
            if (!found) {
              const { data: vYorum } = await supabaseAdmin
                .from('video_comments')
                .select('content, user_id, author:kullanicilar(username, display_name)')
                .eq('id', report.content_id)
                .maybeSingle();
              if (vYorum) {
                contentData = { title: 'Video Yorumu', text: vYorum.content, url: '/kesfet' };
                authorData = Array.isArray(vYorum.author) ? vYorum.author[0] : vYorum.author;
                found = true;
              }
            }

            // 5. Makale Yorumları
            if (!found) {
              const { data: aYorum } = await supabaseAdmin
                .from('article_comments')
                .select('content, author_id, article_id, author:users(username, display_name)')
                .eq('id', report.content_id)
                .maybeSingle();
              if (aYorum) {
                const { data: artData } = await supabaseAdmin
                  .from('articles')
                  .select('slug')
                  .eq('id', aYorum.article_id)
                  .maybeSingle();
                contentData = {
                  title: 'Makale Yorumu',
                  text: aYorum.content,
                  url: artData?.slug ? `/makale/${artData.slug}#comment-${report.content_id}` : undefined
                };
                authorData = Array.isArray(aYorum.author) ? aYorum.author[0] : aYorum.author;
              }
            }
          }
        } catch (e) {
          console.warn('[Enrich report detail error]', e);
        }

        return {
          ...report,
          contentDetails: contentData,
          reportedAuthor: authorData
        };
      })
    );

    return NextResponse.json({ success: true, reports: enrichedReports });
  } catch (err) {
    console.error('[Admin Reports GET Error]', err);
    return NextResponse.json({ error: 'Şikayetler yüklenemedi' }, { status: 500 });
  }
}

// POST /api/admin/reports
// Şikayeti çöz (reddet veya sil)
export async function POST(request: NextRequest) {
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

    const body = await request.json();
    const { reportId, action } = body as { reportId: string; action: 'dismiss' | 'resolve' };

    if (!reportId || !['dismiss', 'resolve'].includes(action)) {
      return NextResponse.json({ error: 'Geçersiz parametreler.' }, { status: 400 });
    }

    // Şikayeti bul
    const { data: report } = await supabaseAdmin
      .from('reports')
      .select('*')
      .eq('id', reportId)
      .single();

    if (!report) {
      return NextResponse.json({ error: 'Şikayet bulunamadı.' }, { status: 404 });
    }

    if (action === 'dismiss') {
      // Şikayeti reddet
      await supabaseAdmin
        .from('reports')
        .update({ status: 'dismissed', updated_at: new Date().toISOString() })
        .eq('id', reportId);
      
      return NextResponse.json({ success: true, message: 'Şikayet reddedildi.' });
    } else {
      // İçeriği sil ve şikayeti çözüldü olarak işaretle
      const cType = report.content_type;
      const cId = report.content_id;

      if (cType === 'article') {
        await supabaseAdmin.from('articles').delete().eq('id', cId);
      } else if (cType === 'project') {
        await supabaseAdmin.from('projects').delete().eq('id', cId);
      } else if (cType === 'gonderi') {
        await supabaseAdmin.from('posts').delete().eq('id', cId);
      } else if (cType === 'forum_entry') {
        await supabaseAdmin.from('forum_entries').delete().eq('id', cId);
      } else if (cType === 'comment') {
        // Tüm yorum tablolarından silmeyi dene (garanti olsun)
        await supabaseAdmin.from('post_comments').delete().eq('id', cId);
        await supabaseAdmin.from('project_comments').delete().eq('id', cId);
        await supabaseAdmin.from('project_update_comments').delete().eq('id', cId);
        await supabaseAdmin.from('video_comments').delete().eq('id', cId);
        await supabaseAdmin.from('article_comments').delete().eq('id', cId);
      }

      await supabaseAdmin
        .from('reports')
        .update({ status: 'resolved', updated_at: new Date().toISOString() })
        .eq('id', reportId);

      // Aynı content_id'ye sahip diğer tüm bekleyen şikayetleri de çözüldü yap
      await supabaseAdmin
        .from('reports')
        .update({ status: 'resolved', updated_at: new Date().toISOString() })
        .eq('content_id', cId)
        .eq('status', 'pending');

      return NextResponse.json({ success: true, message: 'İçerik silindi ve şikayet çözüldü.' });
    }
  } catch (err) {
    console.error('[Resolve Report Error]', err);
    return NextResponse.json({ error: 'İşlem gerçekleştirilemedi.' }, { status: 500 });
  }
}
