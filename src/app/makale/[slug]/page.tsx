import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { supabaseAdmin } from '@/lib/supabase/server';
import ReadingProgressBar from '@/components/article/reading-progress-bar';
import MakaleKaydetButonu from '@/components/article/makale-kaydet-butonu';
import KoleksiyonaEkleButonu from '@/components/shared/koleksiyona-ekle-butonu';
import ArticleInteractions from '@/components/article/article-interactions';
import { formatDate, calculateReadingTime } from '@/lib/utils';
import { safeJsonLd } from '@/lib/json-ld';
import { sanitizeHtml } from '@/lib/sanitize';
import { renderArticleContent } from '@/components/editor/utils/renderJsonToHtml';
import { Eye, Clock, ArrowLeft, Calendar } from 'lucide-react';
import type { MakaleWithAuthor } from '@/types';
import '@/components/editor/styles/editor.css';

import { FIXED_ARTICLE_CATEGORIES } from '@/lib/constants/categories';

interface Props {
  params: { slug: string };
}

// Dinamik işleme — bayat önbellek sunumunu önler
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { data: article } = await supabaseAdmin
    .from('articles')
    .select(`
      title, summary, cover_image_url, created_at, updated_at, slug, author_id
    `)
    .eq('slug', params.slug)
    .maybeSingle();

  if (!article) return { title: 'Makale Bulunamadı' };

  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? 'https://ideora.com.tr').replace(/\/$/, '');
  const coverImg = article.cover_image_url || null;
  const description = article.summary ?? `Bir yazar tarafından kaleme alınan makaleyi ideora'da okuyun.`;

  return {
    title: `${article.title} | ideora`,
    description,
    openGraph: {
      title: article.title,
      description,
      type: 'article',
      url: `${appUrl}/makale/${article.slug}`,
      images: coverImg ? [{ url: coverImg, width: 1200, height: 630, alt: article.title }] : [],
      publishedTime: article.created_at,
      modifiedTime: article.updated_at,
      siteName: 'ideora',
    },
    twitter: {
      card: 'summary_large_image',
      title: article.title,
      description,
      images: coverImg ? [coverImg] : [],
    },
    alternates: {
      canonical: `${appUrl}/makale/${article.slug}`,
    },
  };
}

