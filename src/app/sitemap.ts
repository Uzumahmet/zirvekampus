import type { MetadataRoute } from 'next';
import { supabaseAdmin } from '@/lib/supabase/server';

/**
 * Genişletilmiş Dinamik Sitemap (sitemap.xml)
 * ─────────────────────────────────────────────
 * Next.js App Router MetadataRoute.Sitemap API'si ile otomatik üretilir.
 * Google, Bing ve tüm arama motorlarının site içeriğini indekslemesi için kapsayıcı harita.
 *
 * İçerik Türleri:
 *  1. Statik Sayfalar (Ana Sayfa, Keşfet, Makale, Yazarlar, Forum, Kulüpler, Projeler, SSS, ideora Nedir, Hakkımızda, İletişim, Sözleşmeler)
 *  2. Makaleler (/makale/[slug])
 *  3. Projeler (/projeler/[id])
 *  4. Sosyal Gönderiler (/gonderi/[id])
 *  5. Kullanıcı Profilleri (/[username])
 *  6. Forum Konuları (/forum/[slug])
 *  7. Kulüpler (/kulup/[slug])
 *  8. Koleksiyonlar (/koleksiyon/[id])
 *
 * URL: /sitemap.xml
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? 'https://ideora.com.tr').replace(/\/$/, '');

  // ─── 1. Statik Rotalar ──────────────────────────────────────────
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: appUrl,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${appUrl}/kesfet`,
      lastModified: new Date(),
      changeFrequency: 'hourly',
      priority: 0.9,
    },
    {
      url: `${appUrl}/makale`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${appUrl}/yazarlar`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.8,
    },
    {
      url: `${appUrl}/forum`,
      lastModified: new Date(),
      changeFrequency: 'hourly',
      priority: 0.8,
    },
    {
      url: `${appUrl}/kulupler`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.8,
    },
    {
      url: `${appUrl}/projeler`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.8,
    },
    {
      url: `${appUrl}/sss`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    {
      url: `${appUrl}/ideora-nedir`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${appUrl}/hakkimizda`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${appUrl}/nasil-uye-olunur`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${appUrl}/gizlilik-ve-kvkk`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${appUrl}/iletisim`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${appUrl}/sozlesmeler`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    {
      url: `${appUrl}/sozlesmeler/gizlilik-politikasi`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${appUrl}/sozlesmeler/kullanici-sozlesmesi`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${appUrl}/sozlesmeler/kvkk`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${appUrl}/foragents`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    {
      url: `${appUrl}/llms.txt`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    {
      url: `${appUrl}/llms-full.txt`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.7,
    },
  ];

  // ─── 2. Dinamik Makaleler (/makale/[slug]) ───────────────────────
  let makaleRoutes: MetadataRoute.Sitemap = [];
  try {
    const { data: makaleler } = await supabaseAdmin
      .from('articles')
      .select('slug, updated_at, created_at')
      .eq('status', 'published')
      .order('updated_at', { ascending: false })
      .limit(10000);

    if (makaleler) {
      makaleRoutes = makaleler
        .filter((m) => Boolean(m.slug))
        .map((m) => ({
          url: `${appUrl}/makale/${m.slug}`,
          lastModified: new Date(m.updated_at || m.created_at || Date.now()),
          changeFrequency: 'weekly',
          priority: 0.9,
        }));
    }
  } catch (error) {
    console.error('Sitemap makaleler hatası:', error);
  }

  // ─── 3. Dinamik Projeler (/projeler/[id]) ─────────────────────────
  let projeRoutes: MetadataRoute.Sitemap = [];
  try {
    const { data: projeler } = await supabaseAdmin
      .from('projects')
      .select('id, updated_at, created_at')
      .order('updated_at', { ascending: false })
      .limit(10000);

    if (projeler) {
      projeRoutes = projeler
        .filter((p) => Boolean(p.id))
        .map((p) => ({
          url: `${appUrl}/projeler/${p.id}`,
          lastModified: new Date(p.updated_at || p.created_at || Date.now()),
          changeFrequency: 'weekly',
          priority: 0.85,
        }));
    }
  } catch (error) {
    console.error('Sitemap projeler hatası:', error);
  }

  // ─── 4. Dinamik Sosyal Gönderiler (/gonderi/[id]) ───────────────
  let gonderiRoutes: MetadataRoute.Sitemap = [];
  try {
    const { data: gonderiler } = await supabaseAdmin
      .from('posts')
      .select('id, updated_at, created_at')
      .order('created_at', { ascending: false })
      .limit(10000);

    if (gonderiler) {
      gonderiRoutes = gonderiler
        .filter((g) => Boolean(g.id))
        .map((g) => ({
          url: `${appUrl}/gonderi/${g.id}`,
          lastModified: new Date(g.updated_at || g.created_at || Date.now()),
          changeFrequency: 'daily',
          priority: 0.75,
        }));
    }
  } catch (error) {
    console.error('Sitemap gönderiler hatası:', error);
  }

  // ─── 5. Dinamik Kullanıcı Profilleri (/[username]) ───────────────
  const reservedUsernames = new Set([
    'admin-paneli',
    'yazar-paneli',
    'editor-paneli',
    'kesfet',
    'makale',
    'forum',
    'kulupler',
    'kulup',
    'projeler',
    'hakkimizda',
    'iletisim',
    'sss',
    'ideora-nedir',
    'zirve-kampus-nedir',
    'gizlilik-ve-kvkk',
    'nasil-uye-olunur',
    'sozlesmeler',
    'giris-yap',
    'kayit-ol',
    'ayarlar',
    'bildirimler',
    'basvuru',
    'cv',
    'onboarding',
    'gonderi',
    'koleksiyon',
    'api',
  ]);

  let yazarRoutes: MetadataRoute.Sitemap = [];
  try {
    const { data: kullanicilar } = await supabaseAdmin
      .from('users')
      .select('username, updated_at, created_at')
      .order('updated_at', { ascending: false })
      .limit(10000);

    if (kullanicilar) {
      yazarRoutes = kullanicilar
        .filter((u) => u.username && !reservedUsernames.has(u.username.toLowerCase()))
        .map((u) => ({
          url: `${appUrl}/${encodeURIComponent(u.username)}`,
          lastModified: new Date(u.updated_at || u.created_at || Date.now()),
          changeFrequency: 'weekly',
          priority: 0.75,
        }));
    }
  } catch (error) {
    console.error('Sitemap kullanıcılar hatası:', error);
  }

  // ─── 6. Dinamik Forum Başlıkları (/forum/[slug]) ─────────────────
  let forumRoutes: MetadataRoute.Sitemap = [];
  try {
    const { data: forumBasliklari } = await supabaseAdmin
      .from('forum_threads')
      .select('slug, updated_at, created_at')
      .order('updated_at', { ascending: false })
      .limit(10000);

    if (forumBasliklari) {
      forumRoutes = forumBasliklari
        .filter((f) => Boolean(f.slug))
        .map((f) => ({
          url: `${appUrl}/forum/${f.slug}`,
          lastModified: new Date(f.updated_at || f.created_at || Date.now()),
          changeFrequency: 'daily',
          priority: 0.75,
        }));
    }
  } catch (error) {
    console.error('Sitemap forum hatası:', error);
  }

  // ─── 7. Dinamik Kulüpler (/kulup/[slug]) ─────────────────────────
  let kulupRoutes: MetadataRoute.Sitemap = [];
  try {
    const { data: kulupler } = await supabaseAdmin
      .from('clubs')
      .select('slug, updated_at, created_at')
      .order('updated_at', { ascending: false })
      .limit(5000);

    if (kulupler) {
      kulupRoutes = kulupler
        .filter((k) => Boolean(k.slug))
        .map((k) => ({
          url: `${appUrl}/kulup/${k.slug}`,
          lastModified: new Date(k.updated_at || k.created_at || Date.now()),
          changeFrequency: 'daily',
          priority: 0.8,
        }));
    }
  } catch (error) {
    console.error('Sitemap kulüpler hatası:', error);
  }

  // ─── 8. Dinamik Koleksiyonlar (/koleksiyon/[id]) ──────────────────
  let koleksiyonRoutes: MetadataRoute.Sitemap = [];
  try {
    const { data: koleksiyonlar } = await supabaseAdmin
      .from('collections')
      .select('id, updated_at, created_at')
      .eq('is_public', true)
      .order('created_at', { ascending: false })
      .limit(5000);

    if (koleksiyonlar) {
      koleksiyonRoutes = koleksiyonlar
        .filter((c) => Boolean(c.id))
        .map((c) => ({
          url: `${appUrl}/koleksiyon/${c.id}`,
          lastModified: new Date(c.updated_at || c.created_at || Date.now()),
          changeFrequency: 'weekly',
          priority: 0.6,
        }));
    }
  } catch (error) {
    console.error('Sitemap koleksiyonlar hatası:', error);
  }

  return [
    ...staticRoutes,
    ...makaleRoutes,
    ...projeRoutes,
    ...gonderiRoutes,
    ...yazarRoutes,
    ...forumRoutes,
    ...kulupRoutes,
    ...koleksiyonRoutes,
  ];
}
