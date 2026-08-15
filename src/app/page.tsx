'use client';

import { useState, useEffect, useTransition, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import { useAuth } from '@/app/providers';
import { useTranslation } from '@/lib/i18n/LanguageContext';
import { useSearchParams, useRouter } from 'next/navigation';

import ForumSidebar, { type ForumTopic } from '@/components/layout/sidebar-forum';
import FollowSuggestions from '@/components/shared/follow-suggestions';
import PostOptionsMenu from '@/components/shared/post-options-menu';
import {
  Flame,
  BookOpen,
  Heart,
  MessageSquare,
  Eye,
  Clock,
  FolderCode,
  Sparkles,
  Loader2,
  ArrowRight,
  User,
  Plus,
  Video,
  Compass,
  PenSquare,
  Bookmark,
  Share2,
  Repeat,
  Trash2,
  Image as ImageIcon,
  X,
  Users,
  MoreVertical,
  Send,
  Flag
} from 'lucide-react';
import { cn, formatRelativeTime, calculateReadingTime, formatVideoUrl, parseMediaUrls } from '@/lib/utils';
import type { MakaleWithAuthor, ProjeWithAuthor } from '@/types';

import type { KampüsSpotVideo } from '@/types/video';
import { HLSPlayer } from '@/components/video/hls-player';
import { FeedVideo } from '@/components/video/feed-video';
import { MainFeedVideoCard } from '@/components/video/main-feed-video-card';
import { omniFeedPrefetcher, FeedMediaItem } from '@/lib/omni-feed-prefetcher';
import { AdaptiveImage } from '@/components/shared/adaptive-image';
import PostDescription from '@/components/shared/post-description';
import { useModals } from '@/context/modal-context';
import { motion, AnimatePresence } from 'framer-motion';

const PostCreateForm = dynamic(() => import('@/components/shared/post-create-form'), {
  loading: () => (
    <div className="p-8 text-center flex flex-col items-center justify-center gap-2 text-sm text-muted-foreground min-h-[300px]">
      <Loader2 className="w-6 h-6 animate-spin text-brand-primary" />
      <span>Form Yükleniyor...</span>
    </div>
  ),
  ssr: false,
});

const ERU_FAKULTELERI = [
  'Mühendislik Fakültesi',
  'Tıp Fakültesi',
  'Diş Hekimliği Fakültesi',
  'Eczacılık Fakültesi',
  'Fen Fakültesi',
  'Edebiyat Fakültesi',
  'İktisadi ve İdari Bilimler Fakültesi',
  'İlahiyat Fakültesi',
  'İletişim Fakültesi',
  'Mimarlık Fakültesi',
  'Güzel Sanatlar Fakültesi',
  'Hukuk Fakültesi',
  'Eğitim Fakültesi',
  'Sağlık Bilimleri Fakültesi',
  'Spor Bilimleri Fakültesi',
  'Turizm Fakültesi',
  'Veteriner Fakültesi',
  'Ziraat Fakültesi',
  'Havacılık ve Uzay Bilimleri Fakültesi'
];

type FeedItem =
  | { type: 'article'; data: MakaleWithAuthor }
  | { type: 'project'; data: ProjeWithAuthor }
  | { type: 'post'; data: Record<string, any> }
  | { type: 'video'; data: KampüsSpotVideo };

const getItemKey = (item: FeedItem): string => {
  switch (item.type) {
    case 'project':
      return `proj-${item.data.id}`;
    case 'post':
      return `post-${item.data.id}`;
    case 'article':
      return `art-${item.data.id}`;
    case 'video':
      return `vid-${item.data.id}`;
  }
};

export default function HomePage() {
  const { dbUser, firebaseUser, isAuthenticated, isLoading } = useAuth();
  const { openPostDetail, openReportModal, showAlert } = useModals();
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();

  // Sync post updates and deletes from detail modal
  useEffect(() => {
    const handlePostUpdated = (e: Event) => {
      const { id, likes_count, comment_count, liked_by_me } = (e as CustomEvent).detail;
      setFeedItems((prev) =>
        prev.map((item) => {
          if (item.type === 'project' && item.data.id === id) {
            return {
              ...item,
              data: {
                ...item.data,
                likes_count: likes_count !== undefined ? likes_count : item.data.likes_count,
                comment_count: comment_count !== undefined ? comment_count : item.data.comment_count,
                liked_by_me: liked_by_me !== undefined ? liked_by_me : item.data.liked_by_me,
              },
            };
          }
          return item;
        })
      );
      
      if (id && liked_by_me !== undefined) {
        setLikedItems((prev) => ({
          ...prev,
          [id]: liked_by_me,
          [`proj-${id}`]: liked_by_me,
          [`post-${id}`]: liked_by_me,
          [`art-${id}`]: liked_by_me,
        }));
      }
    };

    const handlePostDeleted = (e: Event) => {
      const { id } = (e as CustomEvent).detail;
      setFeedItems((prev) => prev.filter((item) => item.type !== 'project' || item.data.id !== id));
    };

    window.addEventListener('post-updated', handlePostUpdated);
    window.addEventListener('post-deleted', handlePostDeleted);
    return () => {
      window.removeEventListener('post-updated', handlePostUpdated);
      window.removeEventListener('post-deleted', handlePostDeleted);
    };
  }, []);

  const [feedItems, setFeedItems] = useState<FeedItem[]>([]);
  const [visibleCount, setVisibleCount] = useState(20);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const [activeHeartPostId, setActiveHeartPostId] = useState<string | null>(null);
  const [forumTopics, setForumTopics] = useState<ForumTopic[]>([]);
  const [activeClubs, setActiveClubs] = useState<Record<string, any>[]>([]);
  const [hasError, setHasError] = useState(false);
  const [loading, setLoading] = useState(true);

  // Otomatik Infinite Scroll (Aşağı kaydırdıkça içeriklerin dinamik yüklenmesi)
  useEffect(() => {
    if (!loadMoreRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && visibleCount < feedItems.length) {
          setVisibleCount((prev) => Math.min(prev + 10, feedItems.length));
        }
      },
      { rootMargin: '400px' }
    );
    observer.observe(loadMoreRef.current);
    return () => observer.disconnect();
  }, [visibleCount, feedItems.length]);

  // Ekran aşağı kaydırıldıkça sıradaki 3 içeriğin görsellerini önceden indir
  useEffect(() => {
    if (feedItems.length === 0) return;
    const mediaItems: FeedMediaItem[] = feedItems.map((item) => {
      if (item.type === 'project') {
        return {
          id: item.data.id,
          type: 'project',
          imageUrls: item.data.image_urls,
          avatarUrl: item.data.author?.avatar_url,
        };
      }
      if (item.type === 'post') {
        return {
          id: item.data.id,
          type: 'post',
          imageUrls: item.data.image_urls || item.data.media_urls,
          avatarUrl: item.data.author?.avatar_url,
        };
      }
      if (item.type === 'video') {
        return {
          id: item.data.id,
          type: 'video',
          videoUrl: item.data.video_url,
          avatarUrl: item.data.author?.avatar_url,
        };
      }
      return {
        id: item.data.id,
        type: 'article',
        avatarUrl: item.data.author?.avatar_url,
      };
    });
    omniFeedPrefetcher.prefetchUpcomingItems(visibleCount - 1, mediaItems, 3);
  }, [visibleCount, feedItems]);

  // Likes & Saves state simulation for interactive feel
  const [likedItems, setLikedItems] = useState<Record<string, boolean>>({});
  const [savedItems, setSavedItems] = useState<Record<string, boolean>>({});

  // Inline yorumlar & 3 nokta menü eyaletleri
  const [activePostMenuId, setActivePostMenuId] = useState<string | null>(null);
  const [expandedCommentsPostId, setExpandedCommentsPostId] = useState<string | null>(null);
  const [postCommentsMap, setPostCommentsMap] = useState<Record<string, Record<string, any>[]>>({});
  const [loadingCommentsMap, setLoadingCommentsMap] = useState<Record<string, boolean>>({});
  const [commentInputsMap, setCommentInputsMap] = useState<Record<string, string>>({});
  const [submittingCommentMap, setSubmittingCommentMap] = useState<Record<string, boolean>>({});

  const toggleInlineComments = async (postId: string) => {
    if (expandedCommentsPostId === postId) {
      setExpandedCommentsPostId(null);
      return;
    }

    setExpandedCommentsPostId(postId);

    if (!postCommentsMap[postId]) {
      setLoadingCommentsMap((prev) => ({ ...prev, [postId]: true }));
      try {
        const res = await fetch(`/api/projects/${postId}`);
        if (res.ok) {
          const data = await res.json();
          const commentsList = Array.isArray(data.comments)
            ? data.comments
            : Array.isArray(data.project?.comments)
            ? data.project.comments
            : [];
          setPostCommentsMap((prev) => ({ ...prev, [postId]: commentsList }));
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingCommentsMap((prev) => ({ ...prev, [postId]: false }));
      }
    }
  };

  const handleInlineCommentSubmit = async (postId: string) => {
    const text = commentInputsMap[postId]?.trim();
    if (!text) return;
    if (!firebaseUser) {
      showAlert('Hata', 'Yorum yapabilmek için giriş yapmalısınız.');
      return;
    }

    setSubmittingCommentMap((prev) => ({ ...prev, [postId]: true }));
    try {
      const res = await fetch(`/api/projects/${postId}/comment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${firebaseUser.idToken}`,
        },
        body: JSON.stringify({ content: text }),
      });

      if (res.ok) {
        const data = await res.json();
        setPostCommentsMap((prev) => ({
          ...prev,
          [postId]: [data.comment, ...(prev[postId] || [])],
        }));
        setCommentInputsMap((prev) => ({ ...prev, [postId]: '' }));
        
        // Feed kartındaki yorum sayısını anında arttır
        setFeedItems((prev) =>
          prev.map((item) => {
            if (item.type === 'project' && item.data.id === postId) {
              return {
                ...item,
                data: {
                  ...item.data,
                  comment_count: ((item.data as unknown as Record<string, any>).comment_count ?? 0) + 1,
                },
              };
            }
            if (item.type === 'post' && item.data.id === postId) {
              return {
                ...item,
                data: {
                  ...item.data,
                  comment_count: ((item.data as Record<string, any>).comment_count ?? 0) + 1,
                },
              };
            }
            return item;
          })
        );
      } else {
        const data = await res.json();
        showAlert('Hata', data.error || 'Yorum gönderilemedi.');
      }
    } catch (err) {
      console.error(err);
      showAlert('Hata', 'Sunucu hatası oluştu.');
    } finally {
      setSubmittingCommentMap((prev) => ({ ...prev, [postId]: false }));
    }
  };

  // searchParams ile modal açma (URL üzerinden)
  useEffect(() => {
    if (isLoading || !isAuthenticated) return;
    
    if (searchParams.get('yeni_post') === 'true') {
      window.dispatchEvent(new CustomEvent('open-post-modal'));
      router.replace('/', { scroll: false });
    } else if (searchParams.get('yeni_proje') === 'true') {
      window.dispatchEvent(new CustomEvent('open-project-modal'));
      router.replace('/', { scroll: false });
    }
  }, [searchParams, isAuthenticated, isLoading, router]);

  // Global modal üzerinden oluşturulan yeni gönderi/proje/makaleyi akışa anında ekle
  useEffect(() => {
    const handlePostCreated = (e: CustomEvent) => {
      if (e.detail) {
        setFeedItems((prev) => [
          {
            type: 'post',
            data: {
              ...e.detail,
              author: e.detail.author || {
                id: dbUser?.id,
                username: dbUser?.username,
                display_name: dbUser?.display_name,
                avatar_url: dbUser?.avatar_url,
              },
            },
          },
          ...prev,
        ]);
      } else {
        fetchHomeData();
      }
    };

    const handleProjectCreated = (e: CustomEvent) => {
      if (e.detail) {
        setFeedItems((prev) => [
          {
            type: 'project',
            data: {
              ...e.detail,
              author: e.detail.author || {
                id: dbUser?.id,
                username: dbUser?.username,
                display_name: dbUser?.display_name,
                avatar_url: dbUser?.avatar_url,
              },
            },
          },
          ...prev,
        ]);
      } else {
        fetchHomeData();
      }
    };

    const handleArticleCreated = (e: CustomEvent) => {
      if (e.detail) {
        setFeedItems((prev) => [
          {
            type: 'article',
            data: {
              ...e.detail,
              author: e.detail.author || {
                id: dbUser?.id,
                username: dbUser?.username,
                display_name: dbUser?.display_name,
                avatar_url: dbUser?.avatar_url,
              },
            },
          },
          ...prev,
        ]);
      } else {
        fetchHomeData();
      }
    };

    window.addEventListener('post-created', handlePostCreated as EventListener);
    window.addEventListener('project-created', handleProjectCreated as EventListener);
    window.addEventListener('article-created', handleArticleCreated as EventListener);
    return () => {
      window.removeEventListener('post-created', handlePostCreated as EventListener);
      window.removeEventListener('project-created', handleProjectCreated as EventListener);
      window.removeEventListener('article-created', handleArticleCreated as EventListener);
    };
  }, [dbUser]);

  const fetchHomeData = async () => {
    try {
      setHasError(false);
      const headers: Record<string, string> = {};
      if (firebaseUser) {
        headers['Authorization'] = `Bearer ${firebaseUser.idToken}`;
      }

      const res = await fetch('/api/init-home', { headers });
      if (!res.ok) throw new Error('Sunucu hatası');

      const data = await res.json();

      const projectsData: ProjeWithAuthor[] = data.projects || [];
      const postsData: Record<string, any>[] = data.posts || [];
      const articlesData: MakaleWithAuthor[] = data.articles || [];
      const videosData: KampüsSpotVideo[] = data.videos || [];
      const forumData: ForumTopic[] = data.forumTopics || [];
      const clubsDataRaw: Record<string, any>[] = data.clubs || [];

      // Kulüpleri üye sayısına göre sıralayıp ilk 3'ünü al
      const clubsData = [...clubsDataRaw]
        .sort((a: Record<string, any>, b: Record<string, any>) => (b.member_count || 0) - (a.member_count || 0))
        .slice(0, 3);

      const combined: FeedItem[] = [
        ...projectsData.map((p) => ({ type: 'project' as const, data: p })),
        ...postsData.map((p) => ({ type: 'post' as const, data: p })),
        ...articlesData.map((a) => ({ type: 'article' as const, data: a })),
        ...videosData.map((v) => ({ type: 'video' as const, data: v })),
      ];

      combined.sort((a, b) => {
        return new Date(b.data.created_at).getTime() - new Date(a.data.created_at).getTime();
      });

      const initialLiked: Record<string, boolean> = {};
      combined.forEach((item) => {
        const key = getItemKey(item);
        if (item.type === 'video') {
          initialLiked[key] = Boolean((item.data as KampüsSpotVideo).is_liked_by_user);
        } else {
          initialLiked[key] = Boolean((item.data as Record<string, any>).liked_by_me);
        }
      });
      setLikedItems(initialLiked);

      setFeedItems(combined);
      setForumTopics(forumData);
      setActiveClubs(clubsData);

      // Omni-Feed Prefetching: İlk 3 gönderinin görsel ve video kaynaklarını arka planda prefetch et
      const mediaItems: FeedMediaItem[] = combined.map((item) => {
        if (item.type === 'project') {
          return {
            id: item.data.id,
            type: 'project',
            imageUrls: item.data.image_urls,
            avatarUrl: item.data.author?.avatar_url,
          };
        }
        if (item.type === 'post') {
          return {
            id: item.data.id,
            type: 'post',
            imageUrls: item.data.image_urls || item.data.media_urls,
            avatarUrl: item.data.author?.avatar_url,
          };
        }
        if (item.type === 'video') {
          return {
            id: item.data.id,
            type: 'video',
            videoUrl: item.data.video_url,
            avatarUrl: item.data.author?.avatar_url,
          };
        }
        return {
          id: item.data.id,
          type: 'article',
          avatarUrl: item.data.author?.avatar_url,
        };
      });
      omniFeedPrefetcher.prefetchUpcomingItems(-1, mediaItems, 3);
    } catch (e) {
      console.error('Anasayfa verileri çekilemedi:', e);
      setHasError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isLoading) return;
    fetchHomeData();

    // Sekmeye geri dönüldüğünde veya odaklanıldığında yenileri getir (kullanıcı gezerken üstten gönderi düşmesini önler)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchHomeData();
      }
    };
    window.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [firebaseUser?.uid, isLoading]);

  const handleLike = async (id: string) => {
    if (!isAuthenticated || !firebaseUser) {
      router.push('/giris-yap');
      return;
    }

    const rawId = id.replace(/^(proj-|post-|art-)/, '');
    const isCurrentlyLiked = likedItems[id] ?? false;

    // Optimistic UI update
    setLikedItems(prev => ({ ...prev, [id]: !isCurrentlyLiked }));
    setFeedItems(prev => prev.map(item => {
      if (getItemKey(item) === id) {
        const currentCount = (item.data as Record<string, any>).likes_count ?? 0;
        const newCount = !isCurrentlyLiked ? currentCount + 1 : Math.max(0, currentCount - 1);
        if (item.type === 'article') {
          return { ...item, data: { ...item.data, likes_count: newCount, liked_by_me: !isCurrentlyLiked } };
        }
        if (item.type === 'project') {
          return { ...item, data: { ...item.data, likes_count: newCount, liked_by_me: !isCurrentlyLiked } };
        }
        if (item.type === 'post') {
          return { ...item, data: { ...item.data, likes_count: newCount, liked_by_me: !isCurrentlyLiked } };
        }
        if (item.type === 'video') {
          return { ...item, data: { ...item.data, is_liked_by_user: !isCurrentlyLiked, likes_count: newCount } };
        }
      }
      return item;
    }));

    try {
      const isArticle = id.startsWith('art-');
      const targetEndpoint = isArticle ? `/api/articles/${rawId}/like` : `/api/projects/${rawId}/like`;
      const idToken = firebaseUser.idToken;
      const res = await fetch(targetEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
      });

      if (res.ok) {
        const data = await res.json();
        setLikedItems(prev => ({ ...prev, [id]: data.liked }));
        setFeedItems(prev => prev.map(item => {
          if (getItemKey(item) === id) {
            if (item.type === 'article') {
              return { ...item, data: { ...item.data, liked_by_me: data.liked, likes_count: data.likes_count } };
            }
            if (item.type === 'project') {
              return { ...item, data: { ...item.data, liked_by_me: data.liked, likes_count: data.likes_count } };
            }
            if (item.type === 'post') {
              return { ...item, data: { ...item.data, liked_by_me: data.liked, likes_count: data.likes_count } };
            }
            if (item.type === 'video') {
              return { ...item, data: { ...item.data, is_liked_by_user: data.liked, likes_count: data.likes_count } };
            }
          }
          return item;
        }));
      } else {
        // Revert on error
        setLikedItems(prev => ({ ...prev, [id]: isCurrentlyLiked }));
      }
    } catch {
      setLikedItems(prev => ({ ...prev, [id]: isCurrentlyLiked }));
    }
  };


  const handleSave = async (id: string) => {
    // Optimistic UI update
    setSavedItems(prev => ({ ...prev, [id]: !prev[id] }));

    // Only call the API for post saves (id starts with 'post-')
    if (!isAuthenticated || !firebaseUser || !id.startsWith('post-')) return;

    const gonderiId = id.replace('post-', '');
    try {
      const idToken = firebaseUser.idToken;
      const res = await fetch('/api/post/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ gonderiId }),
      });
      if (!res.ok) {
        // Revert on error
        setSavedItems(prev => ({ ...prev, [id]: !prev[id] }));
      }
    } catch {
      // Revert on error
      setSavedItems(prev => ({ ...prev, [id]: !prev[id] }));
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        
        {/* SOL KOLON: Profil Kartı & Hızlı Linkler - 3 Sütun */}
        <aside className="hidden xl:block xl:col-span-3 space-y-6 order-2 xl:order-1">
          {isAuthenticated && dbUser ? (
            <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm group">
              <div className="h-16 bg-gradient-to-r from-brand-primary/80 to-brand-primary-900 relative" />
              
              <div className="px-5 pb-5 relative flex flex-col items-center text-center -mt-8">
                <Link href={`/${dbUser.username}`} className="relative block w-16 h-16 rounded-full overflow-hidden border-2 border-card shadow-md">
                  {dbUser.avatar_url ? (
                    <Image src={dbUser.avatar_url} alt={dbUser.display_name ?? dbUser.username} fill sizes="64px" className="object-cover" />
                  ) : (
                    <div className="w-full h-full bg-secondary flex items-center justify-center font-bold text-lg uppercase">
                      {dbUser.username?.slice(0, 2)}
                    </div>
                  )}
                </Link>
                <h3 className="font-bold text-base text-foreground leading-tight mt-3">
                  {dbUser.display_name || dbUser.username}
                </h3>
                <p className="text-xs text-muted-foreground mt-1">@{dbUser.username}</p>
              </div>

              <div className="pt-2 px-5 pb-5">
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="text-center">
                    <p className="font-bold text-foreground">Proje</p>
                    <p className="text-[10px] font-semibold mt-0.5 truncate max-w-[80px]">
                      {(dbUser as { projeler_count?: number })?.projeler_count || 0}
                    </p>
                  </div>
                  <div className="w-px bg-border" />
                  <div className="text-center">
                    <p className="font-bold text-foreground">Fakülte</p>
                    <p className="text-[10px] font-semibold mt-0.5 truncate max-w-[80px]">
                      {dbUser.faculty || 'Belirtilmemiş'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-card border border-border rounded-2xl p-5 text-center shadow-sm space-y-4">
              <h3 className="font-bold text-sm">ideora'e Katıl</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Projelerini sergilemek, makaleler yayınlamak ve diğer öğrencilerle bağlantı kurmak için hemen kayıt ol.
              </p>
              <Link
                href="/kayit-ol"
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-semibold transition-all shadow-md shadow-brand-primary/10"
              >
                Kayıt Ol
              </Link>
            </div>
          )}

          {/* Hızlı Linkler */}
          <div className="bg-card border border-border rounded-2xl p-4 shadow-sm">
            <h3 className="font-bold text-xs text-muted-foreground uppercase tracking-wider mb-3 px-2">Keşfet</h3>
            <div className="space-y-1">
              <Link href="/projeler" className="flex items-center gap-2.5 px-2 py-2 rounded-xl text-xs text-muted-foreground hover:text-foreground hover:bg-secondary transition-all">
                <FolderCode className="w-4 h-4 text-emerald-500" /> Projeler
              </Link>
              <Link href="/makale" className="flex items-center gap-2.5 px-2 py-2 rounded-xl text-xs text-muted-foreground hover:text-foreground hover:bg-secondary transition-all">
                <BookOpen className="w-4 h-4 text-amber-500" /> Makale Akışı
              </Link>
              <Link href="/kesfet" className="flex items-center gap-2.5 px-2 py-2 rounded-xl text-xs text-muted-foreground hover:text-foreground hover:bg-secondary transition-all">
                <Compass className="w-4 h-4 text-emerald-500" /> Öğrenci Keşfet
              </Link>
              <Link href="/kulupler" className="flex items-center gap-2.5 px-2 py-2 rounded-xl text-xs text-muted-foreground hover:text-foreground hover:bg-secondary transition-all">
                <Users className="w-4 h-4 text-rose-500" /> Öğrenci Kulüpleri
              </Link>
              <Link href="/forum" className="flex items-center gap-2.5 px-2 py-2 rounded-xl text-xs text-muted-foreground hover:text-foreground hover:bg-secondary transition-all">
                <MessageSquare className="w-4 h-4 text-cyan-500" /> Kampüs Forumu
              </Link>
            </div>
          </div>
        </aside>

        {/* ORTA KOLON: Create Post + Feed - 6 Sütun */}
        <main className="col-span-12 xl:col-span-6 space-y-6 order-1 xl:order-2">
          
          {/* Paylaşma Kutusu */}
          <div className="bg-card border border-border rounded-2xl p-4 shadow-sm">
            <div className="flex items-center gap-3 mb-3">
              {(isAuthenticated && dbUser?.avatar_url) ? (
                <Image
                  src={dbUser.avatar_url}
                  alt={dbUser.display_name || 'Kullanıcı'}
                  width={40}
                  height={40}
                  className="w-10 h-10 rounded-full object-cover flex-shrink-0"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center flex-shrink-0">
                  <User className="w-5 h-5 text-muted-foreground" />
                </div>
              )}
              <button
                onClick={() => {
                  if (!isAuthenticated) { router.push('/giris-yap'); return; }
                  window.dispatchEvent(new CustomEvent('open-post-modal'));
                }}
                className="flex-1 text-left px-4 py-2.5 rounded-xl bg-secondary/60 hover:bg-secondary transition-colors text-sm text-muted-foreground"
              >
                Paylaşmak istediğin bir şey mi var?
              </button>
            </div>
            <div className="flex items-center gap-1 pt-1 border-t border-border/60">
              <button
                onClick={() => {
                  if (!isAuthenticated) { router.push('/giris-yap'); return; }
                  router.push('/forum/yeni');
                }}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl hover:bg-secondary transition-colors text-xs font-semibold text-muted-foreground hover:text-foreground"
              >
                <PenSquare className="w-3.5 h-3.5 text-blue-500" />
                <span>Tartışma Başlat</span>
              </button>
              <button
                onClick={() => {
                  if (!isAuthenticated) { router.push('/giris-yap'); return; }
                  window.dispatchEvent(new CustomEvent('open-post-modal'));
                }}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl hover:bg-secondary transition-colors text-xs font-semibold text-muted-foreground hover:text-foreground"
              >
                <ImageIcon className="w-3.5 h-3.5 text-amber-500" />
                <span>Gönderi Paylaş</span>
              </button>
              <button
                onClick={() => {
                  if (!isAuthenticated) { router.push('/giris-yap'); return; }
                  window.dispatchEvent(new CustomEvent('open-project-modal'));
                }}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl hover:bg-secondary transition-colors text-xs font-semibold text-muted-foreground hover:text-foreground"
              >
                <FolderCode className="w-3.5 h-3.5 text-emerald-500" />
                <span>Proje Ekle</span>
              </button>
            </div>
          </div>

          {/* Feed Listesi */}
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-8 h-8 animate-spin text-brand-primary" />
              <p className="text-xs text-muted-foreground font-medium">Akış yükleniyor...</p>
            </div>
          ) : hasError && feedItems.length === 0 ? (
            <div className="text-center py-20 border border-dashed border-border rounded-3xl">
              <p className="text-sm text-red-500 mb-3">İçerikler yüklenirken bir hata oluştu.</p>
              <button onClick={fetchHomeData} className="px-4 py-2 bg-brand-primary text-white rounded-lg text-sm font-medium hover:bg-brand-primary-hover transition-colors">Tekrar Dene</button>
            </div>
          ) : feedItems.length === 0 ? (
            <div className="text-center py-20 border border-dashed border-border rounded-3xl">
              <p className="text-sm text-muted-foreground">Henüz paylaşılan içerik yok.</p>
            </div>
          ) : (
            <>
              <div className="space-y-5">
              {feedItems.slice(0, visibleCount).map((item) => {
                if (item.type === 'video') {
                  return <MainFeedVideoCard key={`vid-${item.data.id}`} video={item.data} />;
                }

                const isProject = item.type === 'project';
                const isPost = item.type === 'post';
                
                if (isProject) {
                  const project = item.data;
                  const authorName = project.author?.display_name || project.author?.username || 'Öğrenci';
                  const projectImage = project.cover_image_url ||
                    (Array.isArray(project.image_urls) ? project.image_urls[0] : typeof project.image_urls === 'string' && (project.image_urls as string).startsWith('[') ? JSON.parse(project.image_urls as string)?.[0] : project.image_urls) ||
                    null;
                  const itemId = getItemKey(item);
                  const isLiked = likedItems[itemId];
                  const isSaved = savedItems[itemId];

                  return (
                    <article key={itemId} className="bg-card border border-border rounded-2xl overflow-hidden hover:border-border/80 transition-all duration-300 shadow-sm">
                      <div className="p-4 flex items-center justify-between">
                        <Link href={`/${project.author?.username}`} className="flex items-center gap-2.5 group">
                          {project.author?.avatar_url ? (
                            <div className="relative w-9 h-9 rounded-full overflow-hidden border border-border flex-shrink-0">
                              <Image src={project.author.avatar_url} alt={authorName} fill sizes="36px" className="object-cover" />
                            </div>
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center font-bold text-muted-foreground text-xs uppercase border border-border flex-shrink-0">
                              {authorName.slice(0, 2)}
                            </div>
                          )}
                          <div>
                            <p className="font-bold text-xs text-foreground group-hover:text-brand-primary transition-colors leading-tight">{authorName}</p>
                            <p className="text-[9px] text-muted-foreground flex items-center gap-1 mt-0.5">
                              <span>{project.faculty || 'Kampüs'}</span>
                              <span>•</span>
                              <span>{formatRelativeTime(project.created_at)}</span>
                            </p>
                          </div>
                        </Link>

                        <PostOptionsMenu
                          post={{ ...project, type: 'project' }}
                          isSaved={isSaved}
                          onBookmarkToggle={() => handleSave(itemId)}
                        />
                      </div>

                      <div className="px-4 pb-3">
                        <Link href={`/projeler/${project.id}`}>
                          <h3 className="font-bold text-base text-foreground hover:text-brand-primary transition-colors mb-1.5 leading-snug">{project.title}</h3>
                        </Link>
                        <p className="text-xs text-muted-foreground leading-normal line-clamp-3">{project.description}</p>
                      </div>

                      {projectImage && (
                        <Link href={`/projeler/${project.id}`} className="block relative aspect-[16/9] w-full bg-secondary overflow-hidden border-y border-border/50">
                          <AdaptiveImage src={projectImage} alt={project.title} fill sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw" className="object-cover hover:scale-[1.02] transition-transform duration-500" />
                        </Link>
                      )}

                      <div className="p-3.5 px-4 flex items-center justify-between text-xs text-muted-foreground bg-secondary/5">
                        <div className="flex items-center gap-4">
                          <button type="button" onClick={() => handleLike(itemId)} className={cn("flex items-center gap-1.5 hover:text-destructive transition-colors font-medium", isLiked && "text-destructive")}>
                            <Heart className={cn("w-4.5 h-4.5", isLiked && "fill-current")} />
                            <span>{project.likes_count ?? 0} Beğeni</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleInlineComments(project.id)}
                            className={cn("flex items-center gap-1.5 hover:text-foreground transition-colors font-medium cursor-pointer", expandedCommentsPostId === project.id && "text-brand-primary")}
                          >
                            <MessageSquare className="w-4.5 h-4.5" />
                            <span>{project.comment_count ?? 0} Yorum</span>
                          </button>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="flex items-center gap-1">
                            <Eye className="w-4 h-4" />
                            <span>{project.views_count} Görüntülenme</span>
                          </span>
                          <button type="button" onClick={() => handleSave(itemId)} className={cn("hover:text-foreground transition-colors", isSaved && "text-cyan-500")}>
                            <Bookmark className={cn("w-4 h-4", isSaved && "fill-current")} />
                          </button>
                        </div>
                      </div>

                      {/* Inline Yorumlar Alanı (Proje Kartları İçin) */}
                      <AnimatePresence>
                        {expandedCommentsPostId === project.id && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="p-4 border-t border-border/50 bg-secondary/15 space-y-3"
                          >
                            {/* Yorum Yapma Kutusu */}
                            <div className="flex gap-2 items-center">
                              <input
                                type="text"
                                placeholder="Projeye yorumunuzu yazın..."
                                value={commentInputsMap[project.id] || ''}
                                onChange={(e) => setCommentInputsMap(prev => ({ ...prev, [project.id]: e.target.value }))}
                                onKeyDown={(e) => { if (e.key === 'Enter') handleInlineCommentSubmit(project.id); }}
                                className="flex-1 px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand-primary/40"
                              />
                              <button
                                type="button"
                                disabled={submittingCommentMap[project.id] || !(commentInputsMap[project.id]?.trim())}
                                onClick={() => handleInlineCommentSubmit(project.id)}
                                className="px-3.5 py-2 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold transition-all disabled:opacity-50 flex items-center gap-1 shadow-xs cursor-pointer"
                              >
                                {submittingCommentMap[project.id] ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                                <span>Gönder</span>
                              </button>
                            </div>

                            {/* Yorumlar Listesi */}
                            {loadingCommentsMap[project.id] ? (
                              <div className="py-4 text-center"><Loader2 className="w-4 h-4 animate-spin text-brand-primary mx-auto" /></div>
                            ) : (postCommentsMap[project.id]?.length ?? 0) === 0 ? (
                              <p className="text-xs text-muted-foreground text-center py-2">Henüz projeye yorum yapılmamış. İlk yorumu sen yap!</p>
                            ) : (
                              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                                {postCommentsMap[project.id]?.map((comment: Record<string, any>) => {
                                  const commenterName = comment.author?.username || comment.author?.display_name || 'Öğrenci';
                                  const avatarUrl = comment.author?.avatar_url;

                                  return (
                                    <div key={comment.id} className="p-2.5 rounded-xl bg-card border border-border/60 text-xs flex items-start gap-2.5">
                                      <Link href={`/${comment.author?.username}`} className="flex-shrink-0">
                                        {avatarUrl ? (
                                          <div className="relative w-7 h-7 rounded-full overflow-hidden border border-border flex-shrink-0">
                                            <Image src={avatarUrl} alt={commenterName} fill sizes="28px" className="object-cover" />
                                          </div>
                                        ) : (
                                          <div className="w-7 h-7 rounded-full bg-secondary flex items-center justify-center font-bold text-muted-foreground uppercase text-[10px] border border-border flex-shrink-0">
                                            {commenterName.slice(0, 2)}
                                          </div>
                                        )}
                                      </Link>
                                      <div className="flex-1 min-w-0 space-y-0.5">
                                        <div className="flex items-center justify-between">
                                          <Link href={`/${comment.author?.username}`} className="font-bold text-foreground hover:text-brand-primary truncate">
                                            {commenterName}
                                          </Link>
                                          <div className="flex items-center gap-1.5 flex-shrink-0 ml-2">
                                            <span className="text-[10px] text-muted-foreground">{formatRelativeTime(comment.created_at)}</span>
                                            {dbUser?.id !== comment.author_id && dbUser && (
                                              <button
                                                type="button"
                                                onClick={() => openReportModal('comment', comment.id)}
                                                className="p-0.5 rounded hover:bg-secondary text-muted-foreground hover:text-destructive transition-colors"
                                                title="Şikayet Et"
                                              >
                                                <Flag className="w-2.5 h-2.5" />
                                              </button>
                                            )}
                                          </div>
                                        </div>
                                        <p className="text-foreground/90 leading-normal break-words">{comment.content}</p>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </article>
                  );
                }

                if (isPost) {
                  const post = item.data;
                  const authorName = post.author?.username ?? post.author?.display_name ?? 'Öğrenci';
                  const itemId = getItemKey(item);
                  const isLiked = likedItems[itemId];
                  const isSaved = savedItems[itemId];
                  const postImageUrls: string[] = parseMediaUrls(post.image_urls).length > 0
                    ? parseMediaUrls(post.image_urls)
                    : parseMediaUrls(post.media_urls);

                  return (
                    <article key={itemId} className="bg-card border border-border rounded-2xl overflow-hidden hover:border-border/80 transition-all duration-300 shadow-sm">
                      <div className="p-4 flex items-center justify-between">
                        <Link href={`/${post.author?.username}`} className="flex items-center gap-2.5 group">
                          {post.author?.avatar_url ? (
                            <div className="relative w-9 h-9 rounded-full overflow-hidden border border-border flex-shrink-0">
                              <Image src={post.author.avatar_url} alt={authorName} fill sizes="36px" className="object-cover" />
                            </div>
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center font-bold text-muted-foreground text-xs uppercase border border-border flex-shrink-0">
                              {authorName.slice(0, 2)}
                            </div>
                          )}
                          <div>
                            <p className="font-bold text-xs text-foreground group-hover:text-brand-primary transition-colors leading-tight">{authorName}</p>
                            <p className="text-[9px] text-muted-foreground flex items-center gap-1.5 mt-0.5">
                              {post.faculty === 'kulup_etkinlik' ? (
                                <span className="px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-500 font-bold border border-rose-500/20">
                                  🎪 Kulüp Etkinliği
                                </span>
                              ) : post.faculty === 'kulup_ilani' ? (
                                <span className="px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-500 font-bold border border-amber-500/20">
                                  📢 Kulüp İlanı
                                </span>
                              ) : post.faculty === 'proje_ilani' ? (
                                <span className="px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-500 font-bold border border-purple-500/20">
                                  🚀 Proje İlanı
                                </span>
                              ) : (
                                <span>{post.faculty && post.faculty !== 'gonderi' ? post.faculty : 'Kampüs Gönderisi'}</span>
                              )}
                              <span>•</span>
                              <span>{formatRelativeTime(post.created_at)}</span>
                            </p>
                          </div>
                        </Link>

                        {/* 3 Nokta Menü (Instagram Tarzı) */}
                        <PostOptionsMenu
                          post={({ ...post, type: 'post' } as unknown) as Parameters<typeof PostOptionsMenu>[0]['post']}
                          isSaved={isSaved}
                          onBookmarkToggle={() => handleSave(itemId)}
                        />
                      </div>

                      {postImageUrls && postImageUrls.length > 0 && (
                        <div className="px-4 pb-3">
                          {postImageUrls.length === 1 ? (
                            <div 
                              onClick={() => openPostDetail(post.id)}
                              onDoubleClick={() => {
                                if (!isLiked) {
                                  handleLike(itemId);
                                }
                                setActiveHeartPostId(post.id);
                                setTimeout(() => {
                                  setActiveHeartPostId(current => current === post.id ? null : current);
                                }, 800);
                              }}
                              className={cn(
                                "relative w-full overflow-hidden bg-secondary/10 rounded-xl border border-border/50 mx-auto flex items-center justify-center cursor-pointer select-none",
                                post.aspect_ratio === '1:1' ? "aspect-square max-h-[500px]" :
                                post.aspect_ratio === '3:4' ? "aspect-[3/4] max-h-[550px]" :
                                post.aspect_ratio === '4:5' ? "aspect-[4/5] max-h-[550px]" :
                                post.aspect_ratio === '9:16' ? "aspect-[9/16] max-h-[600px]" :
                                post.aspect_ratio === '4:3' ? "aspect-[4/3] max-h-[500px]" :
                                post.aspect_ratio === '16:9' ? "aspect-[16/9] max-h-[450px]" :
                                post.aspect_ratio === 'original' ? "h-auto max-h-[600px]" :
                                "aspect-square max-h-[500px]"
                              )}
                            >
                              {(() => {
                                const url = formatVideoUrl(postImageUrls[0]);
                                const isVid = url && (url.includes('.mp4') || url.includes('.webm') || url.includes('.mov') || url.includes('videos_'));
                                return isVid ? (
                                  <FeedVideo
                                    src={url}
                                    className="w-full h-full object-cover rounded-xl"
                                  />
                                ) : (
                                  <Image 
                                    src={url} 
                                    alt="Gönderi Görseli" 
                                    fill
                                    sizes="(max-width: 768px) 100vw, 680px"
                                    unoptimized={url?.includes('firebasestorage') || url?.includes('supabase') || url?.includes('r2')}
                                    onContextMenu={(e) => e.preventDefault()}
                                    className={cn(
                                      "w-full rounded-xl hover:scale-[1.01] transition-transform duration-500",
                                      post.aspect_ratio === 'original' ? "h-auto max-h-[600px] object-contain relative" : "h-full absolute inset-0 object-cover"
                                    )} 
                                  />
                                );
                              })()}
                              <AnimatePresence>
                                {activeHeartPostId === post.id && (
                                  <motion.div
                                    initial={{ scale: 0, opacity: 0 }}
                                    animate={{ scale: [0, 1.2, 1], opacity: [0, 1, 0] }}
                                    exit={{ opacity: 0 }}
                                    transition={{ duration: 0.8, ease: 'easeOut' }}
                                    className="absolute inset-0 flex items-center justify-center pointer-events-none z-10"
                                  >
                                    <Heart className="w-20 h-20 text-white fill-white drop-shadow-[0_4px_12px_rgba(0,0,0,0.3)]" />
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          ) : (
                            <div 
                              onClick={() => openPostDetail(post.id)}
                              className={cn(
                                "grid gap-1.5 rounded-xl overflow-hidden border border-border/50 cursor-pointer select-none",
                                postImageUrls.length === 2 ? "grid-cols-2 aspect-[16/10]" :
                                "grid-cols-3 aspect-[16/10]"
                              )}
                            >
                              {postImageUrls.map((url: string, idx: number) => {
                                const isVid = url && (url.includes('.mp4') || url.includes('.webm') || url.includes('.mov') || url.includes('videos_'));
                                return (
                                  <div key={idx} className="relative w-full h-full min-h-[200px] bg-secondary">
                                    {isVid ? (
                                      <FeedVideo
                                        src={url}
                                        className="w-full h-full object-cover absolute inset-0"
                                      />
                                    ) : (
                                      <Image 
                                        src={url} 
                                        alt="Gönderi Görseli" 
                                        fill
                                        sizes="(max-width: 768px) 50vw, 340px"
                                        unoptimized={url?.includes('firebasestorage') || url?.includes('supabase')}
                                        className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-500 absolute inset-0" 
                                      />
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}

                      <PostDescription description={post.description} />

                      <div className="p-3 px-4 flex items-center justify-between text-xs text-muted-foreground bg-secondary/5 border-t border-border/30">
                        <div className="flex items-center gap-4">
                          <button type="button" onClick={() => handleLike(itemId)} className={cn("flex items-center gap-1.5 hover:text-destructive transition-colors font-medium", isLiked && "text-destructive")}>
                            <Heart className={cn("w-4 h-4", isLiked && "fill-current")} />
                            <span>{post.likes_count ?? 0} Beğeni</span>
                          </button>
                          <button 
                            type="button" 
                            onClick={() => toggleInlineComments(post.id)} 
                            className={cn("flex items-center gap-1.5 hover:text-foreground transition-colors font-medium", expandedCommentsPostId === post.id && "text-brand-primary")}
                          >
                            <MessageSquare className="w-4 h-4" />
                            <span>{post.comment_count ?? 0} Yorum</span>
                          </button>
                        </div>
                        <button type="button" onClick={() => handleSave(itemId)} className={cn("hover:text-foreground transition-colors", isSaved && "text-cyan-500")}>
                          <Bookmark className={cn("w-4 h-4", isSaved && "fill-current")} />
                        </button>
                      </div>

                      {/* Inline Yorumlar Alanı */}
                      <AnimatePresence>
                        {expandedCommentsPostId === post.id && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="p-4 border-t border-border/50 bg-secondary/15 space-y-3"
                          >
                            {/* Yorum Yapma Kutusu */}
                            <div className="flex gap-2 items-center">
                              <input
                                type="text"
                                placeholder="Yorumunuzu yazın..."
                                value={commentInputsMap[post.id] || ''}
                                onChange={(e) => setCommentInputsMap(prev => ({ ...prev, [post.id]: e.target.value }))}
                                onKeyDown={(e) => { if (e.key === 'Enter') handleInlineCommentSubmit(post.id); }}
                                className="flex-1 px-3 py-2 text-xs rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-brand-primary/40"
                              />
                              <button
                                type="button"
                                disabled={submittingCommentMap[post.id] || !(commentInputsMap[post.id]?.trim())}
                                onClick={() => handleInlineCommentSubmit(post.id)}
                                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all text-xs font-bold hover:bg-brand-primary-hover disabled:opacity-50 flex items-center gap-1 transition-all shadow-xs"
                              >
                                {submittingCommentMap[post.id] ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                                <span>Gönder</span>
                              </button>
                            </div>

                            {/* Yorumlar Listesi */}
                            {loadingCommentsMap[post.id] ? (
                              <div className="py-4 text-center"><Loader2 className="w-4 h-4 animate-spin text-brand-primary mx-auto" /></div>
                            ) : (postCommentsMap[post.id]?.length ?? 0) === 0 ? (
                              <p className="text-xs text-muted-foreground text-center py-2">Henüz yorum yapılmamış. İlk yorumu sen yap!</p>
                            ) : (
                              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                                {postCommentsMap[post.id]?.map((comment: Record<string, any>) => {
                                  const commenterName = comment.author?.username || comment.author?.display_name || 'Öğrenci';
                                  const avatarUrl = comment.author?.avatar_url;

                                  return (
                                    <div key={comment.id} className="p-2.5 rounded-xl bg-card border border-border/60 text-xs flex items-start gap-2.5">
                                      <Link href={`/${comment.author?.username}`} className="flex-shrink-0">
                                        {avatarUrl ? (
                                          <div className="relative w-7 h-7 rounded-full overflow-hidden border border-border flex-shrink-0">
                                            <Image src={avatarUrl} alt={commenterName} fill sizes="28px" className="object-cover" />
                                          </div>
                                        ) : (
                                          <div className="w-7 h-7 rounded-full bg-secondary flex items-center justify-center font-bold text-muted-foreground uppercase text-[10px] border border-border flex-shrink-0">
                                            {commenterName.slice(0, 2)}
                                          </div>
                                        )}
                                      </Link>
                                      <div className="flex-1 min-w-0 space-y-0.5">
                                        <div className="flex items-center justify-between">
                                          <Link href={`/${comment.author?.username}`} className="font-bold text-foreground hover:text-brand-primary truncate">
                                            {commenterName}
                                          </Link>
                                          <div className="flex items-center gap-1.5 flex-shrink-0 ml-2">
                                            <span className="text-[10px] text-muted-foreground">{formatRelativeTime(comment.created_at)}</span>
                                            {dbUser?.id !== comment.author_id && dbUser && (
                                              <button
                                                type="button"
                                                onClick={() => openReportModal('comment', comment.id)}
                                                className="p-0.5 rounded hover:bg-secondary text-muted-foreground hover:text-destructive transition-colors"
                                                title="Şikayet Et"
                                              >
                                                <Flag className="w-2.5 h-2.5" />
                                              </button>
                                            )}
                                          </div>
                                        </div>
                                        <p className="text-foreground/90 leading-normal break-words">{comment.content}</p>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </article>
                  );
                }

                // Makale Kartı
                const article = item.data;
                const authorName = article.author?.display_name ?? article.author?.username ?? 'Yazar';
                const readingTime = calculateReadingTime(article.content);
                const itemId = getItemKey(item);
                const isLiked = likedItems[itemId];
                const isSaved = savedItems[itemId];

                return (
                  <article key={itemId} className="bg-card border border-border rounded-2xl overflow-hidden hover:border-border/80 transition-all duration-300 shadow-sm">
                    <div className="p-4 flex items-center justify-between">
                      <Link href={`/yazar/${article.author?.username}`} className="flex items-center gap-2.5 group">
                        {article.author?.avatar_url ? (
                          <div className="relative w-9 h-9 rounded-full overflow-hidden border border-border">
                            <Image src={article.author.avatar_url} alt={authorName} fill sizes="36px" className="object-cover" />
                          </div>
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center font-bold text-muted-foreground text-xs uppercase border border-border">
                            {authorName.slice(0, 2)}
                          </div>
                        )}
                        <div>
                          <p className="font-bold text-sm text-foreground group-hover:text-brand-primary transition-colors leading-tight">{authorName}</p>
                          <p className="text-[10px] text-muted-foreground flex items-center gap-1 mt-0.5">
                            <span>{formatRelativeTime(article.created_at)}</span>
                          </p>
                        </div>
                      </Link>
                      <span className="text-[10px] font-bold uppercase bg-amber-500/10 text-amber-500 border border-amber-500/20 px-2 py-0.5 rounded-md flex items-center gap-1">
                        <BookOpen className="w-3 h-3" /> Makale
                      </span>
                    </div>

                    <div className="px-4 pb-4 flex flex-col md:flex-row gap-4">
                      <div className="flex-1 min-w-0">
                        <Link href={`/makale/${article.slug}`}>
                          <h3 className="font-bold text-base text-foreground hover:text-brand-primary transition-colors mb-1.5 leading-snug">{article.title}</h3>
                        </Link>
                        <p className="text-xs text-muted-foreground leading-normal line-clamp-3">{article.summary || 'Makalenin devamını okumak için tıklayın.'}</p>
                      </div>
                      {article.cover_image_url && (
                        <Link href={`/makale/${article.slug}`} className="relative w-full md:w-36 aspect-[16/10] md:h-24 rounded-xl overflow-hidden bg-secondary flex-shrink-0">
                          <Image src={article.cover_image_url} alt={article.title} fill sizes="(max-width: 768px) 100vw, 150px" className="object-cover hover:scale-105 transition-transform duration-500" />
                        </Link>
                      )}
                    </div>

                    <div className="p-3.5 px-4 flex items-center justify-between text-xs text-muted-foreground bg-secondary/5 border-t border-border/30">
                      <div className="flex items-center gap-4">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {readingTime} dk okuma
                        </span>
                        <span className="flex items-center gap-1">
                          <Eye className="w-3.5 h-3.5" />
                          {article.views_count} Görüntülenme
                        </span>
                        <button type="button" onClick={() => handleLike(itemId)} className={cn("flex items-center gap-1 hover:text-destructive transition-colors", isLiked && "text-destructive")}>
                          <Heart className={cn("w-3.5 h-3.5", isLiked && "fill-current")} />
                        </button>
                        <button type="button" onClick={() => handleSave(itemId)} className={cn("hover:text-foreground transition-colors", isSaved && "text-cyan-500")}>
                          <Bookmark className={cn("w-3.5 h-3.5", isSaved && "fill-current")} />
                        </button>
                      </div>
                      <Link href={`/makale/${article.slug}`} className="flex items-center gap-1 text-xs text-brand-primary font-semibold hover:underline">
                        Daha fazla oku <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Pagination / Otomatik Akış Yükleme Sentinel */}
            {visibleCount < feedItems.length && (
              <div ref={loadMoreRef} className="mt-8 text-center pb-8 flex flex-col items-center justify-center gap-2">
                <Loader2 className="w-5 h-5 animate-spin text-brand-primary opacity-80" />
                <span className="text-xs text-muted-foreground font-medium">Daha fazla içerik yükleniyor...</span>
              </div>
            )}
            {visibleCount >= feedItems.length && feedItems.length > 0 && (
              <div className="mt-8 text-center pb-8 text-xs text-muted-foreground font-medium">
                ✨ Tüm gönderiler yüklendi
              </div>
            )}
          </>
          )}
        </main>

        {/* SAĞ KOLON: Öneriler & Forum sidebar - 3 Sütun */}
        <aside className="hidden xl:block xl:col-span-3 space-y-6 order-3">
          {isAuthenticated && <FollowSuggestions />}

          {/* Aktif Kulüpler Kartı */}
          {activeClubs.length > 0 && (
            <div className="p-5 bg-card border border-border rounded-2xl shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-border/60 pb-3">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-rose-500" />
                  <h3 className="font-bold text-sm text-foreground">Aktif Kulüpler</h3>
                </div>
                <Link href="/kulupler" className="text-[10px] font-bold text-brand-primary hover:underline">
                  Tümünü Gör
                </Link>
              </div>
              <div className="space-y-3.5">
                {activeClubs.map((club) => {
                  const hasLogo = !!club.logo_url;
                  return (
                    <Link
                      key={club.id}
                      href={`/kulup/${club.slug}`}
                      className="flex items-center justify-between group hover:opacity-95"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {hasLogo ? (
                          <div className="relative w-8 h-8 rounded-lg overflow-hidden border border-border flex-shrink-0">
                            <Image src={club.logo_url} alt={club.name} fill sizes="32px" className="object-cover" />
                          </div>
                        ) : (
                          <div className="w-8 h-8 rounded-lg bg-secondary border border-border flex items-center justify-center text-xs font-bold text-muted-foreground flex-shrink-0">
                            {club.name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-bold text-xs text-foreground group-hover:text-brand-primary transition-colors truncate">
                            {club.name}
                          </p>
                          <p className="text-[10px] text-muted-foreground mt-0.5 flex items-center gap-1">
                            <Users className="w-3 h-3 text-rose-500" /> {club.member_count} Üye
                          </p>
                        </div>
                      </div>
                      <span className="text-[9px] font-bold text-brand-primary bg-rose-500/10 px-2.5 py-1 rounded-full border border-rose-500/20 opacity-0 group-hover:opacity-100 transition-opacity">
                        Katıl
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          <div className="sticky top-20">
            <div className="p-5 bg-card border border-border rounded-2xl shadow-sm">
              <div className="flex items-center gap-2 mb-4 border-b border-border/60 pb-3">
                <BookOpen className="w-4 h-4 text-brand-primary" />
                <h3 className="font-bold text-sm text-foreground">{t('home.forumTitle')}</h3>
              </div>
              <ForumSidebar topics={forumTopics} compact />
            </div>
          </div>
        </aside>

      </div>
    </div>
  );
}
