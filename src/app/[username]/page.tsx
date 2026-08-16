import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { supabaseAdmin } from '@/lib/supabase/server';
import { safeJsonLd } from '@/lib/json-ld';
import ProfilAnaIcerik from './profil-ana-icerik';
import type { Kullanici, MakaleWithAuthor } from '@/types';

interface Props {
  params: { username: string };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { data: kullanici } = await supabaseAdmin
    .from('users')
    .select('display_name, username, bio, avatar_url')
    .eq('username', params.username)
    .single();

  if (!kullanici) {
    return { title: 'Kullanıcı Bulunamadı' };
  }

  const displayName = kullanici.display_name ?? kullanici.username;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://ideora.com.tr';

  return {
    title: `${displayName} (@${kullanici.username}) | ideora`,
    description:
      kullanici.bio ??
      `${displayName} profilini ideora'da inceleyin. Makaleleri, takipçileri ve daha fazlası.`,
    openGraph: {
      title: `${displayName} | ideora`,
      description: kullanici.bio ?? `${displayName} kullanıcısının ideora profili.`,
      images: kullanici.avatar_url ? [{ url: kullanici.avatar_url }] : [],
      url: `${appUrl}/${kullanici.username}`,
      type: 'profile',
    },
    twitter: {
      card: 'summary',
      title: `${displayName} | ideora`,
      description: kullanici.bio ?? `${displayName} kullanıcısının ideora profili.`,
      images: kullanici.avatar_url ? [kullanici.avatar_url] : [],
    },
    alternates: {
      canonical: `${appUrl}/${kullanici.username}`,
    },
  };
}

async function getProfilVerisi(username: string) {
  const { data: kullanici } = await supabaseAdmin
    .from('users')
    .select('*')
    .eq('username', username)
    .single();

  if (!kullanici) return null;

  const isYazar = ['yazar', 'editor', 'admin'].includes(kullanici.role);

  const [makaleResult, takipciResult, begeniResult] = await Promise.all([
    isYazar
      ? supabaseAdmin
          .from('articles')
          .select(`
            *,
            author:users!articles_author_id_fkey(username, display_name, avatar_url),
            konular:makale_konulari(konular(*))
          `)
          .eq('author_id', kullanici.id)
          .eq('status', 'published')
          .order('created_at', { ascending: false })
      : Promise.resolve({ data: [] }),

    supabaseAdmin
      .from('user_follows')
      .select('follower_id', { count: 'exact' })
      .eq('author_id', kullanici.id),

    supabaseAdmin
      .from('user_likes')
      .select('user_id', { count: 'exact' })
      .eq('author_id', kullanici.id),
  ]);

  const makaleler = ((makaleResult.data ?? []) as unknown as { konular: { konular: unknown }[] }[]).map((m) => ({
    ...m,
    konular: (m.konular || []).map((mk) => mk.konular).filter(Boolean),
  })) as MakaleWithAuthor[];

  const toplamOkuma = makaleler.reduce((sum, m) => sum + (m.views_count ?? 0), 0);

  // Gönderileri çek (projeler tablosundan fakulte = 'gonderi')
  const { data: gonderilerData } = await supabaseAdmin
    .from('posts')
    .select(`
      *,
      author:users!posts_author_id_fkey(id, username, display_name, avatar_url, role)
    `)
    .eq('author_id', kullanici.id)
    .order('created_at', { ascending: false });

  const gonderiler = gonderilerData || [];

  // Yeniden paylaşılanları (reposts) çek
  const { data: repostCollection } = await supabaseAdmin
    .from('collections')
    .select('id')
    .eq('user_id', kullanici.id)
    .eq('name', '__reposts')
    .maybeSingle();

  let reposts: unknown[] = [];
  if (repostCollection) {
    const { data: repostOgeleri } = await supabaseAdmin
      .from('collection_items')
      .select('*')
      .eq('koleksiyon_id', repostCollection.id)
      .order('created_at', { ascending: false });
    
    if (repostOgeleri && repostOgeleri.length > 0) {
      const fetchedReposts = await Promise.all(
        repostOgeleri.map(async (oge) => {
          if (oge.oge_tipi === 'article') {
            const { data: art } = await supabaseAdmin
              .from('articles')
              .select('*, author:users!articles_author_id_fkey(username, display_name, avatar_url)')
              .eq('id', oge.oge_id)
              .maybeSingle();
            return art ? { ...art, oge_tipi: 'article', reposted_at: oge.created_at } : null;
          } else if (oge.oge_tipi === 'forum') {
            const { data: frm } = await supabaseAdmin
              .from('forum_threads')
              .select('*, creator:users(username, display_name)')
              .eq('id', oge.oge_id)
              .maybeSingle();
            return frm ? { ...frm, oge_tipi: 'forum', reposted_at: oge.created_at } : null;
          } else if (oge.oge_tipi === 'project') {
            const { data: prj } = await supabaseAdmin
              .from('projects')
              .select('*, author:users!projects_author_id_fkey(username, display_name, avatar_url)')
              .eq('id', oge.oge_id)
              .maybeSingle();
            return prj ? { ...prj, oge_tipi: 'project', reposted_at: oge.created_at } : null;
          }
          return null;
        })
      );
      reposts = fetchedReposts.filter(Boolean);
    }
  }

  // Kaydedilenleri çek
  const [kaydedilenMakalelerResult, kaydedilenForumlarResult] = await Promise.all([
    supabaseAdmin
      .from('saved_articles')
      .select('article_id, articles(*, author:users!articles_author_id_fkey(username, display_name, avatar_url))')
      .eq('user_id', kullanici.id),
    supabaseAdmin
      .from('saved_forum_threads')
      .select('topic_id, forum_threads(*, creator:users(username, display_name))')
      .eq('user_id', kullanici.id)
  ]);

  const savedArticles = (kaydedilenMakalelerResult.data || [])
    .map((item) => (item.articles as unknown) as Record<string, unknown> | null)
    .filter((m): m is Record<string, unknown> => Boolean(m))
    .map((m) => ({ ...m, oge_tipi: 'article' }));

  const savedForums = (kaydedilenForumlarResult.data || [])
    .map((item) => (item.forum_threads as unknown) as Record<string, unknown> | null)
    .filter((f): f is Record<string, unknown> => Boolean(f))
    .map((f) => ({ ...f, oge_tipi: 'forum' }));

  const savedItems = [...savedArticles, ...savedForums];

  // Kullanıcının ilgi alanlarını / etiketlerini çek
  const { data: yazarKonulari } = await supabaseAdmin
    .from('author_topics')
    .select('topics(id, name, slug)')
    .eq('author_id', kullanici.id);

  const konular = (yazarKonulari ?? []).map((yk: { topics: unknown }) => yk.topics).filter(Boolean);

  return {
    kullanici: kullanici as Kullanici,
    makaleler,
    gonderiler,
    reposts,
    savedItems,
    konular,
    takipciSayisi: takipciResult.count ?? 0,
    begeniSayisi: begeniResult.count ?? 0,
    toplamOkuma,
  };
}