async function getArticle(slug: string): Promise<{
  article: MakaleWithAuthor;
  categoryTopic: { id?: string | number; name: string; slug?: string } | null;
  tagsList: Array<{ id?: string | number; name: string; slug?: string }>;
} | null> {
  let articleData: any = null;

  const { data, error } = await supabaseAdmin
    .from('articles')
    .select(`
      *,
      author:users!articles_author_id_fkey(username, display_name, avatar_url),
      article_topics(topic_id, topics(*))
    `)
    .eq('slug', slug)
    .or('status.eq.published,status.is.null')
    .maybeSingle();

  if (error || !data) {
    const fallback = await supabaseAdmin
      .from('articles')
      .select('*')
      .eq('slug', slug)
      .or('status.eq.published,status.is.null')
      .maybeSingle();
    articleData = fallback.data;
  } else {
    articleData = data;
  }

  if (!articleData) return null;

  // Fallback 1: If author relation wasn't loaded, fetch user directly by author_id
  if (!articleData.author && articleData.author_id) {
    const { data: authorData } = await supabaseAdmin
      .from('users')
      .select('username, display_name, avatar_url')
      .eq('id', articleData.author_id)
      .maybeSingle();
    if (authorData) {
      articleData.author = authorData;
    }
  }

  // Fallback 2: Direct secondary fetch for article_topics if relational join returned empty
  let articleTopicsData = articleData.article_topics;
  if (!Array.isArray(articleTopicsData) || articleTopicsData.length === 0) {
    try {
      const { data: atData } = await supabaseAdmin
        .from('article_topics')
        .select('topic_id, topics(*)')
        .eq('article_id', articleData.id);
      if (Array.isArray(atData) && atData.length > 0) {
        articleTopicsData = atData;
      }
    } catch (e) {
      console.warn('[Makale getArticle topics fetch warning]:', e);
    }
  }

  const categorySlugs = new Set(FIXED_ARTICLE_CATEGORIES.map((c) => c.slug));
  const categoryIds = new Set(FIXED_ARTICLE_CATEGORIES.map((c) => c.id));

  let categoryTopic: { id?: string | number; name: string; slug?: string } | null = null;
  const tagsListMap = new Map<string, { id?: string | number; name: string; slug?: string }>();

  const rawTopics = (articleTopicsData ?? articleData.konular ?? [])
    .map((at: any) => at.topics || at.konular)
    .filter(Boolean);

  rawTopics.forEach((t: any) => {
    const slugVal = (t.slug || t.name || '').toLowerCase();
    const nameVal = t.name || t.slug || '';

    if ((categorySlugs.has(slugVal) || categoryIds.has(slugVal)) && !categoryTopic) {
      const fixedCat = FIXED_ARTICLE_CATEGORIES.find((c) => c.slug === slugVal || c.id === slugVal);
      categoryTopic = {
        id: t.id,
        name: fixedCat ? fixedCat.name : nameVal,
        slug: slugVal,
      };
    } else {
      const tagClean = nameVal.replace(/^#/, '').trim();
      if (tagClean) {
        const tagNameFormatted = `#${tagClean}`;
        tagsListMap.set(tagClean.toLowerCase(), {
          id: t.id,
          name: tagNameFormatted,
          slug: t.slug || tagClean,
        });
      }
    }
  });

  // Fallback 3: Check topic_id column on articles table directly
  if (!categoryTopic && articleData.topic_id) {
    const topicIdVal = articleData.topic_id.toString();
    const fixedCat = FIXED_ARTICLE_CATEGORIES.find((c) => c.id === topicIdVal || c.slug === topicIdVal);
    if (fixedCat) {
      categoryTopic = {
        id: fixedCat.id,
        name: fixedCat.name,
        slug: fixedCat.slug,
      };
    }
  }

  // Fallback 4: Check direct tags array on articles table if any
  if (Array.isArray(articleData.tags)) {
    articleData.tags.forEach((t: string) => {
      const tagClean = t.replace(/^#/, '').trim();
      if (tagClean && !tagsListMap.has(tagClean.toLowerCase())) {
        tagsListMap.set(tagClean.toLowerCase(), {
          name: `#${tagClean}`,
          slug: tagClean,
        });
      }
    });
  }

  const tagsList = Array.from(tagsListMap.values());

  const fullArticle = {
    ...articleData,
    cover_image: articleData.cover_image_url || articleData.cover_image,
    excerpt: articleData.summary || articleData.excerpt,
    konular: rawTopics,
  } as unknown as MakaleWithAuthor;

  return {
    article: fullArticle,
    categoryTopic,
    tagsList,
  };
}

export default async function MakaleDetayPage({ params }: Props) {
  const articleData = await getArticle(params.slug);

  if (!articleData) notFound();

  const { article, categoryTopic, tagsList } = articleData;

  // Okunma sayısını artır (fire & forget)
  supabaseAdmin
    .from('articles')
    .update({ views_count: article.views_count + 1 })
    .eq('id', article.id)
    .then(() => {});

  const readingTime = calculateReadingTime(article.content);
  const cleanArticleBody = (article.content || '').replace(/<[^>]*>/g, '').trim();
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? 'https://ideora.com.tr').replace(/\/$/, '');

  // JSON-LD Yapılandırılmış Veri (NewsArticle şeması)
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.summary ?? undefined,
    articleBody: cleanArticleBody,
    image: article.cover_image ? [article.cover_image] : [],
    datePublished: article.created_at,
    dateModified: article.updated_at,
    author: article.author
      ? [
          {
            '@type': 'Person',
            name: article.author.display_name ?? article.author.username,
            url: `${appUrl}/${article.author.username}`,
          },
        ]
      : [],
    publisher: {
      '@type': 'Organization',
      name: 'ideora',
      url: appUrl,
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `${appUrl}/makale/${article.slug}`,
    },
    url: `${appUrl}/makale/${article.slug}`,
    articleSection: categoryTopic?.name || article.konular?.[0]?.name,
    keywords: tagsList.map((t) => t.name.replace(/^#/, '')).join(', '),
    inLanguage: 'tr-TR',
  };

  const authorDisplayName = article.author?.display_name ?? article.author?.username ?? 'İdeora Yazarı';

  return (
    <>
      {/* JSON-LD — Google arama sonuçlarında zengin snippet için */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />

      {/* Okuma İlerleme Çubuğu */}
      <ReadingProgressBar />

      <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10">

        {/* Geri Dön (Üst Kısım) */}
        <div className="flex items-center justify-between gap-4 mb-6 flex-wrap">
          <Link
            href="/makale"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-brand-primary transition-colors group"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            Makalelere Dön
          </Link>
        </div>

        {/* Kapak Görseli */}
        {(article.cover_image || article.cover_image_url) && (
          <div className="relative w-full h-72 sm:h-96 rounded-2xl overflow-hidden mb-8 shadow-xl border border-border">
            <Image
              src={article.cover_image || article.cover_image_url!}
              alt={article.title}
              fill
              sizes="(max-width: 768px) 100vw, 800px"
              className="object-cover"
              priority
            />
          </div>
        )}

        {/* Başlık */}
        <h1 className="text-3xl sm:text-4xl font-bold leading-tight mb-3">
          {article.title}
        </h1>

        {/* KONU / KATEGORİ ROZETİ (BAŞLIĞIN HEMEN ALTINDA) */}
        {categoryTopic && (
          <div className="mb-6 flex items-center gap-2">
            <span className="text-xs font-semibold text-muted-foreground">Konu:</span>
            <Link
              href={`/makale?topicId=${categoryTopic.slug || categoryTopic.id}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-extrabold bg-brand-primary/10 text-brand-primary border border-brand-primary/30 hover:bg-brand-primary hover:text-white transition-all shadow-sm"
            >
              <span>{categoryTopic.name}</span>
            </Link>
          </div>
        )}

        {/* Meta Bilgileri */}
        <div className="flex items-center justify-between flex-wrap gap-4 pb-6 mb-8 border-b border-border">
          <Link
            href={`/${article.author?.username || ''}`}
            className="flex items-center gap-3 group"
          >
            {article.author?.avatar_url ? (
              <Image
                src={article.author.avatar_url}
                alt={authorDisplayName}
                width={40}
                height={40}
                className="rounded-full border-2 border-border group-hover:border-brand-primary transition-colors"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-brand-primary/20 flex items-center justify-center border-2 border-border group-hover:border-brand-primary transition-colors">
                <span className="font-bold text-brand-primary">
                  {authorDisplayName[0].toUpperCase()}
                </span>
              </div>
            )}
            <div>
              <p className="text-sm font-semibold group-hover:text-brand-primary transition-colors">
                {authorDisplayName}
              </p>
              {article.author?.username && (
                <p className="text-xs text-muted-foreground">
                  @{article.author.username}
                </p>
              )}
            </div>
          </Link>

          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              {formatDate(article.created_at)}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {readingTime}
            </span>
            <span className="flex items-center gap-1">
              <Eye className="w-3.5 h-3.5" />
              {article.views_count.toLocaleString('tr-TR')} okuma
            </span>
            {/* Makale Kaydet Butonu */}
            <MakaleKaydetButonu makaleId={article.id} />
            {/* Koleksiyona Ekle Butonu */}
            <KoleksiyonaEkleButonu itemId={article.id} itemType="article" />
          </div>
        </div>

        {/* Makale İçeriği */}
        <div
          className="article-body"
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(renderArticleContent(article.content)) }}
        />

        {/* ETİKETLER (EN ALTTA # İLE) */}
        {tagsList.length > 0 && (
          <div className="mt-12 pt-6 border-t border-border flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-muted-foreground mr-1">Etiketler:</span>
            {tagsList.map((tag, idx) => (
              <span
                key={tag.id || idx}
                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-secondary text-foreground border border-border hover:border-brand-primary/40 transition-colors"
              >
                {tag.name}
              </span>
            ))}
          </div>
        )}

        {/* BEĞENİ VE YORUM ALANI */}
        <ArticleInteractions articleId={article.id} initialLikesCount={article.likes_count || 0} />

      </article>
    </>
  );
}

