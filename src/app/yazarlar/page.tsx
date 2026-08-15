import type { Metadata } from 'next';
import { supabaseAdmin } from '@/lib/supabase/server';
import type { YazarProfile } from '@/types';
import YazarlarListesi from './yazarlar-listesi';
import { Users, PenSquare } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Yazarlar | ideora',
  description:
    'ideora topluluğunun seçkin yazarlarını keşfedin. Makale, takipçi ve beğeni sayılarına göre sıralanmış yazarlar.',
};

// 5 dakikada bir ISR — yeni yazar eklenince yenilenir
export const revalidate = 300;

async function getYazarlar(): Promise<YazarProfile[]> {
  // Tüm kullanıcıları getir
  const { data: kullanicilar } = await supabaseAdmin
    .from('users')
    .select('*')
    .order('created_at', { ascending: false });

  if (!kullanicilar || kullanicilar.length === 0) return [];

  // Her kullanıcı için istatistik ve son makale verilerini getir
  const yazarProfilPromises = kullanicilar.map(async (k) => {
    const [
      makaleResult,
      gonderiResult,
      forumResult,
      takipciResult,
      begeniResult,
    ] = await Promise.all([
      supabaseAdmin
        .from('articles')
        .select('views_count, title, slug, created_at')
        .eq('author_id', k.id)
        .eq('status', 'published')
        .order('created_at', { ascending: false }),

      supabaseAdmin
        .from('posts')
        .select('id', { count: 'exact' })
        .eq('author_id', k.id),

      supabaseAdmin
        .from('forum_entries')
        .select('id', { count: 'exact' })
        .eq('author_id', k.id),

      supabaseAdmin
        .from('user_follows')
        .select('follower_id', { count: 'exact' })
        .eq('author_id', k.id),

      supabaseAdmin
        .from('user_likes')
        .select('user_id', { count: 'exact' })
        .eq('author_id', k.id),
    ]);

    const makaleler = makaleResult.data ?? [];
    const toplam_okuma = makaleler.reduce((sum, m) => sum + (m.views_count ?? 0), 0);
    const son_makale = makaleler[0]
      ? { title: makaleler[0].title, slug: makaleler[0].slug, created_at: makaleler[0].created_at }
      : null;

    return {
      ...k,
      makale_sayisi: makaleler.length,
      gonderi_sayisi: gonderiResult.count ?? 0,
      forum_sayisi: forumResult.count ?? 0,
      takipci_sayisi: takipciResult.count ?? 0,
      begeni_sayisi: begeniResult.count ?? 0,
      toplam_okuma,
      son_makale,
    } as YazarProfile;
  });

  const yazarlar = await Promise.all(yazarProfilPromises);

  // Varsayılan sıralama: Toplam etkileşim (gönderi + makale + takipçi) veya okuma
  return yazarlar.sort((a, b) => ((b.gonderi_sayisi ?? 0) + (b.makale_sayisi ?? 0) + (b.toplam_okuma ?? 0)) - ((a.gonderi_sayisi ?? 0) + (a.makale_sayisi ?? 0) + (a.toplam_okuma ?? 0)));
}

export default async function YazarlarPage() {
  const yazarlar = await getYazarlar();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Başlık */}
      <div className="mb-10 text-center sm:text-left">
        <div className="flex flex-col sm:flex-row items-center gap-3 mb-3 justify-center sm:justify-start">
          <div className="p-2.5 rounded-xl bg-brand-primary/10 border border-brand-primary/20">
            <Users className="w-5 h-5 text-brand-primary" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Kullanıcılar & Yazarlar</h1>
        </div>
        <p className="text-muted-foreground max-w-xl mx-auto sm:mx-0 text-sm">
          ideora topluluğunun üyelerini ve seçkin yazarlarını keşfedin. Rollerine, gönderi sayılarına ve etkileşimlerine göre listeleyin.
        </p>

        {yazarlar.length > 0 && (
          <div className="flex items-center justify-center sm:justify-start gap-2 mt-4">
            <PenSquare className="w-4 h-4 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">
              Sistemde <span className="font-semibold text-foreground">{yazarlar.length}</span> kullanıcı kayıtlı
            </span>
          </div>
        )}
      </div>

      {/* Yazar ve Kullanıcı Listesi (client component — filtre ve sekmeler için) */}
      <YazarlarListesi yazarlar={yazarlar} />
    </div>
  );
}
