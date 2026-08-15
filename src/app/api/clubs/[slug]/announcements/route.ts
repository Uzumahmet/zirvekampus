import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { extractBearerToken } from '@/lib/utils';
import { sanitizeHtml } from '@/lib/sanitize';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/clubs/[slug]/announcements
 * ───────────────────────────────────
 * Kulübün duyuru ve gönderilerini listeler.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  const slug = params.slug;

  try {
    const { data: club, error: clubErr } = await supabaseAdmin
      .from('clubs')
      .select('id')
      .eq('slug', slug)
      .single();

    if (clubErr || !club) {
      return NextResponse.json({ error: 'Kulüp bulunamadı' }, { status: 404 });
    }

    const { data: announcements, error: annErr } = await supabaseAdmin
      .from('club_announcements')
      .select('*, author:author_id(username, display_name, avatar_url)')
      .eq('club_id', club.id)
      .order('is_pinned', { ascending: false })
      .order('created_at', { ascending: false });

    if (annErr) throw annErr;

    return NextResponse.json({ announcements: announcements || [] });
  } catch (err: unknown) {
    console.error('[Club Announcements GET] Hata:', (err as Error)?.message || err);
    return NextResponse.json({ error: 'Duyurular yüklenemedi' }, { status: 500 });
  }
}

