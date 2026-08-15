import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/users/kesfet
 * ──────────────────────────────────────
 * Keşfet sayfası için tüm kullanıcıları döndürür.
 * İstatistikleri de içerir: takipçi, makale, gönderi sayısı.
 */
export async function GET() {
  try {
    // Tüm kullanıcıları çek
    const { data: kullanicilar, error } = await supabaseAdmin
      .from('users')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(200);

    if (error) {
      console.error('[Keşfet API] Kullanıcılar çekilirken hata:', error);
      return NextResponse.json({ error: 'Kullanıcılar alınamadı' }, { status: 500 });
    }

    if (!kullanicilar || kullanicilar.length === 0) {
      return NextResponse.json([]);
    }

    // Her kullanıcı için istatistikleri çek
    const userIds = kullanicilar.map((k: { id: string }) => k.id);

    const [makaleResult, takipciResult, begeniResult] = await Promise.all([
      supabaseAdmin
        .from('articles')
        .select('author_id, views_count, title, slug, created_at')
        .in('author_id', userIds)
        .eq('status', 'published'),
      supabaseAdmin
        .from('user_follows')
        .select('author_id')
        .in('author_id', userIds),
      supabaseAdmin
        .from('user_likes')
        .select('author_id')
        .in('author_id', userIds),
    ]);

    const makaleData = makaleResult.data || [];
    const takipciData = takipciResult.data || [];
    const begeniData = begeniResult.data || [];

    const makaleMap: Record<string, { author_id: string; views_count: number | null; title: string; slug: string; created_at: string }[]> = {};
    makaleData.forEach((m) => {
      if (!makaleMap[m.author_id]) makaleMap[m.author_id] = [];
      makaleMap[m.author_id].push(m);
    });

    const takipciCount: Record<string, number> = {};
    takipciData.forEach((t: { author_id: string }) => {
      takipciCount[t.author_id] = (takipciCount[t.author_id] || 0) + 1;
    });

    const begeniCount: Record<string, number> = {};
    begeniData.forEach((b: { author_id: string }) => {
      begeniCount[b.author_id] = (begeniCount[b.author_id] || 0) + 1;
    });

    const yazarProfilleri = kullanicilar.map((k: { id: string } & Record<string, unknown>) => {
      const makaleler = makaleMap[k.id] || [];
      const toplam_okuma = makaleler.reduce((sum: number, m) => sum + (m.views_count ?? 0), 0);
      
      makaleler.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      
      const son_makale = makaleler[0]
        ? { title: makaleler[0].title, slug: makaleler[0].slug, created_at: makaleler[0].created_at }
        : null;

      return {
        ...k,
        makale_sayisi: makaleler.length,
        takipci_sayisi: takipciCount[k.id] || 0,
        begeni_sayisi: begeniCount[k.id] || 0,
        toplam_okuma,
        son_makale,
      };
    });

    // Takipçi sayısına göre sırala
    yazarProfilleri.sort((a, b) => b.takipci_sayisi - a.takipci_sayisi);

    return NextResponse.json(yazarProfilleri);
  } catch (err) {
    console.error('[Keşfet API] Sunucu hatası:', err);
    return NextResponse.json({ error: 'Sunucu hatası' }, { status: 500 });
  }
}
