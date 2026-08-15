import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/server';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q')?.trim().toLowerCase() || '';

  try {
    // 1. Tüm global etiketleri çek
    const { data: konular, error: konularErr } = await supabaseAdmin
      .from('topics')
      .select('id, name');

    if (konularErr) {
      console.error('[Tags Search API] Konular fetch error:', konularErr);
      return NextResponse.json({ error: 'Etiketler aranamadı' }, { status: 500 });
    }

    // 2. Tüm proje/post etiketlerini çek
    const { data: projeler, error: projelerErr } = await supabaseAdmin
      .from('projects')
      .select('tags')
      .not('tags', 'is', null);

    // 3. Tüm makale etiket eşleşmelerini çek
    const { data: makaleKonulari, error: makaleKonulariErr } = await supabaseAdmin
      .from('article_topics')
      .select('topic_id');

    // Sayımları toplayacağımız nesne
    const tagCounts: Record<string, number> = {};

    // Mevcut tüm konuları 0 ile başlat
    konular?.forEach((k) => {
      const normalized = k.name.toLowerCase().trim();
      tagCounts[normalized] = 0;
    });

    // Projelerdeki / gönderilerdeki etiketlerin sıklıklarını say
    projeler?.forEach((row: { tags: string[] | null }) => {
      row.tags?.forEach((tag: string) => {
        if (!tag) return;
        const normalized = tag.toLowerCase().trim();
        tagCounts[normalized] = (tagCounts[normalized] || 0) + 1;
      });
    });

    // Makalelerdeki etiketlerin sıklıklarını say
    if (makaleKonulari) {
      const idToName: Record<number, string> = {};
      konular?.forEach((k) => {
        idToName[k.id] = k.name.toLowerCase().trim();
      });

      makaleKonulari.forEach((mk: { topic_id: number }) => {
        const tagName = idToName[mk.topic_id];
        if (tagName) {
          tagCounts[tagName] = (tagCounts[tagName] || 0) + 1;
        }
      });
    }

    // Sorgu kelimesine göre filtrele ve en çok kullanılan 10 tanesini döndür
    const results = Object.entries(tagCounts)
      .map(([name, count]) => ({ name, count }))
      .filter(({ name }) => !query || name.includes(query))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    return NextResponse.json(results);
  } catch (err) {
    console.error('[Tags Search API] Unexpected error:', err);
    return NextResponse.json({ error: 'Sunucu hatası' }, { status: 500 });
  }
}
