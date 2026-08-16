'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { X, Send, Loader2, MessageSquare, Flag, Trash2 } from 'lucide-react';
import { useAuth } from '@/app/providers';
import { useModals } from '@/context/modal-context';

interface CommentItem {
  id: string;
  content: string;
  created_at: string;
  author: {
    id?: string;
    name: string;
    username: string;
    avatar_url?: string;
  };
}

interface VideoCommentsModalProps {
  isOpen: boolean;
  onClose: () => void;
  videoId: string;
  commentsCount: number;
  onCommentAdded?: () => void;
  onCommentDeleted?: () => void;
}

export const VideoCommentsModal: React.FC<VideoCommentsModalProps> = ({
  isOpen,
  onClose,
  videoId,
  commentsCount,
  onCommentAdded,
  onCommentDeleted,
}) => {
  const { isAuthenticated, firebaseUser, dbUser } = useAuth();
  const { openReportModal } = useModals();
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && videoId) {
      fetchComments();
    }
  }, [isOpen, videoId]);

  const fetchComments = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/video/${videoId}/comment`);
      if (res.ok) {
        const data = await res.json();
        setComments(data.comments || []);
      }
    } catch (err) {
      console.error('Fetch comments error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSendComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || submitting) return;

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`/api/video/${videoId}/comment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(firebaseUser?.idToken ? { Authorization: `Bearer ${firebaseUser.idToken}` } : {}),
        },
        body: JSON.stringify({ content: newComment.trim() }),
      });

      const data = await res.json();
      if (res.ok && data.comment) {
        setComments((prev) => [...prev, data.comment]);
        setNewComment('');
        if (onCommentAdded) onCommentAdded();
      } else {
        setError(data.error || 'Yorum eklenemedi.');
      }
    } catch (err) {
      setError('Bağlantı hatası.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!firebaseUser) return;
    if (!window.confirm('Bu yorumu silmek istediğinize emin misiniz?')) return;

    try {
      const res = await fetch(`/api/video/${videoId}/comment?commentId=${commentId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${firebaseUser.idToken}`,
        },
      });

      if (res.ok) {
        setComments((prev) => prev.filter((c) => c.id !== commentId));
        if (onCommentDeleted) onCommentDeleted();
      } else {
        const data = await res.json();
        setError(data.error || 'Yorum silinemedi.');
      }
    } catch (err) {
      console.error('Delete comment error:', err);
      setError('Yorum silinirken bağlantı hatası oluştu.');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      {/* Backdrop overlay */}
      <div className="fixed inset-0" onClick={onClose} />

      {/* Modal Card */}
      <div className="relative w-full max-w-lg bg-card text-card-foreground border border-border rounded-t-3xl sm:rounded-3xl shadow-2xl z-10 flex flex-col h-[75vh] max-h-[600px] overflow-hidden">
        {/* Top Header */}
        <div className="flex items-center justify-between p-4 border-b border-border/80 bg-card">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-primary" />
            <h3 className="font-bold text-sm text-foreground">
              Yorumlar ({comments.length > 0 ? comments.length : commentsCount})
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Comments List */}
        <div className="flex-1 p-4 overflow-y-auto space-y-4">
          {loading ? (
            <div className="flex flex-col items-center justify-center h-full gap-2 text-muted-foreground">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
              <p className="text-xs">Yorumlar yükleniyor...</p>
            </div>
          ) : comments.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-2 text-center p-6 text-muted-foreground">
              <MessageSquare className="w-8 h-8 opacity-40" />
              <p className="text-sm font-semibold text-foreground">Henüz yorum yapılmamış</p>
              <p className="text-xs">İlk yorumu sen yazarak sohbeti başlat!</p>
            </div>
          ) : (
            comments.map((comment) => {
              const isOwner = dbUser?.id === comment.author.id;
              const isAdminOrEditor = ['admin', 'editor'].includes(dbUser?.role || '');

              return (
                <div key={comment.id} className="flex gap-3 text-xs">
                  {comment.author.avatar_url ? (
                    <div className="relative w-8 h-8 rounded-full overflow-hidden flex-shrink-0 border border-border">
                      <Image
                        src={comment.author.avatar_url}
                        alt={comment.author.name}
                        fill
                        className="object-cover"
                      />
                    </div>
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-secondary text-foreground font-bold flex items-center justify-center flex-shrink-0 border border-border">
                      {comment.author.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="flex-1 min-w-0 bg-secondary/40 p-2.5 rounded-2xl border border-border/50">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-bold text-foreground">@{comment.author.username}</span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] text-muted-foreground">
                          {new Date(comment.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        {(isOwner || isAdminOrEditor) && (
                          <button
                            onClick={() => handleDeleteComment(comment.id)}
                            className="p-0.5 rounded hover:bg-secondary text-muted-foreground hover:text-destructive transition-colors"
                            title="Yorumu Sil"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                        {!isOwner && dbUser && (
                          <button
                            onClick={() => openReportModal('comment', comment.id)}
                            className="p-0.5 rounded hover:bg-secondary text-muted-foreground hover:text-destructive transition-colors"
                            title="Şikayet Et"
                          >
                            <Flag className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-foreground/90 leading-relaxed break-words">{comment.content}</p>
                  </div>
                </div>
              );
            })
          )}
        </div>


        {/* Bottom Input Area */}
        <div className="p-3 border-t border-border/80 bg-card">
          {error && <p className="text-[11px] text-destructive mb-2 px-1 font-semibold">{error}</p>}
          {isAuthenticated ? (
            <form onSubmit={handleSendComment} className="flex items-center gap-2">
              <input
                type="text"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Yorum ekle..."
                className="flex-1 bg-secondary/50 border border-border px-3.5 py-2.5 rounded-2xl text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary placeholder:text-muted-foreground"
              />
              <button
                type="submit"
                disabled={submitting || !newComment.trim()}
                className="p-2.5 rounded-2xl bg-primary text-primary-foreground font-bold hover:bg-primary/90 disabled:opacity-40 transition-all flex items-center justify-center"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </button>
            </form>
          ) : (
            <p className="text-xs text-center text-muted-foreground py-1">
              Yorum yazmak için lütfen giriş yapın.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
