import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { supabaseAdmin } from '@/lib/supabase/server';
import TopicDetailClient from './topic-detail-client';
import ForumKaydetButonu from '@/components/forum/forum-kaydet-butonu';
import KoleksiyonaEkleButonu from '@/components/shared/koleksiyona-ekle-butonu';
import { formatDate } from '@/lib/utils';
import { safeJsonLd } from '@/lib/json-ld';
import { MessageSquare, Calendar, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import type { ForumEntryWithAuthor } from '@/types';

interface Props {
  params: { 'topic-slug': string };
}

export const revalidate = 60; // 1 dakikada bir ISR

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { 'topic-slug': topicSlug } = await params;
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? 'https://ideora.com.tr').replace(/\/$/, '');

  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(topicSlug);

  let query = supabaseAdmin
    .from('forum_threads')
    .select(`title, created_at, creator:users!author_id(display_name, username)`);

  if (isUuid) {
    query = query.or(`slug.eq.${topicSlug},id.eq.${topicSlug}`);
  } else {
    query = query.eq('slug', topicSlug);
  }

  let data: any = null;
  const { data: mainData } = await query.maybeSingle();
  data = mainData;

  if (!data && !isUuid) {
    const { data: fbData } = await supabaseAdmin
      .from('forum_threads')
      .select('title, created_at')
      .eq('slug', topicSlug)
      .maybeSingle();
    data = fbData;
  }

  if (!data) return { title: 'Forum | ideora' };

  const creator = data.creator as { display_name?: string; username?: string } | null;
  const description = `${creator?.display_name ?? creator?.username ?? 'Bir üye'} tarafından açılan forum başlığı. ideora topluluğuyla tartışmaya katıl!`;

  return {
    title: `${data.title} | Forum — ideora`,
    description,
    openGraph: {
      title: data.title,
      description,
      url: `${appUrl}/forum/${topicSlug}`,
      siteName: 'ideora',
      images: [{ url: `${appUrl}/og-image.png`, width: 1200, height: 630, alt: 'ideora' }],
      type: 'article',
    },
    twitter: {
      card: 'summary_large_image',
      title: `${data.title} | ideora Forum`,
      description,
      images: [`${appUrl}/og-image.png`],
    },
    alternates: {
      canonical: `${appUrl}/forum/${topicSlug}`,
    },
  };
}

