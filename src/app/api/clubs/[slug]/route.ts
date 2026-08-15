import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { extractBearerToken } from '@/lib/utils';
import { sanitizeHtml } from '@/lib/sanitize';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/clubs/[slug]
 * ────────────────────
 * Belirli bir kulübün detaylarını, üye/etkinlik/proje/duyuru sayılarını ve aktif kullanıcı rolünü getirir.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  const token = extractBearerToken(request.headers.get('Authorization'));
  const slug = params.slug;

  try {
    // 1. Kulübü çek
    const { data: club, error } = await supabaseAdmin
      .from('clubs')
      .select('*, president:president_id(username, display_name, avatar_url)')
      .eq('slug', slug)
      .single();

    if (error || !club) {
      return NextResponse.json({ error: 'Kulüp bulunamadı' }, { status: 404 });
    }

    // 2. Sayımları paralel çek
    const [
      { count: memberCount },
      { count: eventsCount },
      { count: projectsCount },
      { count: announcementsCount }
    ] = await Promise.all([
      supabaseAdmin.from('club_members').select('*', { count: 'exact', head: true }).eq('club_id', club.id).eq('status', 'approved'),
      supabaseAdmin.from('club_events').select('*', { count: 'exact', head: true }).eq('club_id', club.id),
      supabaseAdmin.from('club_projects').select('*', { count: 'exact', head: true }).eq('club_id', club.id),
      supabaseAdmin.from('club_announcements').select('*', { count: 'exact', head: true }).eq('club_id', club.id),
    ]);

    // 3. İstek yapan kullanıcının üyelik/rol durumu
    let userRole: string | null = null;
    let userStatus: string | null = null;

    if (token) {
      try {
        const decoded = await verifyFirebaseToken(token);
        const { data: member } = await supabaseAdmin
          .from('club_members')
          .select('role, status')
          .eq('club_id', club.id)
          .eq('user_id', decoded.uid)
          .maybeSingle();

        if (member) {
          userRole = member.role;
          userStatus = member.status;
        } else if (club.president_id === decoded.uid) {
          userRole = 'president';
          userStatus = 'approved';
        }
      } catch (tokenErr) {
        console.warn('[Clubs GET Slug] Token doğrulama uyarısı (misafir modu):', tokenErr);
      }
    }

    return NextResponse.json({
      club: {
        ...club,
        member_count: memberCount || 0,
        events_count: eventsCount || 0,
        projects_count: projectsCount || 0,
        announcements_count: announcementsCount || 0,
        user_role: userRole,
        user_status: userStatus,
      },
    });
  } catch (err: unknown) {
    console.error('[Club GET Slug] Hata:', (err as Error)?.message || err);
    return NextResponse.json({ error: 'Kulüp detayları yüklenemedi' }, { status: 500 });
  }
}

/**
 * PUT /api/clubs/[slug]
 * ────────────────────
 * Kulüp bilgilerini günceller (Yalnızca Kulüp Başkanı veya Yönetici).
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

    // 1. Kulübü çek ve yetki kontrolü yap
    const { data: club, error: clubErr } = await supabaseAdmin
      .from('clubs')
      .select('id, president_id, description')
      .eq('slug', slug)
      .single();

    if (clubErr || !club) {
      return NextResponse.json({ error: 'Kulüp bulunamadı' }, { status: 404 });
    }

    const isPresident = club.president_id === decoded.uid;
    let isManager = isPresident;

    if (!isManager) {
      const { data: member } = await supabaseAdmin
        .from('club_members')
        .select('role, status')
        .eq('club_id', club.id)
        .eq('user_id', decoded.uid)
        .maybeSingle();

      if (member && member.status === 'approved' && (member.role === 'leader' || member.role === 'president')) {
        isManager = true;
      }
    }

    if (!isManager) {
      return NextResponse.json({ error: 'Bu işlemi yapmaya yetkiniz yok. Sadece Kulüp Başkanı veya Takım Lideri güncelleyebilir.' }, { status: 403 });
    }

    const body = await request.json();
    const {
      description, logoUrl, bannerUrl, vision,
      university, category, websiteUrl, instagramUrl, linkedinUrl
    } = body as {
      description?: string;
      logoUrl?: string;
      bannerUrl?: string;
      vision?: string;
      university?: string;
      category?: string;
      websiteUrl?: string;
      instagramUrl?: string;
      linkedinUrl?: string;
    };

    const updatePayload: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };

    if (typeof description === 'string' || typeof vision === 'string') {
      let finalDesc = typeof description === 'string' ? (description.trim() ? sanitizeHtml(description.trim()) : '') : (club.description || '');
      if (typeof vision === 'string' && vision.trim()) {
        const sanitizedVision = sanitizeHtml(vision.trim());
        finalDesc = finalDesc ? `${finalDesc}\n\n**Vizyon:** ${sanitizedVision}` : sanitizedVision;
      }
      updatePayload.description = finalDesc || null;
    }
    if (typeof logoUrl === 'string') updatePayload.logo_url = logoUrl.trim() || null;
    if (typeof bannerUrl === 'string') updatePayload.banner_url = bannerUrl.trim() || null;
    if (typeof university === 'string') updatePayload.university = university.trim() || null;
    if (typeof category === 'string') updatePayload.category = category.trim() || null;
    if (typeof websiteUrl === 'string') updatePayload.website_url = websiteUrl.trim() || null;
    if (typeof instagramUrl === 'string') updatePayload.instagram_url = instagramUrl.trim() || null;
    if (typeof linkedinUrl === 'string') updatePayload.linkedin_url = linkedinUrl.trim() || null;

    const { data: updatedClub, error: updateErr } = await supabaseAdmin
      .from('clubs')
      .update(updatePayload)
      .eq('id', club.id)
      .select('*, president:president_id(username, display_name, avatar_url)')
      .single();

    if (updateErr) throw updateErr;

    return NextResponse.json({ club: updatedClub });
  } catch (err: unknown) {
    console.error('[Club PUT Slug] Hata:', (err as Error)?.message || err);
    return NextResponse.json({ error: 'Kulüp güncellenemedi' }, { status: 500 });
  }
}
