'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Loader2,
  GraduationCap,
  X,
  FolderCode,
  BookOpen,
  Heart,
  Eye,
  MessageSquare,
  Users,
  User,
  Sparkles,
  Tag,
  Video,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useAuth } from '@/app/providers';
import { useTranslation } from '@/lib/i18n/LanguageContext';
import { useModals } from '@/context/modal-context';
import { useToast } from '@/components/ui/toast';
import { FeedVideo } from '@/components/video/feed-video';

const ERU_FAKULTELERI = [
  'Mühendislik Fakültesi',
  'Tıp Fakültesi',
  'Eczacılık Fakültesi',
  'Diş Hekimliği Fakültesi',
  'Mimarlık Fakültesi',
  'Fen Fakültesi',
  'Edebiyat Fakültesi',
  'İktisadi ve İdari Bilimler Fakültesi',
  'İlahiyat Fakültesi',
  'İletişim Fakültesi',
  'Hukuk Fakültesi',
  'Eğitim Fakültesi',
  'Sağlık Bilimleri Fakültesi',
  'Spor Bilimleri Fakültesi',
  'Turizm Fakültesi',
  'Veteriner Fakültesi',
  'Ziraat Fakültesi',
  'Havacılık ve Uzay Bilimleri Fakültesi',
];

const POPULER_ETIKETLER = [
  '#yapayzeka',
  '#yazılım',
  '#tasarım',
  '#teknofest',
  '#proje',
  '#mühendislik',
  '#kampüs',
  '#etkinlik',
];

type CategoryFilter = 'all' | 'project' | 'post' | 'article' | 'user' | 'club';