export default async function TopicDetailPage({ params }: Props) {
  const { 'topic-slug': topicSlug } = await params;

  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(topicSlug);

  // Başlığı çek (slug veya id ile)
  let topicQuery = supabaseAdmin
    .from('forum_threads')
    .select('*, creator:users!author_id(username, display_name)');

  if (isUuid) {
    topicQuery = topicQuery.or(`slug.eq.${topicSlug},id.eq.${topicSlug}`);
  } else {
    topicQuery = topicQuery.eq('slug', topicSlug);
  }

  let { data: topic, error: topicErr } = await topicQuery.maybeSingle();

  if (topicErr || !topic) {
    let fallbackQuery = supabaseAdmin.from('forum_threads').select('*');
    if (isUuid) {
      fallbackQuery = fallbackQuery.or(`slug.eq.${topicSlug},id.eq.${topicSlug}`);
    } else {
      fallbackQuery = fallbackQuery.eq('slug', topicSlug);
    }
    const { data: fbTopic } = await fallbackQuery.maybeSingle();
    topic = fbTopic;
  }

  if (!topic) {
    notFound();
  }

  // Creator bilgisi eksikse doldur
  if (topic && (!topic.creator || typeof topic.creator !== 'object')) {
    const authorId = topic.author_id || topic.created_by;
    if (authorId) {
      const { data: authorData } = await supabaseAdmin
        .from('users')
        .select('username, display_name')
        .eq('id', authorId)
        .maybeSingle();
      if (authorData) {
        topic.creator = authorData;
      }
    }
  }

  // Entry'leri ve her entry'nin beğeni sayılarını çek
  let { data: rawEntries, error: rawEntriesErr } = await supabaseAdmin
    .from('forum_entries')
    .select('*, author:users!author_id(id, username, display_name, avatar_url, role)')
    .eq('topic_id', topic.id)
    .order('created_at', { ascending: true });

  if (rawEntriesErr || !rawEntries) {
    const { data: fbEntries } = await supabaseAdmin
      .from('forum_entries')
      .select('*')
      .eq('topic_id', topic.id)
      .order('created_at', { ascending: true });
    rawEntries = fbEntries || [];
  }

  // Entry author bilgisi eksik ise kullanıcılardan çek
  if (rawEntries && rawEntries.length > 0) {
    const missingAuthorIds = Array.from(
      new Set(
        rawEntries
          .filter((e: any) => !e.author && e.author_id)
          .map((e: any) => e.author_id)
      )
    );

    if (missingAuthorIds.length > 0) {
      const { data: authors } = await supabaseAdmin
        .from('users')
        .select('id, username, display_name, avatar_url, role')
        .in('id', missingAuthorIds);

      if (authors) {
        const authorMap = new Map(authors.map((a: any) => [a.id, a]));
        rawEntries = rawEntries.map((e: any) => ({
          ...e,
          author: e.author || authorMap.get(e.author_id) || null,
        }));
      }
    }
  }

  const entryIds = (rawEntries || []).map((e) => e.id);

  // Beğeni sayılarını çek (önce forum_entry_likes, yoksa user_likes)
  let likesMap: Record<string, number> = {};
  if (entryIds.length > 0) {
    const { data: dedicatedLikes } = await supabaseAdmin
      .from('forum_entry_likes')
      .select('entry_id')
      .in('entry_id', entryIds);

    if (dedicatedLikes && dedicatedLikes.length > 0) {
      dedicatedLikes.forEach((l) => {
        likesMap[l.entry_id] = (likesMap[l.entry_id] || 0) + 1;
      });
    } else {
      const { data: likesData } = await supabaseAdmin
        .from('user_likes')
        .select('target_id')
        .in('target_id', entryIds)
        .eq('target_type', 'forum_entry');

      if (likesData) {
        likesData.forEach((l) => {
          likesMap[l.target_id] = (likesMap[l.target_id] || 0) + 1;
        });
      }
    }
  }

  const entries: ForumEntryWithAuthor[] = (rawEntries || []).map((entry) => ({
    ...entry,
    likes_count: likesMap[entry.id] || 0,
  }));

  const topicCreator = topic.creator as { username?: string } | null;

  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? 'https://ideora.com.tr').replace(/\/$/, '');
  const topicCreatorName = (topic.creator as any)?.display_name || (topic.creator as any)?.username || 'Forum Üyesi';

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'DiscussionForumPosting',
    headline: topic.title,
    url: `${appUrl}/forum/${topic.slug}`,
    datePublished: topic.created_at,
    author: {
      '@type': 'Person',
      name: topicCreatorName,
      url: (topic.creator as any)?.username ? `${appUrl}/${(topic.creator as any).username}` : undefined,
    },
    commentCount: entries.length,
    comment: entries.map((entry) => ({
      '@type': 'Comment',
      text: (entry.content || '').replace(/<[^>]*>/g, ''),
      dateCreated: entry.created_at,
      author: {
        '@type': 'Person',
        name: (entry.author as any)?.display_name || (entry.author as any)?.username || 'Anonim',
      },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Geri */}
      <Link
        href="/forum"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-brand-primary transition-colors mb-8 group"
      >
        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
        Forum'a Dön
      </Link>

      {/* Üst Bilgi */}
      <div className="mb-8 flex items-start justify-between gap-4 pb-6 border-b border-border">
        <div>
          <h1 className="text-2xl font-bold text-foreground mb-2">
            {topic.title}
          </h1>
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              {formatDate(topic.created_at)}
            </span>
            <span className="flex items-center gap-1">
              <MessageSquare className="w-3.5 h-3.5" />
              {entries.length} entry
            </span>
            {topicCreator?.username && (
              <span>
                açan:{' '}
                <Link
                  href={`/${topicCreator.username}`}
                  className="text-brand-primary hover:underline"
                >
                  @{topicCreator.username}
                </Link>
              </span>
            )}
          </div>
        </div>

        {/* Aksiyonlar */}
        <div className="flex items-center gap-2">
          <ForumKaydetButonu forumId={topic.id} />
          <KoleksiyonaEkleButonu itemId={topic.id} itemType="forum" />
        </div>
      </div>

      {/* İstemci Tarafında Yönetilen Dinamik Entry Alanı */}
      <TopicDetailClient topicId={topic.id} initialEntries={entries} />
    </div>
  </>
);
}