/**
 * POST /api/clubs/[slug]/announcements
 * ────────────────────────────────────
 * Yeni duyuru/gönderi yayınlar (Yalnızca Kulüp Başkanı veya Takım Lideri).
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  const token = extractBearerToken(request.headers.get('Authorization'));
  if (!token) {
    return NextResponse.json({ error: 'Yetkisiz: Oturum açmalısınız' }, { status: 401 });
  }

  try {
    const decoded = await verifyFirebaseToken(token);
    const slug = params.slug;

    // 1. Kulübü bul
    const { data: club, error: clubErr } = await supabaseAdmin
      .from('clubs')
      .select('id, name, president_id')
      .eq('slug', slug)
      .single();

    if (clubErr || !club) {
      return NextResponse.json({ error: 'Kulüp bulunamadı' }, { status: 404 });
    }

    // 2. Yetki denetimi: Başkan veya Lider mi?
    const isPresident = club.president_id === decoded.uid;
    let isLeader = isPresident;

    if (!isLeader) {
      const { data: member } = await supabaseAdmin
        .from('club_members')
        .select('role, status')
        .eq('club_id', club.id)
        .eq('user_id', decoded.uid)
        .maybeSingle();

      if (member && member.status === 'approved' && (member.role === 'leader' || member.role === 'president')) {
        isLeader = true;
      }
    }

    if (!isLeader) {
      return NextResponse.json({ error: 'Yetkisiz: Duyuru paylaşmak için kulüp yöneticisi olmalısınız' }, { status: 403 });
    }

    const body = await request.json();
    const { title, content, mediaUrls, isPinned } = body as {
      title: string;
      content: string;
      mediaUrls?: string[];
      isPinned?: boolean;
    };

    if (!title || title.trim().length < 3) {
      return NextResponse.json({ error: 'Duyuru başlığı en az 3 karakter olmalıdır' }, { status: 400 });
    }
    if (!content || content.trim().length < 5) {
      return NextResponse.json({ error: 'Duyuru içeriği en az 5 karakter olmalıdır' }, { status: 400 });
    }

    const sanitizedContent = sanitizeHtml(content.trim());
    const sanitizedTitle = sanitizeHtml(title.trim());

    const { data: newAnnouncement, error: insertErr } = await supabaseAdmin
      .from('club_announcements')
      .insert({
        club_id: club.id,
        author_id: decoded.uid,
        title: sanitizedTitle,
        content: sanitizedContent,
        media_urls: mediaUrls || [],
        is_pinned: !!isPinned,
      })
      .select('*, author:author_id(username, display_name, avatar_url)')
      .single();

    if (insertErr) throw insertErr;

    // Opsiyonel: Kampüs genel akışına da resmi duyuru gönderisi olarak ekle
    try {
      const postText = `📢 **${club.name} - RESMİ DUYURU**\n\n📌 **${sanitizedTitle}**\n\n${sanitizedContent.slice(0, 300)}${sanitizedContent.length > 300 ? '...' : ''}\n\n👉 Detaylar için kulüp sayfamızı ziyaret edin: /kulup/${slug}`;
      await supabaseAdmin.from('posts').insert({
        author_id: decoded.uid,
        description: postText,
        fakulte: 'kulup_duyuru',
        image_urls: mediaUrls || [],
        tags: ['kulup_duyuru', slug],
      });
    } catch (e) {
      console.warn('[Club Announcement POST] Akışa ekleme uyarısı:', e);
    }

    return NextResponse.json({ announcement: newAnnouncement }, { status: 201 });
  } catch (err: unknown) {
    console.error('[Club Announcement POST] Hata:', (err as Error)?.message || err);
    return NextResponse.json({ error: 'Duyuru eklenemedi' }, { status: 500 });
  }
}

/**
 * PUT /api/clubs/[slug]/announcements
 * ───────────────────────────────────
 * Duyuruyu günceller veya sabitler/sabitlemeyi kaldırır.
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  const token = extractBearerToken(request.headers.get('Authorization'));
  if (!token) {
    return NextResponse.json({ error: 'Yetkisiz: Oturum açmalısınız' }, { status: 401 });
  }

  try {
    const decoded = await verifyFirebaseToken(token);
    const slug = params.slug;

    const { data: club, error: clubErr } = await supabaseAdmin
      .from('clubs')
      .select('id, president_id')
      .eq('slug', slug)
      .single();

    if (clubErr || !club) {
      return NextResponse.json({ error: 'Kulüp bulunamadı' }, { status: 404 });
    }

    const body = await request.json();
    const { announcementId, title, content, isPinned, mediaUrls } = body as {
      announcementId: string;
      title?: string;
      content?: string;
      isPinned?: boolean;
      mediaUrls?: string[];
    };

    if (!announcementId) {
      return NextResponse.json({ error: 'Duyuru ID gereklidir' }, { status: 400 });
    }

    // Yetki kontrolü
    const isPresident = club.president_id === decoded.uid;
    const { data: ann } = await supabaseAdmin
      .from('club_announcements')
      .select('author_id')
      .eq('id', announcementId)
      .eq('club_id', club.id)
      .single();

    if (!ann) {
      return NextResponse.json({ error: 'Duyuru bulunamadı' }, { status: 404 });
    }

    if (!isPresident && ann.author_id !== decoded.uid) {
      return NextResponse.json({ error: 'Bu duyuruyu düzenleme yetkiniz yok' }, { status: 403 });
    }

    const updatePayload: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };

    if (title !== undefined) updatePayload.title = sanitizeHtml(title.trim());
    if (content !== undefined) updatePayload.content = sanitizeHtml(content.trim());
    if (isPinned !== undefined) updatePayload.is_pinned = isPinned;
    if (mediaUrls !== undefined) updatePayload.media_urls = mediaUrls;

    const { data: updatedAnn, error: updateErr } = await supabaseAdmin
      .from('club_announcements')
      .update(updatePayload)
      .eq('id', announcementId)
      .select('*, author:author_id(username, display_name, avatar_url)')
      .single();

    if (updateErr) throw updateErr;

    return NextResponse.json({ announcement: updatedAnn });
  } catch (err: unknown) {
    console.error('[Club Announcement PUT] Hata:', (err as Error)?.message || err);
    return NextResponse.json({ error: 'Duyuru güncellenemedi' }, { status: 500 });
  }
}

/**
 * DELETE /api/clubs/[slug]/announcements
 * ──────────────────────────────────────
 * Duyuruyu siler.
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  const token = extractBearerToken(request.headers.get('Authorization'));
  if (!token) {
    return NextResponse.json({ error: 'Yetkisiz: Oturum açmalısınız' }, { status: 401 });
  }

  try {
    const decoded = await verifyFirebaseToken(token);
    const slug = params.slug;

    const { data: club, error: clubErr } = await supabaseAdmin
      .from('clubs')
      .select('id, president_id')
      .eq('slug', slug)
      .single();

    if (clubErr || !club) {
      return NextResponse.json({ error: 'Kulüp bulunamadı' }, { status: 404 });
    }

    const searchParams = request.nextUrl.searchParams;
    const announcementId = searchParams.get('announcementId');

    if (!announcementId) {
      return NextResponse.json({ error: 'Silinecek duyuru ID gereklidir' }, { status: 400 });
    }

    const isPresident = club.president_id === decoded.uid;
    const { data: ann } = await supabaseAdmin
      .from('club_announcements')
      .select('author_id')
      .eq('id', announcementId)
      .eq('club_id', club.id)
      .single();

    if (!ann) {
      return NextResponse.json({ error: 'Duyuru bulunamadı' }, { status: 404 });
    }

    if (!isPresident && ann.author_id !== decoded.uid) {
      return NextResponse.json({ error: 'Yetkisiz: Duyuruyu sadece oluşturan kişi veya başkan silebilir' }, { status: 403 });
    }

    const { error: deleteErr } = await supabaseAdmin
      .from('club_announcements')
      .delete()
      .eq('id', announcementId)
      .eq('club_id', club.id);

    if (deleteErr) throw deleteErr;

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    console.error('[Club Announcement DELETE] Hata:', (err as Error)?.message || err);
    return NextResponse.json({ error: 'Duyuru silinemedi' }, { status: 500 });
  }
}
