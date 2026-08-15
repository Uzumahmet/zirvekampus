import type { Metadata } from 'next';
import { supabaseAdmin } from '@/lib/supabase/server';
import Link from 'next/link';
import { MessageSquare, Plus } from 'lucide-react';
import { formatRelativeTime } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Forum | ideora',
  description: 'ideora topluluğunun kampüs tartışma platformu. Merak ettiklerini sor, experiencesini paylaş, başkalarının sorularına cevap ver.',
};

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function ForumPage() {
  let topics: any[] | null = null;

  const { data, error } = await supabaseAdmin
    .from('forum_threads')
    .select(`
      *,
      creator:users!author_id(username, display_name)
    `)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error || !data) {
    console.error('[Forum Page Fetch Error]:', error);
    const { data: fbData } = await supabaseAdmin
      .from('forum_threads')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    topics = fbData || [];
  } else {
    topics = data;
  }

  if (topics && topics.length > 0) {
    const missingAuthorIds = Array.from(
      new Set(
        topics
          .filter((t) => !t.creator && t.author_id)
          .map((t) => t.author_id)
      )
    );
    if (missingAuthorIds.length > 0) {
      const { data: authors } = await supabaseAdmin
        .from('users')
        .select('id, username, display_name')
        .in('id', missingAuthorIds);
      if (authors) {
        const authorMap = new Map(authors.map((a: any) => [a.id, a]));
        topics = topics.map((t) => ({
          ...t,
          creator: t.creator || authorMap.get(t.author_id) || null,
        }));
      }
    }

    const topicIds = topics.map((t) => t.id);
    const { data: entries } = await supabaseAdmin
      .from('forum_entries')
      .select('topic_id')
      .in('topic_id', topicIds);

    const countsMap: Record<string, number> = {};
    if (entries) {
      entries.forEach((e: any) => {
        if (e.topic_id) {
          countsMap[e.topic_id] = (countsMap[e.topic_id] || 0) + 1;
        }
      });
    }

    topics = topics.map((t) => ({
      ...t,
      entry_count: countsMap[t.id] || 0,
    }));
  }

  return (
    <div>
      {/* ─── Hero Başlık (referans tasarım gibi) ─────────────── */}
      <div className="border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex items-center justify-between">
            {/* Sol: Büyük başlık */}
            <div>
              <h1
                className="text-5xl sm:text-6xl font-black leading-none mb-3"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Forum<span className="text-brand-primary">.</span>
              </h1>
              <p className="text-muted-foreground text-sm max-w-sm leading-relaxed">
                Merak ettiklerini sor, experiencesini paylaş, başkalarının sorularına cevap ver.
              </p>
            </div>

            {/* Sağ: CTA butonu */}
            <Link
              href="/forum/yeni"
              className="hidden sm:flex items-center gap-2 px-5 py-3 rounded-full bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all text-sm font-semibold hover:bg-brand-primary-hover transition-colors shadow-lg"
            >
              <Plus className="w-4 h-4" />
              Yeni Konu Aç
            </Link>
          </div>
        </div>
      </div>

      {/* ─── İçerik ───────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid lg:grid-cols-[1fr_280px] gap-8">

          {/* Forum Listesi */}
          <div>
            {/* Mobil CTA */}
            <div className="flex sm:hidden mb-5">
              <Link
                href="/forum/yeni"
                className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all text-sm font-semibold hover:bg-brand-primary-hover transition-colors w-full justify-center"
              >
                <Plus className="w-4 h-4" />
                Yeni Konu Aç
              </Link>
            </div>

            {!topics || topics.length === 0 ? (
              <div className="py-20 text-center text-muted-foreground bg-card border border-border rounded-2xl">
                <MessageSquare className="w-12 h-12 mx-auto mb-4 opacity-20" />
                <p className="font-medium">Henüz hiç konu bulunmuyor. İlk konuyu sen aç!</p>
              </div>
            ) : (
              <div className="bg-card border border-border rounded-2xl overflow-hidden">
                {topics.map((topic, index) => {
                  const entryCount = Array.isArray(topic.entry_count)
                    ? topic.entry_count[0]?.count ?? 0
                    : topic.entry_count ?? 0;

                  return (
                    <Link
                      key={topic.id}
                      href={`/forum/${topic.slug || topic.id}`}
                      className={`flex items-center justify-between px-5 py-4 transition-colors hover:bg-secondary/40 group ${
                        index !== 0 ? 'border-t border-border/50' : ''
                      }`}
                    >
                      <div className="flex-1 min-w-0">
                        <h2 className="text-sm font-medium text-foreground group-hover:text-brand-primary transition-colors truncate leading-relaxed">
                          {topic.title}
                        </h2>
                        <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                          {(topic.creator as { username?: string } | null)?.username && (
                            <span>@{(topic.creator as { username?: string } | null)?.username}</span>
                          )}
                          <span>{formatRelativeTime(topic.created_at)}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 ml-4 text-xs text-muted-foreground flex-shrink-0">
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>{entryCount}</span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* ─── Sağ Sidebar ────────────────────────────────── */}
          <aside className="hidden lg:flex flex-col gap-5">

            {/* Trend Konular */}
            <div className="bg-card border border-border rounded-2xl p-5">
              <h3
                className="font-bold text-base mb-4 flex items-center gap-2"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Trend Konular
              </h3>
              {!topics || topics.length === 0 ? (
                <p className="text-xs text-muted-foreground">Yükleniyor...</p>
              ) : (
                <div className="space-y-3">
                  {topics.slice(0, 4).map((topic) => (
                    <Link
                      key={topic.id}
                      href={`/forum/${topic.slug || topic.id}`}
                      className="block text-xs text-muted-foreground hover:text-brand-primary transition-colors leading-relaxed line-clamp-2"
                    >
                      {topic.title}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Forum Kuralları */}
            <div className="bg-card border border-border rounded-2xl p-5">
              <h3
                className="font-bold text-base mb-4"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                📋 Forum Kuralları
              </h3>
              <ol className="space-y-3">
                {[
                  'Saygılı ve yapıcı ol. Kişisel saldırı yok.',
                  'Konuyla alakalı içerik paylaş.',
                  'Spam ve reklam yasak.',
                  'Kişisel bilgi paylaşımında dikkatli ol.',
                  'Anonim paylaşım serbesttir.',
                ].map((rule, i) => (
                  <li key={i} className="flex gap-3 text-xs text-muted-foreground leading-relaxed">
                    <span className="text-brand-primary font-bold flex-shrink-0 w-4">{i + 1}</span>
                    <span>{rule}</span>
                  </li>
                ))}
              </ol>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
