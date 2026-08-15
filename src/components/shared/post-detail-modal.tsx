'use client';

import React, { useState, useEffect, FormEvent } from 'react';
import { useAuth } from '@/app/providers';
import { useTranslation } from '@/lib/i18n/LanguageContext';
import { useModals } from '@/context/modal-context';
import { Heart, MessageSquare, Eye, Send, Trash2, X, Loader2, Edit2, Flag, Check, Repeat, Bookmark, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import Image from 'next/image';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import MentionTextarea from '@/components/shared/mention-textarea';
import PostDescription from '@/components/shared/post-description';
import PostOptionsMenu from '@/components/shared/post-options-menu';
import { FeedVideo } from '@/components/video/feed-video';

export interface PostComment {
  id: string;
  content: string;
  author_id?: string;
  created_at?: string;
  author?: {
    id?: string;
    username?: string;
    display_name?: string;
    avatar_url?: string;
  };
}

export interface PostDetail {
  id: string;
  title?: string;
  description?: string;
  image_urls?: string[];
  comments?: PostComment[];
  comment_count?: number;
  likes_count?: number;
  views_count?: number;
  liked_by_me?: boolean;
  author?: {
    id?: string;
    username?: string;
    display_name?: string;
    avatar_url?: string;
  };
  [key: string]: unknown;
}

interface PostDetailModalProps {
  postId: string;
  onClose: () => void;
}

export default function PostDetailModal({ postId, onClose }: PostDetailModalProps) {
  const { firebaseUser, isAuthenticated, dbUser } = useAuth();
  const { t } = useTranslation();
  const { showConfirm, showAlert } = useModals();

  const [post, setPost] = useState<PostDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [commentContent, setCommentContent] = useState('');
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [showHeart, setShowHeart] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const { openReportModal } = useModals();

  // Post edit state
  const [isEditingPost, setIsEditingPost] = useState(false);
  const [editPostContent, setEditPostContent] = useState('');
  const [isSavingPost, setIsSavingPost] = useState(false);

  // Comment edit state
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editCommentContent, setEditCommentContent] = useState('');
  const [isSavingComment, setIsSavingComment] = useState(false);

  // Post save (bookmark) state
  const [isSaved, setIsSaved] = useState(false);
  const [isSavingBookmark, setIsSavingBookmark] = useState(false);

  // Arka plan scroll kilitlenmesi (Masaüstü/Mobil scroll fix)
  useEffect(() => {
    const originalBodyOverflow = document.body.style.overflow;
    const originalDocOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalBodyOverflow;
      document.documentElement.style.overflow = originalDocOverflow;
    };
  }, []);

  const handleStartEditPost = () => {
    if (!post) return;
    setEditPostContent(post.description || '');
    setIsEditingPost(true);
  };

  const handleCancelEditPost = () => {
    setIsEditingPost(false);
    setEditPostContent('');
  };

  const handleSavePost = async () => {
    if (!editPostContent.trim()) {
      showAlert('Hata', 'İçerik boş olamaz.');
      return;
    }
    if (!firebaseUser || !post) return;

    setIsSavingPost(true);
    try {
      const res = await fetch(`/api/projects/${postId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${firebaseUser.idToken}`
        },
        body: JSON.stringify({
          content: editPostContent.trim(),
          title: post.title, // Keep title same (needed for projects table check)
          description: editPostContent.trim()
        })
      });

      if (res.ok) {
        setIsEditingPost(false);
        setPost((prev) => prev ? { ...prev, description: editPostContent.trim() } : null);
        
        // Sync change back to feeds
        window.dispatchEvent(
          new CustomEvent('post-updated', {
            detail: {
              id: postId,
              description: editPostContent.trim()
            }
          })
        );
      } else {
        const data = await res.json();
        showAlert('Hata', data.error || 'Güncelleme başarısız.');
      }
    } catch (e) {
      console.error(e);
      showAlert('Hata', 'Sunucu hatası oluştu.');
    } finally {
      setIsSavingPost(false);
    }
  };

  const handleStartEditComment = (commentId: string, content: string) => {
    setEditingCommentId(commentId);
    setEditCommentContent(content);
  };

  const handleCancelEditComment = () => {
    setEditingCommentId(null);
    setEditCommentContent('');
  };

  const handleSaveComment = async (commentId: string) => {
    if (!editCommentContent.trim()) {
      showAlert('Hata', 'Yorum içeriği boş olamaz.');
      return;
    }
    if (!firebaseUser) return;

    setIsSavingComment(true);
    try {
      const res = await fetch(`/api/projects/${postId}/comment`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${firebaseUser.idToken}`
        },
        body: JSON.stringify({
          commentId,
          content: editCommentContent.trim()
        })
      });

      if (res.ok) {
        const data = await res.json();
        setEditingCommentId(null);
        setPost((prev) => {
          if (!prev) return null;
          return {
            ...prev,
            comments: (prev.comments || []).map((c) => 
              c.id === commentId ? data.comment : c
            )
          };
        });
      } else {
        const data = await res.json();
        showAlert('Hata', data.error || 'Güncelleme başarısız.');
      }
    } catch (e) {
      console.error(e);
      showAlert('Hata', 'Sunucu hatası oluştu.');
    } finally {
      setIsSavingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!firebaseUser) return;

    showConfirm(
      'Yorumu Sil',
      'Bu yorumu kalıcı olarak silmek istediğinizden emin misiniz?',
      async () => {
        try {
          const res = await fetch(`/api/projects/${postId}/comment?commentId=${commentId}`, {
            method: 'DELETE',
            headers: {
              Authorization: `Bearer ${firebaseUser.idToken}`
            }
          });

          if (res.ok) {
            setPost((prev) => {
              if (!prev) return null;
              const remaining = (prev.comments || []).filter((c) => c.id !== commentId);
              return {
                ...prev,
                comments: remaining,
                comment_count: remaining.length
              };
            });

            // Dispatch update event for comments
            window.dispatchEvent(
              new CustomEvent('post-updated', {
                detail: {
                  id: postId,
                  comment_count: (post?.comments?.length || 1) - 1,
                },
              })
            );
          } else {
            const data = await res.json();
            showAlert('Hata', data.error || 'Silme işlemi başarısız.');
          }
        } catch (e) {
          console.error(e);
          showAlert('Hata', 'Sunucu hatası oluştu.');
        }
      }
    );
  };

  // Fetch post details on load
  const fetchPostDetail = async () => {
    try {
      const headers: Record<string, string> = {};
      if (firebaseUser) {
        headers['Authorization'] = `Bearer ${firebaseUser.idToken}`;
      }
      const res = await fetch(`/api/projects/${postId}`, { headers });
      if (res.ok) {
        const data = await res.json();
        setPost(data);
      } else {
        onClose();
      }
    } catch (e) {
      console.error(e);
      onClose();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPostDetail();
  }, [postId, firebaseUser]);

  // Check save state when post is loaded
  useEffect(() => {
    if (!post || !isAuthenticated || !firebaseUser) return;
    const checkSaved = async () => {
      try {
        const res = await fetch(`/api/post/save?gonderiId=${postId}`, {
          headers: { Authorization: `Bearer ${firebaseUser.idToken}` }
        });
        if (res.ok) {
          const data = await res.json();
          setIsSaved(data.saved);
        }
      } catch {}
    };
    checkSaved();
  }, [post?.id, isAuthenticated, firebaseUser]);

  // Handle Save/Unsave
  const handleSaveBookmark = async () => {
    if (!isAuthenticated || !firebaseUser) {
      window.location.href = '/giris-yap';
      return;
    }
    if (isSavingBookmark) return;

    setIsSavingBookmark(true);
    // Optimistic update
    setIsSaved(prev => !prev);
    try {
      const res = await fetch('/api/post/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${firebaseUser.idToken}`,
        },
        body: JSON.stringify({ gonderiId: postId }),
      });
      if (!res.ok) {
        // Revert on error
        setIsSaved(prev => !prev);
      }
    } catch {
      setIsSaved(prev => !prev);
    } finally {
      setIsSavingBookmark(false);
    }
  };

  // Handle Like/Unlike
  const handleLike = async () => {
    if (!isAuthenticated || !firebaseUser || !post) {
      window.location.href = '/giris-yap';
      return;
    }

    try {
      const res = await fetch(`/api/projects/${postId}/like`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${firebaseUser.idToken}`,
        },
      });

      if (res.ok) {
        const data = await res.json();
        setPost((prev) =>
          prev
            ? {
                ...prev,
                liked_by_me: data.liked,
                likes_count: data.likes_count,
              }
            : null
        );

        // Sync change back to feeds
        window.dispatchEvent(
          new CustomEvent('post-updated', {
            detail: {
              id: postId,
              likes_count: data.likes_count,
              liked_by_me: data.liked,
            },
          })
        );
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Double Click Like Handler
  const handleImageDoubleClick = () => {
    if (post && !post.liked_by_me) {
      handleLike();
    }
    setShowHeart(true);
    setTimeout(() => setShowHeart(false), 800);
  };

  // Handle Comment Submission
  const handleCommentSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!commentContent.trim() || isSubmittingComment || !post || !firebaseUser) return;

    setIsSubmittingComment(true);
    try {
      const res = await fetch(`/api/projects/${postId}/comment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${firebaseUser.idToken}`,
        },
        body: JSON.stringify({ content: commentContent.trim() }),
      });

      if (res.ok) {
        const data = await res.json();
        
        // Refresh comments list local state
        setPost((prev) => {
          if (!prev) return null;
          const updatedComments = [...(prev.comments || []), data.comment];
          return {
            ...prev,
            comments: updatedComments,
            comment_count: updatedComments.length
          };
        });

        // Dispatch update event for comments
        window.dispatchEvent(
          new CustomEvent('post-updated', {
            detail: {
              id: postId,
              comment_count: (post.comments?.length || 0) + 1,
            },
          })
        );

        setCommentContent('');
      } else {
        const errData = await res.json();
        showAlert('Yorum Hatası', errData.error || 'Yorum eklenemedi.');
      }
    } catch (err) {
      console.error(err);
      showAlert('Yorum Hatası', 'Sunucu hatası oluştu.');
    } finally {
      setIsSubmittingComment(false);
    }
  };

  // Handle Delete Post/Project
  const handleDelete = () => {
    if (!post || !firebaseUser) return;
    const isPost = post.faculty === 'gonderi';
    const label = isPost ? 'gönderiyi' : 'projeyi';

    showConfirm(
      isPost ? 'Gönderiyi Sil' : 'Projeyi Sil',
      `Bu ${label} kalıcı olarak silmek istediğinizden emin misiniz?`,
      async () => {
        try {
          const res = await fetch(`/api/projects/${postId}`, {
            method: 'DELETE',
            headers: {
              Authorization: `Bearer ${firebaseUser.idToken}`,
            },
          });

          if (res.ok) {
            // Dispatch dynamic update for deleted item
            window.dispatchEvent(
              new CustomEvent('post-deleted', {
                detail: { id: postId },
              })
            );
            onClose();
          } else {
            showAlert('Hata', 'Silme işlemi gerçekleştirilemedi.');
          }
        } catch (err) {
          console.error(err);
          showAlert('Hata', 'Sunucu hatası oluştu.');
        }
      }
    );
  };

  const isPost = post?.faculty === 'gonderi';
  const authorName = post?.author?.username || post?.author?.display_name || 'Yazar';
  const initials = authorName.slice(0, 2).toUpperCase();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" data-lenis-prevent="true">
      {/* Backdrop */}
      <div onClick={onClose} className="absolute inset-0 bg-black/85 backdrop-blur-xs" />

      {/* Close button at top-right corner of screen */}
      <button
        onClick={onClose}
        className="absolute top-4 right-4 z-50 p-2 rounded-full bg-black/40 hover:bg-black/60 text-white transition-colors"
        title="Kapat"
      >
        <X className="w-5 h-5" />
      </button>

      {/* Main card */}
      <div className="relative w-full max-w-4xl bg-card rounded-3xl overflow-hidden shadow-2xl flex flex-col md:flex-row h-[90vh] md:h-[80vh] max-h-[750px] animate-in fade-in zoom-in-95 duration-200 border border-border">
        {loading ? (
          <div className="w-full h-full flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-brand-primary" />
            <p className="text-xs text-muted-foreground font-semibold">Gönderi yükleniyor...</p>
          </div>
        ) : !post ? (
          <div className="w-full h-full flex flex-col items-center justify-center text-center p-6">
            <p className="text-sm font-semibold text-muted-foreground">Gönderi bulunamadı veya silinmiş.</p>
            <button onClick={onClose} className="mt-4 px-4 py-2 bg-secondary rounded-xl text-xs font-bold">Kapat</button>
          </div>
        ) : (
          <>
            {/* LEFT SIDE: Image display */}
            {post.image_urls && post.image_urls.length > 0 ? (
              <div 
                onDoubleClick={handleImageDoubleClick}
                className="w-full md:w-[58%] h-[40%] md:h-full bg-black relative flex items-center justify-center border-b md:border-b-0 md:border-r border-border select-none cursor-pointer overflow-hidden group/media"
              >
                {(() => {
                  const url = post.image_urls[currentImageIndex] || post.image_urls[0];
                  const isVid = url && (url.includes('.mp4') || url.includes('.webm') || url.includes('.mov') || url.includes('videos_'));
                  return isVid ? (
                    <FeedVideo
                      key={url}
                      src={url}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <img
                      key={url}
                      src={url}
                      alt={post.title || authorName}
                      onContextMenu={(e) => e.preventDefault()}
                      className="w-full h-full object-contain transition-all duration-300"
                    />
                  );
                })()}

                {/* Multiple images navigation arrows */}
                {post.image_urls!.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setCurrentImageIndex((prev) => (prev > 0 ? prev - 1 : post.image_urls!.length - 1));
                      }}
                      className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/60 hover:bg-black/80 text-white transition-all opacity-80 hover:opacity-100 z-20"
                      title="Önceki Görsel"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setCurrentImageIndex((prev) => (prev < post.image_urls!.length - 1 ? prev + 1 : 0));
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/60 hover:bg-black/80 text-white transition-all opacity-80 hover:opacity-100 z-20"
                      title="Sonraki Görsel"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>

                    {/* Image indicator dots */}
                    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-20 bg-black/40 backdrop-blur-xs px-2.5 py-1 rounded-full">
                      {post.image_urls!.map((_: string, idx: number) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setCurrentImageIndex(idx);
                          }}
                          className={cn(
                            "w-1.5 h-1.5 rounded-full transition-all",
                            currentImageIndex === idx ? "bg-white w-3" : "bg-white/50 hover:bg-white/80"
                          )}
                        />
                      ))}
                    </div>
                  </>
                )}

                {/* Double click heart animation */}
                <AnimatePresence>
                  {showHeart && (
                    <motion.div
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: [0, 1.2, 1], opacity: [0, 1, 0] }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.8, ease: 'easeOut' }}
                      className="absolute inset-0 flex items-center justify-center pointer-events-none z-30"
                    >
                      <Heart className="w-24 h-24 text-white fill-white drop-shadow-[0_4px_16px_rgba(0,0,0,0.45)]" />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              // If there are no images, show a quote container or text area
              <div className="w-full md:w-[58%] h-[25%] md:h-full bg-gradient-to-br from-brand-primary/10 to-zinc-950 flex flex-col items-center justify-center p-6 text-center border-b md:border-b-0 md:border-r border-border select-none">
                <MessageSquare className="w-12 h-12 text-brand-primary/40 mb-3" />
                <p className="text-xs text-muted-foreground italic font-medium">Bu gönderide görsel bulunmuyor.</p>
              </div>
            )}

            {/* RIGHT SIDE: Details and comments */}
            <div className="w-full md:w-[42%] h-[60%] md:h-full flex flex-col justify-between bg-card min-h-0">
              
              {/* Top: Author header */}
              <div className="p-4 border-b border-border flex items-center justify-between gap-3">
                <Link href={`/${post.author?.username}`} className="flex items-center gap-2.5 group">
                  {post.author?.avatar_url ? (
                    <Image
                      src={post.author.avatar_url}
                      alt={authorName}
                      width={34}
                      height={34}
                      className="rounded-full border border-border object-cover"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center font-bold text-muted-foreground uppercase text-xs border border-border">
                      {initials}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-bold text-xs text-foreground group-hover:text-brand-primary transition-colors leading-tight truncate">
                      {authorName}
                    </p>
                    <p className="text-[9px] text-muted-foreground mt-0.5">
                      @{post.author?.username} • {isPost ? 'Gönderi' : 'Proje'}
                    </p>
                  </div>
                </Link>

                <div className="flex items-center gap-1.5">
                  {dbUser?.id === post.author_id && !isEditingPost && (
                    <button
                      onClick={handleStartEditPost}
                      className="p-1.5 rounded-lg border border-border hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
                      title="Düzenle"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {/* 3 Nokta Menü (Instagram Tarzı) */}
                  <PostOptionsMenu
                    post={post}
                    isSaved={isSaved}
                    onBookmarkToggle={handleSaveBookmark}
                    onDelete={handleDelete}
                  />
                </div>
              </div>

              {/* Middle: Scrollable content (Description + Comments) */}
              <div className="flex-1 overflow-y-auto min-h-0 divide-y divide-border/40">
                {/* Post description as the first "comment" */}
                <div className="p-4 space-y-1.5 bg-secondary/10">
                  {!isPost && (
                    <h2 className="text-sm font-black text-foreground mb-1 leading-snug">
                      {post.title}
                    </h2>
                  )}
                  {isEditingPost ? (
                    <div className="space-y-2 pt-1">
                      <textarea
                        value={editPostContent}
                        onChange={(e) => setEditPostContent(e.target.value)}
                        rows={4}
                        className="w-full px-3 py-2 bg-secondary border border-border text-xs rounded-xl focus:outline-none focus:border-brand-primary"
                      />
                      <div className="flex gap-2 justify-end">
                        <button
                          onClick={handleCancelEditPost}
                          disabled={isSavingPost}
                          className="p-1 px-3 bg-secondary rounded-lg text-[10px] font-bold flex items-center gap-1"
                        >
                          <X className="w-3 h-3" /> İptal
                        </button>
                        <button
                          onClick={handleSavePost}
                          disabled={isSavingPost}
                          className="p-1 px-3 bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all rounded-lg text-[10px] font-bold flex items-center gap-1"
                        >
                          {isSavingPost ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <>
                              <Check className="w-3 h-3" /> Kaydet
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs text-foreground leading-relaxed whitespace-pre-wrap break-words">
                      <PostDescription description={post.description || ''} maxChars={9999} />
                    </div>
                  )}
                </div>

                {/* Comments list */}
                <div className="p-4 space-y-4">
                  <h4 className="text-[10px] font-black uppercase tracking-wider text-muted-foreground mb-2">
                    Yorumlar ({post.comments?.length || 0})
                  </h4>

                  {!post.comments || post.comments.length === 0 ? (
                    <div className="py-12 text-center text-muted-foreground flex flex-col items-center justify-center">
                      <MessageSquare className="w-7 h-7 mb-2 opacity-25" />
                      <p className="text-[11px] font-semibold">Henüz yorum yapılmamış.</p>
                      <p className="text-[10px] text-muted-foreground/80 mt-0.5">İlk yorumu siz yazın!</p>
                    </div>
                  ) : (
                    <div className="space-y-3.5">
                      {post.comments.map((comment: PostComment) => {
                        const commenterName = comment.author?.username || comment.author?.display_name || 'Öğrenci';
                        const commenterInitials = commenterName.slice(0, 2).toUpperCase();

                        return (
                          <div key={comment.id} className="flex gap-2.5 items-start text-xs">
                            <Link href={`/${comment.author?.username}`} className="flex-shrink-0">
                              {comment.author?.avatar_url ? (
                                <Image
                                  src={comment.author.avatar_url}
                                  alt={commenterName}
                                  width={26}
                                  height={26}
                                  className="rounded-full border border-border object-cover"
                                />
                              ) : (
                                <div className="w-6.5 h-6.5 rounded-full bg-secondary flex items-center justify-center font-bold text-muted-foreground uppercase text-[9px] border border-border">
                                  {commenterInitials}
                                </div>
                              )}
                            </Link>
                            <div className="min-w-0 flex-1 leading-snug group/comment flex justify-between items-start gap-2">
                              <div className="flex-1 min-w-0">
                                <p className="text-[11px] font-bold text-foreground">
                                  <Link href={`/${comment.author?.username}`} className="hover:underline">
                                    @{comment.author?.username}
                                  </Link>
                                </p>
                                {editingCommentId === comment.id ? (
                                  <div className="space-y-1.5 mt-1">
                                    <textarea
                                      value={editCommentContent}
                                      onChange={(e) => setEditCommentContent(e.target.value)}
                                      rows={2}
                                      className="w-full px-2 py-1 bg-secondary border border-border text-[11px] rounded-lg focus:outline-none focus:border-brand-primary"
                                    />
                                    <div className="flex gap-1.5 justify-end">
                                      <button
                                        onClick={handleCancelEditComment}
                                        disabled={isSavingComment}
                                        className="p-1 px-2 bg-secondary rounded text-[9px] font-bold flex items-center gap-0.5"
                                      >
                                        <X className="w-2.5 h-2.5" /> İptal
                                      </button>
                                      <button
                                        onClick={() => handleSaveComment(comment.id)}
                                        disabled={isSavingComment}
                                        className="p-1 px-2 bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all rounded text-[9px] font-bold flex items-center gap-0.5"
                                      >
                                        {isSavingComment ? (
                                          <Loader2 className="w-2.5 h-2.5 animate-spin" />
                                        ) : (
                                          <>
                                            <Check className="w-2.5 h-2.5" /> Kaydet
                                          </>
                                        )}
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <p className="text-foreground/90 mt-0.5 break-words whitespace-pre-wrap text-[11px]">
                                    <PostDescription description={comment.content} maxChars={9999} />
                                  </p>
                                )}
                              </div>

                              {/* Comment Actions */}
                              {editingCommentId !== comment.id && (
                                <div className="flex items-center gap-1 opacity-0 group-hover/comment:opacity-100 transition-opacity">
                                  {dbUser?.id === comment.author_id && (
                                    <>
                                      <button
                                        onClick={() => handleStartEditComment(comment.id, comment.content)}
                                        className="p-0.5 rounded hover:bg-secondary text-muted-foreground hover:text-foreground"
                                        title="Düzenle"
                                      >
                                        <Edit2 className="w-2.5 h-2.5" />
                                      </button>
                                      <button
                                        onClick={() => handleDeleteComment(comment.id)}
                                        className="p-0.5 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
                                        title="Sil"
                                      >
                                        <Trash2 className="w-2.5 h-2.5" />
                                      </button>
                                    </>
                                  )}
                                  {dbUser?.id !== comment.author_id && ['admin', 'editor'].includes(dbUser?.role || '') && (
                                    <button
                                      onClick={() => handleDeleteComment(comment.id)}
                                      className="p-0.5 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
                                      title="Sil (Admin/Editör)"
                                    >
                                      <Trash2 className="w-2.5 h-2.5" />
                                    </button>
                                  )}
                                  {dbUser?.id !== comment.author_id && dbUser && (
                                    <button
                                      onClick={() => openReportModal('comment', comment.id)}
                                      className="p-0.5 rounded hover:bg-secondary text-muted-foreground hover:text-destructive"
                                      title="Şikayet Et"
                                    >
                                      <Flag className="w-2.5 h-2.5" />
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Bottom: Likes & Views + Add Comment form */}
              <div className="border-t border-border">
                {/* Stats row */}
                <div className="p-3 px-4 flex items-center justify-between text-[11px] text-muted-foreground bg-secondary/5 border-b border-border/30">
                  <div className="flex items-center gap-4">
                    <button
                      onClick={handleLike}
                      className={cn(
                        'flex items-center gap-1 hover:text-destructive transition-colors font-bold',
                        post.liked_by_me && 'text-destructive'
                      )}
                    >
                      <Heart className={cn('w-4 h-4', post.liked_by_me && 'fill-current')} />
                      <span>{post.likes_count} Beğeni</span>
                    </button>
                    <span className="flex items-center gap-1 select-none">
                      <Eye className="w-4 h-4 text-muted-foreground/75" />
                      <span>{post.views_count || 0} Görüntülenme</span>
                    </span>
                  </div>
                  <button
                    onClick={handleSaveBookmark}
                    disabled={isSavingBookmark}
                    title={isSaved ? 'Kaydı kaldır' : 'Kaydet'}
                    className={cn(
                      'flex items-center gap-1 hover:text-cyan-400 transition-colors font-bold',
                      isSaved && 'text-cyan-500',
                      isSavingBookmark && 'opacity-50 cursor-wait'
                    )}
                  >
                    <Bookmark className={cn('w-4 h-4', isSaved && 'fill-current')} />
                  </button>
                </div>

                {/* Comment input form */}
                <div className="p-3 bg-card">
                  {isAuthenticated ? (
                    <form onSubmit={handleCommentSubmit} className="relative">
                      <div className="relative flex items-center">
                        <MentionTextarea
                          as="input"
                          type="text"
                          placeholder={t('projects.writeComment')}
                          value={commentContent}
                          onChange={(e) => setCommentContent(e.target.value)}
                          className="w-full pl-3 pr-10 py-2.5 rounded-xl bg-secondary border border-border text-[11px] focus:outline-none focus:border-brand-primary"
                        />
                        <button
                          type="submit"
                          disabled={!commentContent.trim() || isSubmittingComment}
                          className="absolute right-2 p-1.5 rounded-lg text-brand-primary hover:bg-secondary/80 transition-colors disabled:opacity-30 disabled:hover:bg-transparent"
                        >
                          {isSubmittingComment ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Send className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="text-center py-1.5 bg-secondary/30 border border-border rounded-xl">
                      <Link href="/giris-yap" className="text-[10px] text-brand-primary hover:underline font-extrabold uppercase">
                        Yorum yapmak için giriş yapın
                      </Link>
                    </div>
                  )}
                </div>
              </div>

            </div>
          </>
        )}
      </div>
    </div>
  );
}
