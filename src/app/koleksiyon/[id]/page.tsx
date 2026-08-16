import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { supabaseAdmin } from '@/lib/supabase/server';
import { FolderHeart, BookOpen, MessageSquare, ArrowLeft, Calendar, User, Video, Rocket } from 'lucide-react';
import { formatDate } from '@/lib/utils';
import { safeJsonLd } from '@/lib/json-ld';

interface Props {
  params: { id: string };
}

// Koleksiyon detay verisini çeken sunucu taraflı fonksiyon
async function getCollectionData(id: string) {
  const { data: col } = await supabaseAdmin
    .from('collections')
    .select(`
      *,
      creator:users!collections_user_id_fkey(username, display_name, avatar_url)
    `)
    .eq('id', id)
    .single();

  if (!col) return null;

  // Sadece kamuya açık olanlar veya admin çekebilir
  if (!col.is_public) return null;

  const { data: ogeler } = await supabaseAdmin
    .from('collection_items')
    .select('*')
    .or(`koleksiyon_id.eq.${id},collection_id.eq.${id}`);

  const items = [];
  if (ogeler) {
    for (const oge of ogeler) {
      const type = oge.oge_tipi || oge.item_type;
      const ogeId = oge.oge_id || oge.item_id;

      if (type === 'article') {
        const { data: art } = await supabaseAdmin
          .from('articles')
          .select(`
            id, title, slug, excerpt, cover_image, views_count, created_at,
            author:users!articles_author_id_fkey(display_name, username)
          `)
          .eq('id', ogeId)
          .single();
        if (art) items.push({ ...oge, oge_id: ogeId, oge_tipi: 'article', details: art });
      } else if (type === 'video') {
        const { data: vid } = await supabaseAdmin
          .from('videos')
          .select(`
            id, title, description, video_url, thumbnail_url, duration_seconds, category, views_count, likes_count, created_at,
            profiles(id, name, username, avatar_url),
            author:users(id, display_name, username, avatar_url)
          `)
          .eq('id', ogeId)
          .single();
        if (vid) {
          const authorObj: any = vid.author || vid.profiles || {};
          items.push({
            ...oge,
            oge_id: ogeId,
            oge_tipi: 'video',
            details: {
              ...vid,
              author: {
                username: authorObj.username || 'kampuslu',
                display_name: authorObj.display_name || authorObj.name || 'ideora Üyesi',
              },
            },
          });
        }
      } else if (type === 'project') {
        const { data: prj } = await supabaseAdmin
          .from('projects')
          .select(`
            id, title, slug, description, cover_image_url, views_count, created_at,
            author:users!projects_author_id_fkey(display_name, username)
          `)
          .eq('id', ogeId)
          .single();
        if (prj) items.push({ ...oge, oge_id: ogeId, oge_tipi: 'project', details: prj });
      } else {
        const { data: frm } = await supabaseAdmin
          .from('forum_threads')
          .select(`
            id, title, slug, created_at,
            creator:users!forum_threads_author_id_fkey(display_name, username)
          `)
          .eq('id', ogeId)
          .single();
        if (frm) items.push({ ...oge, oge_id: ogeId, oge_tipi: 'forum', details: frm });
      }
    }
  }

  return { collection: col, ogeler: items };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await getCollectionData(params.id);
  if (!data) return { title: 'Koleksiyon Bulunamadı' };

  const { collection } = data;
  const creatorName = collection.creator?.display_name ?? collection.creator?.username ?? 'Bir Kullanıcı';
  const title = `${collection.name} | ${creatorName} Koleksiyonu`;
  const description = collection.description ?? `${creatorName} tarafından oluşturulmuş makale ve forum konuları arşivi.`;
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? 'https://ideora.com.tr').replace(/\/$/, '');

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: `${appUrl}/koleksiyon/${collection.id}`,
      type: 'website',
      siteName: 'ideora',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
    alternates: {
      canonical: `${appUrl}/koleksiyon/${collection.id}`,
    },
  };
}

export const dynamic = 'force-dynamic';

