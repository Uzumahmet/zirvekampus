'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Heart, MessageSquare, Send, Trash2, Loader2, User, Sparkles, Flag } from 'lucide-react';
import { useAuth } from '@/app/providers';
import { useToast } from '@/components/ui/toast';
import { useModals } from '@/context/modal-context';
import { formatDate } from '@/lib/utils';

interface ArticleInteractionsProps {
  articleId: string;
  initialLikesCount?: number;
}

interface CommentAuthor {
  id: string;
  username: string;
  display_name?: string | null;
  avatar_url?: string | null;
}

interface CommentItem {
  id: string;
  article_id: string;
  author_id: string;
  content: string;
  created_at: string;
  author?: CommentAuthor | null;
}

export default function ArticleInteractions({
  articleId,
  initialLikesCount = 0,
}: ArticleInteractionsProps) {
  const { firebaseUser, isAuthenticated, dbUser } = useAuth();
  const { toast } = useToast();
  const { openReportModal } = useModals();

  // Like state
  const [likesCount, setLikesCount] = useState<number>(initialLikesCount);
  const [isLiked, setIsLiked] = useState<boolean>(false);
  const [isLikeLoading, setIsLikeLoading] = useState<boolean>(false);

  // Comment state
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [isCommentsLoading, setIsCommentsLoading] = useState<boolean>(true);
  const [newCommentText, setNewCommentText] = useState<string>('');
  const [isSubmittingComment, setIsSubmittingComment] = useState<boolean>(false);

  // Fetch initial comments
  const fetchComments = useCallback(async () => {
    try {
      setIsCommentsLoading(true);
      const res = await fetch(`/api/article/comments?articleId=${articleId}`);
      if (res.ok) {
        const data = await res.json();
        setComments(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Yorum çekme hatası:', err);
    } finally {
      setIsCommentsLoading(false);
    }
  }, [articleId]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  // Handle Like Toggle
  const handleToggleLike = async () => {
    if (!isAuthenticated || !firebaseUser) {
      toast('Makaleyi beğenmek için lütfen giriş yapın.', 'info');
      return;
    }

    try {
      setIsLikeLoading(true);
      const token = firebaseUser.idToken;
      const res = await fetch(`/api/articles/${articleId}/like`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (res.ok) {
        const data = await res.json();
        setIsLiked(data.liked);
        setLikesCount(data.likes_count ?? (data.liked ? likesCount + 1 : Math.max(0, likesCount - 1)));
        toast(data.liked ? 'Makaleyi beğendiniz!' : 'Beğeni kaldırıldı.', 'success');
      } else {
        toast('Beğeni işlemi gerçekleştirilemedi.', 'error');
      }
    } catch (err) {
      console.error('Beğeni hatası:', err);
      toast('Bir sorun oluştu.', 'error');
    } finally {
      setIsLikeLoading(false);
    }
  };

  // Handle Add Comment
  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isAuthenticated || !firebaseUser) {
      toast('Yorum yazabilmek için lütfen giriş yapın.', 'info');
      return;
    }

    if (!newCommentText.trim()) {
      toast('Lütfen bir yorum yazın.', 'error');
      return;
    }

    try {
      setIsSubmittingComment(true);
      const token = firebaseUser.idToken;
      const res = await fetch('/api/article/comments', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          articleId,
          content: newCommentText.trim(),
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.comment) {
          setComments((prev) => [data.comment, ...prev]);
          setNewCommentText('');
          toast('Yorumunuz başarıyla eklendi!', 'success');
        }
      } else {
        const errJson = await res.json();
        toast(errJson.error || 'Yorum eklenemedi.', 'error');
      }
    } catch (err) {
      console.error('Yorum ekleme hatası:', err);
      toast('Yorum eklenirken hata oluştu.', 'error');
    } finally {
      setIsSubmittingComment(false);
    }
  };

  // Handle Delete Comment
  const handleDeleteComment = async (commentId: string) => {
    if (!firebaseUser) return;
    try {
      const token = firebaseUser.idToken;
      const res = await fetch(`/api/article/comments?id=${commentId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.ok) {
        setComments((prev) => prev.filter((c) => c.id !== commentId));
        toast('Yorum silindi.', 'success');
      } else {
        toast('Yorum silinemedi.', 'error');
      }
    } catch (err) {
      console.error('Yorum silme hatası:', err);
      toast('Bir hata oluştu.', 'error');
    }
  };

  return (
    <div className="mt-12 space-y-10 border-t border-border pt-8">
      {/* 1. BEĞENİ VE YORUM SAYISI AKSİYON ÇUBUĞU */}
      <div className="flex items-center justify-between bg-card border border-border p-4 rounded-2xl shadow-sm">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleToggleLike}
            disabled={isLikeLoading}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all border ${
              isLiked
                ? 'bg-red-500/10 text-red-500 border-red-500/30 ring-2 ring-red-500/20'
                : 'bg-secondary/60 text-foreground hover:bg-red-500/10 hover:text-red-500 border-border'
            }`}
          >
            <Heart className={`w-4 h-4 transition-transform ${isLiked ? 'fill-red-500 text-red-500 scale-110' : ''}`} />
            <span>{likesCount} Beğeni</span>
          </button>

          <span className="text-xs text-muted-foreground font-medium flex items-center gap-1.5 px-3 py-2 bg-secondary/30 rounded-xl border border-border/50">
            <MessageSquare className="w-3.5 h-3.5 text-brand-primary" />
            <span>{comments.length} Yorum</span>
          </span>
        </div>

        <span className="text-[11px] text-muted-foreground font-mono">ideora CMS</span>
      </div>

      {/* 2. YORUM YAPMA ALANI */}
      <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-4">
        <h3 className="text-base font-bold text-foreground flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-brand-primary" />
          Yorum Yap
        </h3>

        {isAuthenticated ? (
          <form onSubmit={handleAddComment} className="space-y-3">
            <div className="flex items-start gap-3">
              {dbUser?.avatar_url ? (
                <Image
                  src={dbUser.avatar_url}
                  alt={dbUser.display_name || dbUser.username || ''}
                  width={36}
                  height={36}
                  className="rounded-full border border-border mt-1"
                />
              ) : (
                <div className="w-9 h-9 rounded-full bg-brand-primary/20 text-brand-primary flex items-center justify-center font-bold text-sm mt-1">
                  {(dbUser?.display_name || dbUser?.username || 'U')[0].toUpperCase()}
                </div>
              )}
              <textarea
                value={newCommentText}
                onChange={(e) => setNewCommentText(e.target.value)}
                placeholder="Bu makale hakkında ne düşünüyorsunuz? Saygılı ve yapıcı yorumlar yazın..."
                rows={3}
                className="flex-1 p-3 bg-secondary/40 border border-border rounded-xl text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand-primary/40 transition-all resize-none"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSubmittingComment || !newCommentText.trim()}
                className="px-4 py-2 bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold rounded-xl flex items-center gap-2 transition-all disabled:opacity-50 shadow-sm"
              >
                {isSubmittingComment ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                <span>Yorumu Gönder</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="p-4 bg-secondary/50 rounded-xl border border-border text-center text-xs text-muted-foreground space-y-2">
            <p>Düşüncelerinizi paylaşmak ve tartışmaya katılmak için giriş yapın.</p>
            <Link
              href="/giris-yap"
              className="inline-block px-4 py-1.5 bg-brand-primary text-white font-bold rounded-lg hover:bg-brand-primary-hover transition-colors"
            >
              Giriş Yap
            </Link>
          </div>
        )}
      </div>

      {/* 3. YORUMLAR LİSTESİ */}
      <div className="space-y-4">
        <h4 className="text-sm font-bold text-foreground tracking-tight">
          Tüm Yorumlar ({comments.length})
        </h4>

        {isCommentsLoading ? (
          <div className="py-8 text-center text-muted-foreground">
            <Loader2 className="w-6 h-6 animate-spin text-brand-primary mx-auto mb-2" />
            <span className="text-xs">Yorumlar yükleniyor...</span>
          </div>
        ) : comments.length === 0 ? (
          <div className="p-8 text-center border border-dashed border-border rounded-2xl text-xs text-muted-foreground">
            <MessageSquare className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
            <p>Henüz yorum yapılmamış. İlk yorumu siz yazın!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {comments.map((c) => {
              const authorName = c.author?.display_name || c.author?.username || 'Kullanıcı';
              const canDelete =
                firebaseUser &&
                (c.author_id === firebaseUser.uid || (dbUser && ['admin', 'editor'].includes(dbUser.role)));

              return (
                <div
                  key={c.id}
                  className="p-4 bg-card border border-border/80 rounded-2xl flex items-start justify-between gap-3 shadow-sm hover:border-border transition-colors"
                >
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <Link href={`/${c.author?.username || ''}`} className="shrink-0">
                      {c.author?.avatar_url ? (
                        <Image
                          src={c.author.avatar_url}
                          alt={authorName}
                          width={34}
                          height={34}
                          className="rounded-full border border-border"
                        />
                      ) : (
                        <div className="w-8.5 h-8.5 rounded-full bg-brand-primary/10 text-brand-primary flex items-center justify-center font-bold text-xs">
                          {authorName[0].toUpperCase()}
                        </div>
                      )}
                    </Link>
                    <div className="space-y-1 flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Link
                          href={`/${c.author?.username || ''}`}
                          className="font-bold text-xs text-foreground hover:text-brand-primary transition-colors"
                        >
                          {authorName}
                        </Link>
                        {c.author?.username && (
                          <span className="text-[10px] text-muted-foreground">
                            @{c.author.username}
                          </span>
                        )}
                        <span className="text-[10px] text-muted-foreground">·</span>
                        <span className="text-[10px] text-muted-foreground">
                          {formatDate(c.created_at)}
                        </span>
                      </div>
                      <p className="text-xs text-foreground/90 leading-relaxed whitespace-pre-wrap break-words">
                        {c.content}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDeleteComment(c.id)}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-red-500 hover:bg-red-500/10 transition-colors"
                        title="Yorumu Sil"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {dbUser?.id !== c.author_id && dbUser && (
                      <button
                        type="button"
                        onClick={() => openReportModal('comment', c.id)}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-secondary transition-colors"
                        title="Şikayet Et"
                      >
                        <Flag className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
