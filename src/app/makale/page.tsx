import type { Metadata } from 'next';
import { supabaseAdmin } from '@/lib/supabase/server';
import ArticleCard from '@/components/article/article-card';
import TopicChips from '@/components/article/topic-chips';
import ArticleHeaderCTA from '@/components/article/article-header-cta';
import type { Konu, MakaleWithAuthor } from '@/types';

export const metadata: Metadata = {
  title: 'Makaleler | ideora',
  description: 'ideora topluluğu ve yazarlarının kaleme aldığı makaleler, ders notları ve rehberler',
};

export const dynamic = 'force-dynamic';
export const revalidate = 0;

async function getArticlesData() {
  let articlesData: any[] = [];

  // Primary Query: Fetch published articles with author and linked topics
  const { data, error } = await supabaseAdmin
    .from('articles')
    .select(`
      *,
      author:users!articles_author_id_fkey(username, display_name, avatar_url),
      article_topics(topic_id, topics(*))
    `)
    .or('status.eq.published,status.is.null')
    .order('created_at', { ascending: false })
    .limit(50);

  if (error || !data) {
    console.warn('[Makaleler Page Relational Join Warning]:', error?.message);
    
    // Try fallback query without relational joins
    const { data: fbData, error: fbError } = await supabaseAdmin
      .from('articles')
      .select('*')
      .or('status.eq.published,status.is.null')
      .order('created_at', { ascending: false })
      .limit(50);

    if (fbError) {
      console.error('[Makaleler Page Fallback Error]:', fbError.message);
      // Final emergency fallback: fetch all articles
      const { data: rawData } = await supabaseAdmin
        .from('articles')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(30);
      articlesData = rawData || [];
    } else {
      articlesData = fbData || [];
    }
  } else {
    articlesData = data;
  }

  // 1. Fill missing author objects if relational join fallback was used
  const missingAuthorIds = Array.from(
    new Set(articlesData.filter((a) => a && !a.author && a.author_id).map((a) => a.author_id))
  );
  if (missingAuthorIds.length > 0) {
    const { data: usersData } = await supabaseAdmin
      .from('users')
      .select('id, username, display_name, avatar_url')
      .in('id', missingAuthorIds);
    if (usersData) {
      const userMap = new Map(usersData.map((u) => [u.id, u]));
      articlesData.forEach((art) => {
        if (art && !art.author && art.author_id) {
          art.author = userMap.get(art.author_id) || null;
        }
      });
    }
  }

  // 2. Secondary fetch for article_topics if missing
  const articleIdsNeedingTopics = articlesData
    .filter((a) => a && (!Array.isArray(a.article_topics) || a.article_topics.length === 0))
    .map((a) => a.id);

  if (articleIdsNeedingTopics.length > 0) {
    try {
      const { data: atData } = await supabaseAdmin
        .from('article_topics')
        .select('article_id, topic_id, topics(*)')
        .in('article_id', articleIdsNeedingTopics);

      if (Array.isArray(atData) && atData.length > 0) {
        const atMap = new Map<string, any[]>();
        atData.forEach((row) => {
          if (!atMap.has(row.article_id)) atMap.set(row.article_id, []);
          atMap.get(row.article_id)?.push(row);
        });
        articlesData.forEach((art) => {
          if (art && atMap.has(art.id)) {
            art.article_topics = atMap.get(art.id);
          }
        });
      }
    } catch (e) {
      console.warn('[Makaleler Page article_topics fetch warning]:', e);
    }
  }

  // 3. Fetch topics for category filter chips
  const { data: konularData } = await supabaseAdmin
    .from('topics')
    .select('*')
    .order('name');

  // Format articles safely
  const articles = (articlesData || []).map((article) => {
    const rawTopics = Array.isArray(article.article_topics)
      ? article.article_topics
      : Array.isArray(article.konular)
      ? article.konular
      : [];

    const extractedKonular = rawTopics
      .map((at: any) => {
        if (!at) return null;
        if (at.topics) return at.topics;
        if (at.konular) return at.konular;
        if (typeof at === 'object' && at.name) return at;
        return null;
      })
      .filter(Boolean);

    const coverImgUrl = article.cover_image_url || article.cover_image || null;
    return {
      ...article,
      cover_image_url: coverImgUrl,
      cover_image: coverImgUrl,
      excerpt: article.summary || article.excerpt || '',
      views_count: article.views_count || 0,
      likes_count: article.likes_count || 0,
      konular: extractedKonular,
    };
  }) as unknown as MakaleWithAuthor[];

  return {
    articles,
    konular: (konularData as Konu[]) ?? [],
  };
}

export default async function MakalelerPage() {
  const { articles, konular } = await getArticlesData();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Başlık ve Yazar Ol CTA */}
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/50 pb-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">Makaleler</h1>
          <p className="text-muted-foreground text-sm">
            ideora yazarlarının kaleminden{' '}
            <span className="text-brand-primary font-semibold">{articles.length} makale</span>
          </p>
        </div>

        <ArticleHeaderCTA />
      </div>

      {/* Konu Filtreleme Çipleri ve Makale Listesi */}
      <TopicChips konular={konular} articles={articles} />
    </div>
  );
}
