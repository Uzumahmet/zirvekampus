import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { supabaseAdmin } from '@/lib/supabase/server';
import { safeJsonLd } from '@/lib/json-ld';
import ProjeDetayClient from './proje-detay-client';

interface Props {
  params: { id: string };
}

// ISR: 5 dakikada bir yenilenir
export const revalidate = 300;

async function getProjectWithUpdates(id: string) {
  const { data: proje } = await supabaseAdmin
    .from('projects')
    .select(`
      *,
      author:users!projects_author_id_fkey(id, username, display_name, avatar_url, role, faculty)
    `)
    .eq('id', id)
    .maybeSingle();

  if (!proje) return null;

  // Proje durum yazılarını (updates) ve yazarlarını çek
  const { data: updates } = await supabaseAdmin
    .from('project_updates')
    .select(`
      *,
      author:users!project_updates_author_id_fkey(username, display_name, avatar_url)
    `)
    .eq('project_id', id)
    .order('created_at', { ascending: false });

  return {
    ...proje,
    updates: updates || [],
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? 'https://ideora.com.tr').replace(/\/$/, '');

  const proje = await getProjectWithUpdates(params.id);

  if (!proje) {
    return { title: 'Proje Bulunamadı | ideora' };
  }

  const author = proje.author as { display_name?: string; username?: string } | null;
  const coverImage = proje.image_urls?.[0];
  const description =
    (proje.description ?? '').replace(/<[^>]*>/g, '').slice(0, 160) ||
    `${author?.display_name ?? author?.username ?? 'Bir geliştirici'} tarafından hazırlanan kampüs projesi.`;

  const ogImages = coverImage
    ? [{ url: coverImage, width: 1200, height: 630, alt: proje.title }]
    : [{ url: `${appUrl}/og-image.png`, width: 1200, height: 630, alt: 'ideora' }];

  return {
    title: `${proje.title} | ideora`,
    description,
    keywords: Array.isArray(proje.tags) ? proje.tags.join(', ') : undefined,
    openGraph: {
      title: `${proje.title} | ideora`,
      description,
      url: `${appUrl}/projeler/${proje.id}`,
      siteName: 'ideora',
      images: ogImages,
      type: 'article',
    },
    twitter: {
      card: 'summary_large_image',
      title: `${proje.title} | ideora`,
      description,
      images: ogImages.map((i) => i.url),
    },
    alternates: {
      canonical: `${appUrl}/projeler/${proje.id}`,
    },
  };
}

export default async function ProjeDetayPage({ params }: Props) {
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? 'https://ideora.com.tr').replace(/\/$/, '');
  const proje = await getProjectWithUpdates(params.id);

  if (!proje) notFound();

  const author = proje.author as { display_name?: string; username?: string; avatar_url?: string } | null;
  const authorName = author?.display_name || author?.username || 'ideora Kullanıcısı';
  const cleanDescription = (proje.description || '').replace(/<[^>]*>/g, '');
  const tagsList = Array.isArray(proje.tags) ? proje.tags : [];
  const updatesList = Array.isArray(proje.updates) ? proje.updates : [];

  // Rich JSON-LD for AI & Search Engines
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: proje.title,
    description: cleanDescription,
    applicationCategory: 'EducationalApplication',
    operatingSystem: 'Web',
    url: `${appUrl}/projeler/${proje.id}`,
    author: {
      '@type': 'Person',
      name: authorName,
      url: author?.username ? `${appUrl}/${author.username}` : undefined,
    },
    keywords: tagsList.join(', '),
    creativeWorkStatus: proje.status || 'Aktif',
    comment: updatesList.map((u: any) => ({
      '@type': 'Comment',
      text: (u.content || u.description || '').replace(/<[^>]*>/g, ''),
      dateCreated: u.created_at,
      author: {
        '@type': 'Person',
        name: u.author?.display_name || u.author?.username || 'Geliştirici',
      },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />

      {/* Sunucu Tarafı İlk HTML ve AI Okunabilirlik Kapsayıcısı */}
      <article className="sr-only" aria-hidden="true">
        <h1>{proje.title}</h1>
        <p>Yazar / Geliştirici: {authorName} (@{author?.username})</p>
        <p>Proje Durumu: {proje.status}</p>
        <div>
          <h2>Proje Açıklaması</h2>
          <p>{cleanDescription}</p>
        </div>
        {tagsList.length > 0 && (
          <div>
            <h2>Etiketler & Teknolojiler</h2>
            <ul>
              {tagsList.map((t: string, i: number) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          </div>
        )}
        {updatesList.length > 0 && (
          <div>
            <h2>Proje Durum Yazıları & Zaman Kapsülü Güncellemeleri</h2>
            {updatesList.map((upd: any) => (
              <section key={upd.id}>
                <h3>{upd.title || 'Durum Güncellemesi'}</h3>
                <p>{(upd.content || upd.description || '').replace(/<[^>]*>/g, '')}</p>
                <time dateTime={upd.created_at}>{upd.created_at}</time>
              </section>
            ))}
          </div>
        )}
      </article>

      <ProjeDetayClient params={params} />
    </>
  );
}
