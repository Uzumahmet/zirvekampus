import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { supabaseAdmin } from '@/lib/supabase/server';
import { safeJsonLd } from '@/lib/json-ld';
import KulupDetayClient from './kulup-detay-client';

interface Props {
  params: { slug: string };
}

// ISR: 5 dakikada bir yenilenir
export const revalidate = 300;

async function getClub(slug: string) {
  const { data: club } = await supabaseAdmin
    .from('clubs')
    .select(`
      *,
      president:president_id(username, display_name, avatar_url)
    `)
    .eq('slug', slug)
    .maybeSingle();

  return club;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? 'https://ideora.com.tr').replace(/\/$/, '');
  const club = await getClub(params.slug);

  if (!club) {
    return { title: 'Kulüp Bulunamadı | ideora' };
  }

  const description = club.description || `${club.name} öğrenci kulübü ideora'da. Üyeleri, projeleri ve etkinlikleri inceleyin.`;
  const logo = club.logo_url;

  return {
    title: `${club.name} | ideora Öğrenci Kulüpleri`,
    description,
    openGraph: {
      title: `${club.name} | ideora`,
      description,
      url: `${appUrl}/kulup/${club.slug}`,
      siteName: 'ideora',
      images: logo ? [{ url: logo, alt: club.name }] : [{ url: `${appUrl}/og-image.png`, alt: 'ideora' }],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: `${club.name} | ideora`,
      description,
      images: logo ? [logo] : [`${appUrl}/og-image.png`],
    },
    alternates: {
      canonical: `${appUrl}/kulup/${club.slug}`,
    },
  };
}

export default async function KulupDetayPage({ params }: Props) {
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? 'https://ideora.com.tr').replace(/\/$/, '');
  const club = await getClub(params.slug);

  if (!club) notFound();

  const president = club.president as { display_name?: string; username?: string } | null;
  const presidentName = president?.display_name || president?.username || 'Belirtilmemiş';

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: club.name,
    description: club.description || undefined,
    url: `${appUrl}/kulup/${club.slug}`,
    logo: club.logo_url || undefined,
    numberOfEmployees: club.member_count || 0,
    founder: club.founder ? {
      '@type': 'Person',
      name: (club.founder as any).display_name || (club.founder as any).username,
    } : undefined,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      <article className="sr-only" aria-hidden="true">
        <h1>{club.name} Öğrenci Kulübü</h1>
        <p>Kulüp Açıklaması: {club.description}</p>
        {club.vision && <p>Vizyon: {club.vision}</p>}
        <p>Üye Sayısı: {club.member_count} | Kulüp Başkanı: {presidentName}</p>
      </article>
      <KulupDetayClient params={params} />
    </>
  );
}