export default async function KoleksiyonDetayPage({ params }: Props) {
  const data = await getCollectionData(params.id);

  if (!data) notFound();

  const { collection, ogeler } = data;
  const creatorName = collection.creator?.display_name ?? collection.creator?.username ?? 'Anonim';
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? 'https://ideora.com.tr').replace(/\/$/, '');

  // Google botlar için JSON-LD Yapısal Veri (CollectionPage / ItemList şeması)
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: collection.name,
    description: collection.description ?? undefined,
    url: `${appUrl}/koleksiyon/${collection.id}`,
    creator: {
      '@type': 'Person',
      name: creatorName,
      url: `${appUrl}/${collection.creator?.username}`,
    },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: ogeler.length,
      itemListElement: ogeler.map((oge: Record<string, any>, index: number) => ({
        '@type': 'ListItem',
        position: index + 1,
        url: oge.oge_tipi === 'article' 
          ? `${appUrl}/makale/${oge.details?.slug || oge.oge_id}`
          : oge.oge_tipi === 'video'
          ? `${appUrl}/#video-${oge.oge_id}`
          : oge.oge_tipi === 'project'
          ? `${appUrl}/projeler/${oge.details?.slug || oge.oge_id}`
          : `${appUrl}/forum/${oge.details?.slug || oge.oge_id}`,
        name: oge.details?.title || 'Koleksiyon Öğesi',
      })),
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        {/* Geri Dön */}
        <Link
          href={`/${collection.creator?.username}`}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-brand-primary transition-colors group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          {creatorName} Profiline Dön
        </Link>

        {/* Koleksiyon Üst Bilgisi */}
        <div className="p-6 sm:p-8 bg-card border border-border rounded-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-brand-primary to-brand-accent" />
          
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-brand-primary">
                <FolderHeart className="w-5 h-5" />
                <span className="text-xs font-bold uppercase tracking-widest">Kullanıcı Koleksiyonu</span>
              </div>
              <h1 className="text-3xl font-black tracking-tight" style={{ fontFamily: 'var(--font-display)' }}>
                {collection.name}
              </h1>
              {collection.description && (
                <p className="text-sm text-muted-foreground leading-relaxed max-w-2xl">{collection.description}</p>
              )}
            </div>

            {/* Oluşturan Kullanıcı */}
            <Link
              href={`/${collection.creator?.username}`}
              className="flex items-center gap-3 p-3 bg-secondary/40 rounded-xl hover:bg-secondary transition-colors"
            >
              {collection.creator?.avatar_url ? (
                <Image
                  src={collection.creator.avatar_url}
                  alt={creatorName}
                  width={36}
                  height={36}
                  className="rounded-full"
                />
              ) : (
                <div className="w-9 h-9 rounded-full bg-brand-primary/10 flex items-center justify-center border border-border">
                  <User className="w-4 h-4 text-brand-primary" />
                </div>
              )}
              <div className="text-left">
                <span className="block text-xs text-muted-foreground leading-none">Oluşturan:</span>
                <span className="text-xs font-bold text-foreground hover:text-brand-primary transition-colors">
                  {creatorName}
                </span>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-4 text-xs text-muted-foreground mt-6 pt-4 border-t border-border/40">
            <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" />{formatDate(collection.created_at)}</span>
            <span>•</span>
            <span>{ogeler.length} Öğe içeriyor</span>
          </div>
        </div>

        {/* Koleksiyon Öğeleri */}
        <div className="space-y-4">
          <h2 className="text-lg font-bold uppercase tracking-widest text-muted-foreground">Koleksiyon İçeriği</h2>
          
          {ogeler.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-10 bg-card border border-border rounded-xl">
              Bu koleksiyonda henüz hiç öğe bulunmuyor.
            </p>
          ) : (
            <div className="space-y-3">
              {ogeler.map((oge: Record<string, any>) => {
                const type = oge.oge_tipi || 'article';
                const isArticle = type === 'article';
                const isVideo = type === 'video';
                const isProject = type === 'project';

                let itemUrl = `/forum/${oge.details?.slug || oge.oge_id}`;
                let badgeLabel = 'Forum Konusu';
                let badgeColor = 'bg-blue-500/10 text-blue-400';
                let Icon = MessageSquare;

                if (isArticle) {
                  itemUrl = `/makale/${oge.details?.slug || oge.oge_id}`;
                  badgeLabel = 'Makale';
                  badgeColor = 'bg-brand-primary/10 text-brand-primary';
                  Icon = BookOpen;
                } else if (isVideo) {
                  itemUrl = `/#video-${oge.oge_id}`;
                  badgeLabel = 'Kampüs Video';
                  badgeColor = 'bg-rose-500/10 text-rose-400';
                  Icon = Video;
                } else if (isProject) {
                  itemUrl = `/projeler/${oge.details?.slug || oge.oge_id}`;
                  badgeLabel = 'Proje';
                  badgeColor = 'bg-amber-500/10 text-amber-400';
                  Icon = Rocket;
                }

                return (
                  <Link
                    key={oge.oge_id}
                    href={itemUrl}
                    className="flex items-center justify-between p-5 bg-card border border-border rounded-xl hover:border-brand-primary/30 transition-all duration-200 group"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className={`p-2.5 rounded-lg flex-shrink-0 ${badgeColor}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          {badgeLabel}
                        </span>
                        <h3 className="font-bold text-sm sm:text-base text-foreground group-hover:text-brand-primary transition-colors truncate mt-0.5 leading-snug">
                          {oge.details?.title}
                        </h3>
                      </div>
                    </div>

                    <div className="text-right text-xs text-muted-foreground hidden sm:block">
                      {oge.details?.author && (
                        <span>Yazar: @{oge.details.author.username}</span>
                      )}
                      {oge.details?.creator && (
                        <span>Açan: @{oge.details.creator.username}</span>
                      )}
                      <span className="block text-[10px]">{formatDate(oge.details?.created_at || oge.created_at)}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </>
  );
}