export default function KesfetListesi() {
  const { firebaseUser } = useAuth();
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { openPostDetail } = useModals();
  const { toast } = useToast();

  // State
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('all');
  const [seciliFakulte, setSeciliFakulte] = useState('');

  const [items, setItems] = useState<Record<string, any>[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);

  const [activeHeartPostId, setActiveHeartPostId] = useState<string | null>(null);
  const observerRef = useRef<HTMLDivElement | null>(null);

  // URL parametresi ile arama (ör. ?q=#yapayzeka)
  useEffect(() => {
    const urlQuery = searchParams.get('q');
    if (urlQuery) {
      setQuery(urlQuery);
    }
  }, [searchParams]);

  // Feed Verisi Çekme Fonksiyonu
  const fetchFeed = useCallback(
    async (targetPage: number, reset: boolean = false) => {
      if (isLoading) return;
      setIsLoading(true);

      try {
        const params = new URLSearchParams({
          page: targetPage.toString(),
          limit: '18',
          type: activeCategory,
        });

        if (query.trim()) params.set('q', query.trim());
        if (seciliFakulte) params.set('faculty', seciliFakulte);

        const res = await fetch(`/api/kesfet/feed?${params.toString()}`);
        if (!res.ok) throw new Error('API Hatası');

        const data = await res.json();

        setItems((prev) => (reset ? data.items || [] : [...prev, ...(data.items || [])]));
        setHasMore(data.hasMore);
        setPage(targetPage);
      } catch (err) {
        console.error('[Keşfet] Yükleme hatası:', err);
      } finally {
        setIsLoading(false);
        setIsInitialLoading(false);
      }
    },
    [activeCategory, query, seciliFakulte, isLoading]
  );

  // Kategori, arama veya fakülte değişince sıfırla ve yeniden yükle
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsInitialLoading(true);
      fetchFeed(1, true);
    }, 300);

    return () => clearTimeout(timer);
  }, [activeCategory, query, seciliFakulte]);

  // Infinite Scroll Observer
  useEffect(() => {
    if (!hasMore || isLoading) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          fetchFeed(page + 1, false);
        }
      },
      { threshold: 0.15 }
    );

    const currentObserverRef = observerRef.current;
    if (currentObserverRef) observer.observe(currentObserverRef);

    return () => {
      if (currentObserverRef) observer.unobserve(currentObserverRef);
    };
  }, [hasMore, isLoading, page, fetchFeed]);

  // Gönderi/Proje Beğeni İşleyicisi
  const handleLikeItem = async (itemId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!firebaseUser) {
      toast('Beğenmek için giriş yapmalısınız.', 'warning');
      return;
    }

    try {
      const res = await fetch('/api/projects/like', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${firebaseUser.idToken}`,
        },
        body: JSON.stringify({ projectId: itemId }),
      });

      if (res.ok) {
        const data = await res.json();
        setItems((prev) =>
          prev.map((item) => {
            if (item.id === itemId) {
              return {
                ...item,
                likes_count:
                  data.likes_count !== undefined
                    ? data.likes_count
                    : data.liked
                    ? (item.likes_count || 0) + 1
                    : Math.max(0, (item.likes_count || 0) - 1),
                liked_by_me: data.liked,
              };
            }
            return item;
          })
        );
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Bento Span sınıflarını hesaplama
  const getBentoSpanClass = (spanPattern: string) => {
    switch (spanPattern) {
      case '2x3':
        return 'col-span-1 md:col-span-2 row-span-2 md:row-span-3 min-h-[300px] md:min-h-[420px]';
      case '3x2':
        return 'col-span-1 md:col-span-3 row-span-1 md:row-span-2 min-h-[220px] md:min-h-[300px]';
      case '2x2':
        return 'col-span-1 md:col-span-2 row-span-2 min-h-[260px] md:min-h-[360px]';
      case '4x5':
        return 'col-span-1 md:col-span-2 row-span-2 md:row-span-3 min-h-[320px] md:min-h-[450px]';
      case '1x1':
      default:
        return 'col-span-1 row-span-1 min-h-[180px] md:min-h-[220px]';
    }
  };

  return (
    <div className="space-y-6">
      {/* ─── 1. SAYFA İÇİ CANLI ARAMA ÇUBUĞU ─────────────────────────────── */}
      <div className="relative max-w-3xl mx-auto">
        <div className="relative flex items-center">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-muted-foreground">
            <Search className="w-5 h-5 text-brand-primary" />
          </div>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Proje, gönderi, makale, öğrenci veya kulüp ara... (Ör: #yapayzeka, Erciyes Tıp)"
            className="w-full pl-12 pr-12 py-3.5 rounded-2xl border border-border/80 bg-card text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand-primary/40 focus:border-brand-primary shadow-sm transition-all duration-300 text-sm"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="absolute inset-y-0 right-3 flex items-center text-muted-foreground hover:text-foreground p-1 rounded-full hover:bg-secondary"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* ─── 2. SADE & TEK İKONLU KATEGORİ ÇİPLERİ (MINIMAL PILL FILTERS) ─── */}
      <div className="space-y-3">
        {/* Ana Kategori Çipleri - Çift logolar kaldırıldı, sadeleştirildi */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none justify-start md:justify-center px-1">
          <button
            onClick={() => setActiveCategory('all')}
            className={cn(
              'flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all duration-200 border',
              activeCategory === 'all'
                ? 'bg-brand-primary text-white border-brand-primary shadow-md shadow-brand-primary/20 scale-[1.02]'
                : 'bg-card text-muted-foreground border-border hover:border-brand-primary/40 hover:text-foreground'
            )}
          >
            <Sparkles className="w-4 h-4" />
            Tümü
          </button>

          <button
            onClick={() => setActiveCategory('project')}
            className={cn(
              'flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all duration-200 border',
              activeCategory === 'project'
                ? 'bg-emerald-500 text-white border-emerald-500 shadow-md shadow-emerald-500/20 scale-[1.02]'
                : 'bg-card text-muted-foreground border-border hover:border-emerald-500/40 hover:text-foreground'
            )}
          >
            <FolderCode className="w-4 h-4 text-emerald-400" />
            Projeler
          </button>

          <button
            onClick={() => setActiveCategory('post')}
            className={cn(
              'flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all duration-200 border',
              activeCategory === 'post'
                ? 'bg-brand-primary text-white border-brand-primary shadow-md shadow-brand-primary/20 scale-[1.02]'
                : 'bg-card text-muted-foreground border-border hover:border-brand-primary/40 hover:text-foreground'
            )}
          >
            <MessageSquare className="w-4 h-4 text-cyan-400" />
            Gönderiler
          </button>

          <button
            onClick={() => setActiveCategory('article')}
            className={cn(
              'flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all duration-200 border',
              activeCategory === 'article'
                ? 'bg-blue-500 text-white border-blue-500 shadow-md shadow-blue-500/20 scale-[1.02]'
                : 'bg-card text-muted-foreground border-border hover:border-blue-500/40 hover:text-foreground'
            )}
          >
            <BookOpen className="w-4 h-4 text-blue-400" />
            Makaleler
          </button>

          <button
            onClick={() => setActiveCategory('user')}
            className={cn(
              'flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all duration-200 border',
              activeCategory === 'user'
                ? 'bg-cyan-500 text-white border-cyan-500 shadow-md shadow-cyan-500/20 scale-[1.02]'
                : 'bg-card text-muted-foreground border-border hover:border-cyan-500/40 hover:text-foreground'
            )}
          >
            <User className="w-4 h-4 text-cyan-300" />
            Öğrenciler
          </button>

          <button
            onClick={() => setActiveCategory('club')}
            className={cn(
              'flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all duration-200 border',
              activeCategory === 'club'
                ? 'bg-purple-500 text-white border-purple-500 shadow-md shadow-purple-500/20 scale-[1.02]'
                : 'bg-card text-muted-foreground border-border hover:border-purple-500/40 hover:text-foreground'
            )}
          >
            <Users className="w-4 h-4 text-purple-400" />
            Kulüpler
          </button>
        </div>

        {/* Fakülte Filtresi Dropdown & Popüler Etiket Çipleri */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-secondary/30 p-2.5 rounded-2xl border border-border/50 max-w-5xl mx-auto">
          {/* Popüler Etiketler */}
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5 max-w-full md:max-w-2xl">
            <span className="text-[10px] font-bold uppercase text-muted-foreground flex items-center gap-1 pr-1">
              <Tag className="w-3 h-3 text-brand-primary" /> Trendler:
            </span>
            {POPULER_ETIKETLER.map((tag) => (
              <button
                key={tag}
                onClick={() => setQuery(tag)}
                className={cn(
                  'px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all whitespace-nowrap border',
                  query === tag
                    ? 'bg-brand-primary/20 text-brand-primary border-brand-primary/40'
                    : 'bg-card hover:bg-secondary text-muted-foreground hover:text-foreground border-border/50'
                )}
              >
                {tag}
              </button>
            ))}
          </div>

          {/* Fakülte Seçimi */}
          <div className="relative min-w-[200px] flex-shrink-0">
            <select
              value={seciliFakulte}
              onChange={(e) => setSeciliFakulte(e.target.value)}
              className="w-full pl-8 pr-8 py-1.5 rounded-xl border border-border bg-card text-foreground focus:outline-none focus:ring-1 focus:ring-brand-primary text-xs appearance-none cursor-pointer"
            >
              <option value="">{t('explore.allFaculties')}</option>
              {ERU_FAKULTELERI.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
            <GraduationCap className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            {seciliFakulte && (
              <button
                onClick={() => setSeciliFakulte('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ─── 3. INSTAGRAM & PINTEREST STİLİ BENTO GRID ───────────────────── */}
      {isInitialLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4 py-8">
          {Array.from({ length: 12 }).map((_, i) => (
            <div
              key={i}
              className={cn(
                'rounded-2xl bg-card border border-border/40 animate-pulse min-h-[200px]',
                i % 5 === 1 ? 'row-span-2 col-span-2 min-h-[360px]' : ''
              )}
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="text-center py-20 bg-card border border-border rounded-3xl p-8 space-y-3">
          <Sparkles className="w-10 h-10 mx-auto text-brand-primary opacity-40 animate-pulse" />
          <p className="font-bold text-base text-foreground">Aramanıza uygun bir içerik bulunamadı.</p>
          <p className="text-xs text-muted-foreground">
            Farklı anahtar kelimeler aramayı veya filtreleri temizlemeyi deneyin.
          </p>
          {(query || seciliFakulte || activeCategory !== 'all') && (
            <button
              onClick={() => {
                setQuery('');
                setSeciliFakulte('');
                setActiveCategory('all');
              }}
              className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-primary/10 text-brand-primary font-bold text-xs hover:bg-brand-primary/20 transition-all"
            >
              Filtreleri Sıfırla
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4 auto-rows-min">
          {items.map((item, idx) => {
            const spanClass = getBentoSpanClass(item.spanPattern || '1x1');

            // ── A. ÖĞRENCİ KARTI (user) ──
            if (item.itemType === 'user') {
              return (
                <div
                  key={`user-${item.id}-${idx}`}
                  className={cn(
                    'group relative rounded-2xl border border-border/60 bg-card p-4 flex flex-col justify-between hover:border-cyan-500/50 hover:shadow-lg transition-all duration-300',
                    spanClass
                  )}
                >
                  <div className="flex items-center gap-3">
                    <Link href={`/${item.username}`} className="relative flex-shrink-0">
                      {item.avatar_url ? (
                        <Image
                          src={item.avatar_url}
                          alt={item.display_name || item.username}
                          width={44}
                          height={44}
                          className="rounded-full border border-border object-cover"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-full bg-cyan-500/10 text-cyan-400 font-bold flex items-center justify-center border border-cyan-500/20 text-xs">
                          {(item.username || 'Ö').slice(0, 2).toUpperCase()}
                        </div>
                      )}
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link href={`/${item.username}`} className="font-bold text-xs truncate hover:text-cyan-400 block">
                        {item.display_name || item.username}
                      </Link>
                      <p className="text-[10px] text-muted-foreground truncate">@{item.username}</p>
                    </div>
                  </div>

                  <p className="text-[11px] text-muted-foreground line-clamp-2 my-2 italic">
                    {item.bio || `${item.faculty || 'ideora'} Öğrencisi`}
                  </p>

                  <Link
                    href={`/${item.username}`}
                    className="w-full py-1.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500 hover:text-white text-cyan-400 font-bold text-[11px] text-center transition-colors border border-cyan-500/20 flex items-center justify-center gap-1"
                  >
                    <User className="w-3 h-3" /> Profile Git
                  </Link>
                </div>
              );
            }

            // ── B. KULÜP KARTI (club) ──
            if (item.itemType === 'club') {
              return (
                <div
                  key={`club-${item.id}-${idx}`}
                  className={cn(
                    'group relative rounded-2xl border border-border/60 bg-card p-4 flex flex-col justify-between hover:border-purple-500/50 hover:shadow-lg transition-all duration-300',
                    spanClass
                  )}
                >
                  <div className="flex items-center gap-3">
                    {item.logo_url ? (
                      <Image
                        src={item.logo_url}
                        alt={item.name}
                        width={40}
                        height={40}
                        className="rounded-xl border border-border object-cover flex-shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-400 font-bold flex items-center justify-center border border-purple-500/20 text-xs flex-shrink-0">
                        {item.name?.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <h4 className="font-bold text-xs truncate group-hover:text-purple-400 transition-colors">
                        {item.name}
                      </h4>
                      <span className="text-[9px] font-semibold text-purple-400 uppercase tracking-wider flex items-center gap-1">
                        <Users className="w-2.5 h-2.5" /> Kulüp
                      </span>
                    </div>
                  </div>

                  <p className="text-[11px] text-muted-foreground line-clamp-2 my-2">
                    {item.vision || item.description || 'Erciyes Üniversitesi Öğrenci Kulübü'}
                  </p>

                  <Link
                    href={`/kulup/${item.slug || item.id}`}
                    className="w-full py-1.5 rounded-xl bg-purple-500/10 hover:bg-purple-500 hover:text-white text-purple-400 font-bold text-[11px] text-center transition-colors border border-purple-500/20 flex items-center justify-center gap-1"
                  >
                    <Users className="w-3 h-3" /> İncele
                  </Link>
                </div>
              );
            }

            // ── C. PROJE / GÖNDERİ / MAKALE KAROSU (Görsel & Video Odaklı Bento Grid) ──
            const isProject = item.itemType === 'project';
            const isArticle = item.itemType === 'article';
            const isPost = item.itemType === 'post';

            const mediaUrls: string[] = item.image_urls || [];
            const firstMedia = mediaUrls[0] || (isArticle ? item.cover_image : null);

            const isVideoMedia =
              item.isVideo ||
              (firstMedia &&
                (firstMedia.includes('.mp4') ||
                  firstMedia.includes('.webm') ||
                  firstMedia.includes('.mov') ||
                  firstMedia.includes('videos_')));

            const title = isPost ? item.description : item.title;
            const author = item.author;
            const isLiked = item.liked_by_me;

            return (
              <div
                key={`${item.itemType}-${item.id}-${idx}`}
                onClick={() => {
                  if (isPost) {
                    openPostDetail(item.id);
                  } else if (isProject) {
                    router.push(`/projeler/${item.id}`);
                  } else if (isArticle) {
                    router.push(`/makale/${item.slug}`);
                  }
                }}
                onDoubleClick={(e) => {
                  if (!isLiked) handleLikeItem(item.id, e);
                  setActiveHeartPostId(item.id);
                  setTimeout(() => {
                    setActiveHeartPostId((curr) => (curr === item.id ? null : curr));
                  }, 800);
                }}
                className={cn(
                  'group relative rounded-2xl overflow-hidden bg-secondary border border-border/50 hover:border-brand-primary/40 cursor-pointer shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-end select-none',
                  spanClass
                )}
              >
                {/* Medya (Görsel veya Sessiz Video) */}
                {firstMedia ? (
                  isVideoMedia ? (
                    <FeedVideo
                      src={firstMedia}
                      autoPlay
                      muted
                      loop
                      playsInline
                      className="w-full h-full object-cover absolute inset-0"
                    />
                  ) : (
                    <Image
                      src={firstMedia}
                      alt={title || 'Keşfet Görseli'}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  )
                ) : (
                  <div className="w-full h-full absolute inset-0 bg-gradient-to-br from-secondary via-background to-secondary/80 flex flex-col items-center justify-center p-4 text-center">
                    {isProject && <FolderCode className="w-8 h-8 text-emerald-400 mb-2 opacity-60" />}
                    {isArticle && <BookOpen className="w-8 h-8 text-blue-400 mb-2 opacity-60" />}
                    {isPost && <MessageSquare className="w-8 h-8 text-cyan-400 mb-2 opacity-60" />}
                    <p className="text-xs font-semibold text-muted-foreground line-clamp-4 italic">
                      "{title || 'Paylaşım'}"
                    </p>
                  </div>
                )}

                {/* Çift Tıklama Kalp Efekti */}
                <AnimatePresence>
                  {activeHeartPostId === item.id && (
                    <motion.div
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: [0, 1.3, 1], opacity: [0, 1, 0] }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.8, ease: 'easeOut' }}
                      className="absolute inset-0 flex items-center justify-center pointer-events-none z-20"
                    >
                      <Heart className="w-16 h-16 text-white fill-white drop-shadow-[0_4px_12px_rgba(0,0,0,0.4)]" />
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Sol Üst Kategori & Video Rozeti */}
                <div className="absolute top-2.5 left-2.5 z-10 flex items-center gap-1.5">
                  <span
                    className={cn(
                      'px-2 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider text-white shadow-md flex items-center gap-1 backdrop-blur-md',
                      isProject
                        ? 'bg-emerald-500/80 border border-emerald-400/40'
                        : isArticle
                        ? 'bg-blue-500/80 border border-blue-400/40'
                        : 'bg-brand-primary/80 border border-brand-primary/40'
                    )}
                  >
                    {isProject ? 'Proje' : isArticle ? 'Makale' : 'Gönderi'}
                  </span>
                  {isVideoMedia && (
                    <span className="p-1 rounded-lg bg-black/60 backdrop-blur-md text-white border border-white/20 shadow-md">
                      <Video className="w-3 h-3 text-cyan-300 animate-pulse" />
                    </span>
                  )}
                </div>

                {/* Alt Gradient Overlay & Detaylar (Hover'da belirir) */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent opacity-80 group-hover:opacity-100 transition-opacity duration-300 z-10 flex flex-col justify-end p-3 text-white">
                  <h4 className="font-bold text-xs md:text-sm line-clamp-2 leading-snug drop-shadow-sm mb-1.5">
                    {title}
                  </h4>

                  {/* Yazar ve Etkileşim Satırı */}
                  <div className="flex items-center justify-between border-t border-white/20 pt-2 text-[10px] text-white/90">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {author?.avatar_url ? (
                        <Image
                          src={author.avatar_url}
                          alt={author.username || 'yazar'}
                          width={18}
                          height={18}
                          className="rounded-full border border-white/30 object-cover flex-shrink-0"
                        />
                      ) : (
                        <div className="w-4 h-4 rounded-full bg-white/20 flex items-center justify-center text-[8px] font-bold uppercase flex-shrink-0">
                          {(author?.username || 'Ö').slice(0, 1)}
                        </div>
                      )}
                      <span className="truncate font-medium">@{author?.username || 'ogrenci'}</span>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0 font-bold">
                      <button
                        onClick={(e) => handleLikeItem(item.id, e)}
                        className="flex items-center gap-0.5 hover:text-red-400 transition-colors"
                      >
                        <Heart className={cn('w-3 h-3', isLiked && 'text-red-500 fill-current')} />
                        <span>{item.likes_count || 0}</span>
                      </button>
                      {isArticle && (
                        <span className="flex items-center gap-0.5">
                          <Eye className="w-3 h-3" />
                          {item.views_count || 0}
                        </span>
                      )}
                      {isPost && (
                        <span className="flex items-center gap-0.5">
                          <MessageSquare className="w-3 h-3" />
                          {item.comment_count || 0}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ─── 4. INFINITE SCROLL OBSERVER SENTINEL & LOADING SPINNER ───────── */}
      <div ref={observerRef} className="py-6 flex flex-col items-center justify-center gap-2">
        {isLoading && (
          <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground bg-card border border-border px-4 py-2 rounded-full shadow-sm">
            <Loader2 className="w-4 h-4 animate-spin text-brand-primary" />
            Daha fazla içerik yükleniyor...
          </div>
        )}
        {!hasMore && items.length > 0 && (
          <p className="text-xs text-muted-foreground font-medium">Tüm içerikleri keşfettiniz ✨</p>
        )}
      </div>
    </div>
  );
}