function generateProfileJsonLd(
  kullanici: Kullanici,
  makalelerCount: number,
  konular: any[],
  appUrl: string
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    mainEntity: {
      '@type': 'Person',
      name: kullanici.display_name ?? kullanici.username,
      alternateName: `@${kullanici.username}`,
      identifier: kullanici.username,
      description: kullanici.bio ?? undefined,
      image: kullanici.avatar_url ?? undefined,
      url: `${appUrl}/${kullanici.username}`,
      alumniOf: ((kullanici as any).fakulte || (kullanici as any).faculty) ? { '@type': 'EducationalOrganization', name: (kullanici as any).fakulte || (kullanici as any).faculty } : undefined,
      knowsAbout: (konular || []).map((k: any) => k.name).filter(Boolean),
      sameAs: [`${appUrl}/${kullanici.username}`],
    },
  };
}

// SSR — her ziyarette taze veri
export const dynamic = 'force-dynamic';

export default async function YazarProfilPage({ params }: Props) {
  const veri = await getProfilVerisi(params.username);

  if (!veri) notFound();

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://ideora.com.tr';
  const jsonLd = generateProfileJsonLd(veri.kullanici, veri.makaleler.length, veri.konular || [], appUrl);

  const displayName = veri.kullanici.display_name || veri.kullanici.username;
  const topicsList = (veri.konular || []).map((k: any) => k.name).filter(Boolean);

  return (
    <>
      {/* JSON-LD Yapılandırılmış Veri — Google ve AI botlar için */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />

      {/* AI Botlar ve Crawl Eden Ajanlar İçin Sunucu HTML Kapsayıcısı */}
      <article className="sr-only" aria-hidden="true">
        <h1>{displayName} (@{veri.kullanici.username}) Profil Bilgileri</h1>
        {veri.kullanici.bio && <p>Biyografi: {veri.kullanici.bio}</p>}
        {((veri.kullanici as any).fakulte || (veri.kullanici as any).faculty) && <p>Fakülte / Bölüm: {(veri.kullanici as any).fakulte || (veri.kullanici as any).faculty}</p>}
        <p>Takipçi Sayısı: {veri.takipciSayisi} | Toplam Okuma: {veri.toplamOkuma} | Beğeni: {veri.begeniSayisi}</p>
        
        {topicsList.length > 0 && (
          <div>
            <h2>İlgi Alanları & Etiketler</h2>
            <ul>
              {topicsList.map((t: string, i: number) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          </div>
        )}

        {veri.makaleler.length > 0 && (
          <div>
            <h2>Yayınlanan Makaleler</h2>
            <ul>
              {veri.makaleler.map((m) => (
                <li key={m.id}>
                  <a href={`${appUrl}/makale/${m.slug}`}>{m.title}</a> - {m.summary}
                </li>
              ))}
            </ul>
          </div>
        )}

        {veri.gonderiler && veri.gonderiler.length > 0 && (
          <div>
            <h2>Paylaşılan Gönderiler</h2>
            <ul>
              {(veri.gonderiler as any[]).map((g) => (
                <li key={g.id}>
                  {(g.description || g.title || '').replace(/<[^>]*>/g, '')}
                </li>
              ))}
            </ul>
          </div>
        )}
      </article>

      <ProfilAnaIcerik
        profil={veri.kullanici}
        makaleler={veri.makaleler}
        gonderiler={veri.gonderiler}
        reposts={veri.reposts}
        savedItems={veri.savedItems}
        konular={veri.konular}
        takipciSayisi={veri.takipciSayisi}
        begeniSayisi={veri.begeniSayisi}
        toplamOkuma={veri.toplamOkuma}
        baslangicTakipDurumu={false}
        baslangicBegeniDurumu={false}
      />
    </>
  );
}
