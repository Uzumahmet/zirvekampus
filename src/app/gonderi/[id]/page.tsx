import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { supabaseAdmin } from '@/lib/supabase/server';
import { safeJsonLd } from '@/lib/json-ld';
import GonderiDetayClient from './gonderi-detay-client';

interface Props {
  params: { id: string };
}

// ISR: 5 dakikada bir yenilenir
export const revalidate = 300;

async function getGonderi(id: string) {
  const { data: postData } = await supabaseAdmin
    .from('posts')
    .select(`
      *,
      author:users!posts_author_id_fkey(id, username, display_name, avatar_url, role)
    `)
    .eq('id', id)
    .single();

  if (postData) {
    return postData;
  }

  const { data: fallbackPost } = await supabaseAdmin
    .from('posts')
    .select('*, author:users(id, username, display_name, avatar_url, role)')
    .eq('id', id)
    .single();

  if (fallbackPost) {
    return fallbackPost;
  }

  return null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? 'https://ideora.com.tr').replace(/\/$/, '');

  const post = await getGonderi(params.id);

  if (!post) {
    return { title: 'Gönderi Bulunamadı | ideora' };
  }

  const author = post.author as { display_name?: string | null; username?: string; avatar_url?: string | null } | null;
  const authorName = author?.display_name || author?.username || 'ideora Kullanıcısı';

  const rawText = post.description || post.title || '';
  const cleanText = rawText.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
  const shortText = cleanText ? (cleanText.length > 60 ? cleanText.slice(0, 57) + '...' : cleanText) : '';

  const title = shortText ? `${authorName}: "${shortText}" | ideora` : `${authorName} Gönderisi | ideora`;
  const description = cleanText
    ? (cleanText.length > 160 ? cleanText.slice(0, 157) + '...' : cleanText)
    : `${authorName} tarafından ideora'da paylaşılan gönderi.`;

  const coverImage = post.image_urls?.[0] || post.media_urls?.[0];
  const ogImages = coverImage
    ? [{ url: coverImage, width: 1200, height: 630, alt: title }]
    : [{ url: `${appUrl}/og-image.png`, width: 1200, height: 630, alt: 'ideora' }];

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: `${appUrl}/gonderi/${post.id}`,
      siteName: 'ideora',
      images: ogImages,
      type: 'article',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ogImages.map((i) => i.url),
    },
    alternates: {
      canonical: `${appUrl}/gonderi/${post.id}`,
    },
  };
}

export default async function GonderiDetayPage({ params }: Props) {
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? 'https://ideora.com.tr').replace(/\/$/, '');
  const post = await getGonderi(params.id);

  if (!post) notFound();

  const author = post.author as { display_name?: string | null; username?: string; avatar_url?: string | null } | null;
  const authorName = author?.display_name || author?.username || 'ideora Kullanıcısı';
  const cleanText = (post.description || post.title || '').replace(/<[^>]*>/g, '');

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SocialMediaPosting',
    articleBody: cleanText,
    url: `${appUrl}/gonderi/${post.id}`,
    datePublished: post.created_at,
    author: {
      '@type': 'Person',
      name: authorName,
      url: author?.username ? `${appUrl}/${author.username}` : undefined,
      image: author?.avatar_url || undefined,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      <article className="sr-only" aria-hidden="true">
        <h1>{authorName} Gönderisi</h1>
        <p>Yazar: {authorName} (@{author?.username})</p>
        <div>
          <h2>Gönderi Açıklaması</h2>
          <p>{cleanText}</p>
        </div>
      </article>
      <div className="min-h-screen bg-background py-6 sm:py-10 px-4 sm:px-6">
        <GonderiDetayClient params={params} initialPost={post} />
      </div>
    </>
  );
}
