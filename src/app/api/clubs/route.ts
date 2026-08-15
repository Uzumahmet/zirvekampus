import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { extractBearerToken, createSlug } from '@/lib/utils';
import { sanitizeHtml } from '@/lib/sanitize';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/clubs
 * ──────────────
 * Tüm kulüpleri listeler (arama, üniversite ve kategori filtresi destekli).
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const query = searchParams.get('q') || '';
  const universityFilter = searchParams.get('university') || '';
  const categoryFilter = searchParams.get('category') || '';

  try {
    let clubs: any[] | null = null;
    let error: any = null;

    try {
      let dbQuery = supabaseAdmin
        .from('clubs')
        .select('id, name, slug, description, logo_url, banner_url, university, category, created_at, president:president_id(username, display_name, avatar_url)');

      if (query) {
        dbQuery = dbQuery.or(`name.ilike.%${query}%,description.ilike.%${query}%`);
      }
      if (universityFilter && universityFilter !== 'all') {
        dbQuery = dbQuery.eq('university', universityFilter);
      }
      if (categoryFilter && categoryFilter !== 'all') {
        dbQuery = dbQuery.eq('category', categoryFilter);
      }

      const res = await dbQuery.order('name', { ascending: true });
      clubs = res.data;
      error = res.error;
    } catch (e) {
      error = e;
    }

    if (error || !clubs) {
      console.warn('[Clubs GET] İlişkisel sorgu uyarısı, yalın sorgu deneniyor:', error?.message);
      let fallbackQuery = supabaseAdmin.from('clubs').select('*');
      if (query) fallbackQuery = fallbackQuery.ilike('name', `%${query}%`);
      if (universityFilter && universityFilter !== 'all') fallbackQuery = fallbackQuery.eq('university', universityFilter);
      if (categoryFilter && categoryFilter !== 'all') fallbackQuery = fallbackQuery.eq('category', categoryFilter);
      
      const { data: fallbackClubs } = await fallbackQuery.order('name', { ascending: true });
      clubs = fallbackClubs || [];
    }

    // Tüm kulüpler için onaylı üyelikleri tek seferde çekip sayalım (N+1 önleme)
    const { data: memberRows, error: countErr } = await supabaseAdmin
      .from('club_members')
      .select('club_id')
      .eq('status', 'approved');

    const clubMemberCounts: Record<string, number> = {};
    if (!countErr && memberRows) {
      memberRows.forEach((row) => {
        clubMemberCounts[row.club_id] = (clubMemberCounts[row.club_id] || 0) + 1;
      });
    }

    const clubsWithMemberCount = (clubs || []).map((club) => {
      return {
        ...club,
        member_count: clubMemberCounts[club.id] || 0,
      };
    });

    // Üniversiteler ve kategorileri çekelim
    const { data: allClubsMeta } = await supabaseAdmin
      .from('clubs')
      .select('university, category');

    const universities = Array.from(new Set((allClubsMeta || []).map(c => c.university).filter(Boolean)));
    const categories = Array.from(new Set((allClubsMeta || []).map(c => c.category).filter(Boolean)));

    return NextResponse.json({
      clubs: clubsWithMemberCount,
      universities,
      categories
    });
  } catch (err: unknown) {
    console.error('[Clubs GET] Hata:', (err as Error)?.message || err);
    return NextResponse.json({ clubs: [], universities: [], categories: [] });
  }
}

/**
 * POST /api/clubs
 * ───────────────
 * Yeni bir kulüp oluşturur (Yalnızca giriş yapmış kullanıcılar).
 */
export async function POST(request: NextRequest) {
  const token = extractBearerToken(request.headers.get('Authorization'));
  if (!token) {
    return NextResponse.json({ error: 'Yetkisiz: Oturum açmalısınız' }, { status: 401 });
  }

  try {
    const decoded = await verifyFirebaseToken(token);
    const body = await request.json();
    const { name, description, logoUrl, bannerUrl, vision, university, category } = body as {
      name: string;
      description?: string;
      logoUrl?: string;
      bannerUrl?: string;
      vision?: string;
      university?: string;
      category?: string;
    };

    if (!name || name.trim().length < 3) {
      return NextResponse.json({ error: 'Kulüp adı en az 3 karakter olmalıdır' }, { status: 400 });
    }

    const slug = createSlug(name);
    if (!slug) {
      return NextResponse.json({ error: 'Geçersiz kulüp adı' }, { status: 400 });
    }

    let finalDescription = description?.trim() ? sanitizeHtml(description.trim()) : null;
    if (vision?.trim()) {
      const sanitizedVision = sanitizeHtml(vision.trim());
      if (finalDescription) {
        finalDescription = `${finalDescription}\n\n**Vizyon:** ${sanitizedVision}`;
      } else {
        finalDescription = sanitizedVision;
      }
    }

    // 1. Kulübü oluştur
    const { data: newClub, error: insertError } = await supabaseAdmin
      .from('clubs')
      .insert({
        name: name.trim(),
        slug,
        description: finalDescription,
        logo_url: logoUrl?.trim() || null,
        banner_url: bannerUrl?.trim() || null,
        university: university?.trim() || 'İstanbul Teknik Üniversitesi',
        category: category?.trim() || 'Yazılım & Teknoloji',
        president_id: decoded.uid,
      })
      .select('*')
      .single();

    if (insertError) {
      if (insertError.code === '23505') {
        return NextResponse.json({ error: 'Bu isimde veya slugda bir kulüp zaten mevcut' }, { status: 400 });
      }
      throw insertError;
    }

    // 2. Kurucuyu "president" rolünde üye olarak ekle
    const { error: memberError } = await supabaseAdmin
      .from('club_members')
      .insert({
        club_id: newClub.id,
        user_id: decoded.uid,
        role: 'president',
        status: 'approved',
      });

    if (memberError) {
      console.error('[Clubs POST] Üye ekleme uyarısı:', memberError);
    }

    return NextResponse.json({ club: newClub });
  } catch (err: unknown) {
    console.error('[Clubs POST] Hata:', (err as Error)?.message || err);
    return NextResponse.json({ error: 'Kulüp oluşturulamadı' }, { status: 500 });
  }
}
