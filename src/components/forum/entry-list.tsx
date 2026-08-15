'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import { formatRelativeTime } from '@/lib/utils';
import type { ForumEntryWithAuthor } from '@/types';
import { useAuth } from '@/app/providers';
import { useModals } from '@/context/modal-context';
import { Edit2, Trash2, Flag, Check, X, Loader2, Heart, Code, ExternalLink } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface EntryListProps {
  entries: ForumEntryWithAuthor[];
  onEntryUpdated?: (entryId: string, newContent: string) => void;
  onEntryDeleted?: (entryId: string) => void;
}

/**
 * Entry içeriğindeki Kod blokları, Bağlantılar, Mention'lar ve Biçimlendirmeleri render eder.
 */
function renderFormattedContent(text: string) {
  if (!text) return null;

  // 1. Çoklu satır kod blokları (```code```)
  const codeBlockRegex = /```(?:[a-zA-Z]*\n)?([\s\S]*?)```/g;
  const parts = [];
  let lastIndex = 0;
  let match;

  while ((match = codeBlockRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ type: 'text', content: text.substring(lastIndex, match.index) });
    }
    parts.push({ type: 'codeblock', content: match[1].trim() });
    lastIndex = codeBlockRegex.lastIndex;
  }
  if (lastIndex < text.length) {
    parts.push({ type: 'text', content: text.substring(lastIndex) });
  }

  return parts.map((part, pIdx) => {
    if (part.type === 'codeblock') {
      return (
        <div key={`cb-${pIdx}`} className="my-2.5 rounded-xl bg-black/80 border border-border/80 p-3.5 font-mono text-xs text-emerald-400 overflow-x-auto shadow-inner">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/10 text-[10px] text-muted-foreground uppercase font-sans font-bold">
            <span className="flex items-center gap-1"><Code className="w-3 h-3 text-emerald-400" /> Kod Bloğu</span>
          </div>
          <pre className="whitespace-pre overflow-x-auto">{part.content}</pre>
        </div>
      );
    }

    // Metin parçaları içinde inline formatlar: `@username`, `http(s)://...`, `code`, **bold**
    const lines = part.content.split('\n');
    return (
      <React.Fragment key={`txt-${pIdx}`}>
        {lines.map((line, lineIdx) => {
          // Satır içi regex eşleşmeleri (mentions, urls, inline code)
          const words = line.split(/(\s+)/);
          const formattedLine = words.map((word, wIdx) => {
            if (word.startsWith('@') && word.length > 1 && /^[a-zA-Z0-9_]+$/.test(word.slice(1))) {
              const username = word.slice(1);
              return (
                <Link
                  key={wIdx}
                  href={`/${username}`}
                  className="font-bold text-brand-primary hover:underline bg-brand-primary/10 px-1.5 py-0.5 rounded-md"
                >
                  {word}
                </Link>
              );
            }
            if (/^https?:\/\/[^\s]+$/.test(word)) {
              return (
                <a
                  key={wIdx}
                  href={word}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-brand-primary underline inline-flex items-center gap-0.5 hover:text-brand-primary-hover"
                >
                  {word.length > 35 ? `${word.slice(0, 32)}...` : word}
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              );
            }
            if (word.startsWith('`') && word.endsWith('`') && word.length > 2) {
              return (
                <code key={wIdx} className="bg-secondary px-1.5 py-0.5 rounded font-mono text-xs text-amber-500 border border-border">
                  {word.slice(1, -1)}
                </code>
              );
            }
            return word;
          });

          return (
            <React.Fragment key={lineIdx}>
              {formattedLine}
              {lineIdx < lines.length - 1 && <br />}
            </React.Fragment>
          );
        })}
      </React.Fragment>
    );
  });
}

export default function EntryList({ entries, onEntryUpdated, onEntryDeleted }: EntryListProps) {
  const { dbUser, firebaseUser, isAuthenticated } = useAuth();
  const { showConfirm, showAlert, openReportModal } = useModals();
  const router = useRouter();

  // Inline edit state
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Likes state
  const [likedEntries, setLikedEntries] = useState<Record<string, boolean>>({});
  const [likesCounts, setLikesCounts] = useState<Record<string, number>>({});

  const handleLikeEntry = async (entryId: string, currentCount: number) => {
    if (!isAuthenticated || !firebaseUser) {
      router.push('/giris-yap');
      return;
    }

    const isLikedCurrently = likedEntries[entryId] ?? false;
    const newLikedState = !isLikedCurrently;
    const newCount = newLikedState ? currentCount + 1 : Math.max(0, currentCount - 1);

    // Optimistic UI update
    setLikedEntries((prev) => ({ ...prev, [entryId]: newLikedState }));
    setLikesCounts((prev) => ({ ...prev, [entryId]: newCount }));

    try {
      const token = typeof (firebaseUser as any)?.getIdToken === 'function'
        ? await (firebaseUser as any).getIdToken()
        : (firebaseUser as any)?.idToken;
      const res = await fetch('/api/forum/entry/like', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ entryId }),
      });

      if (res.ok) {
        const data = await res.json();
        setLikedEntries((prev) => ({ ...prev, [entryId]: data.isLiked }));
        setLikesCounts((prev) => ({ ...prev, [entryId]: data.likesCount }));
      }
    } catch (err) {
      console.error(err);
      // Revert optimistic update on error
      setLikedEntries((prev) => ({ ...prev, [entryId]: isLikedCurrently }));
      setLikesCounts((prev) => ({ ...prev, [entryId]: currentCount }));
    }
  };

  const handleStartEdit = (id: string, content: string) => {
    setEditingEntryId(id);
    setEditContent(content);
  };

  const handleCancelEdit = () => {
    setEditingEntryId(null);
    setEditContent('');
  };

  const handleSaveEdit = async (entryId: string) => {
    if (!editContent.trim() || editContent.trim().length < 5) {
      showAlert('Hata', 'Entry en az 5 karakter olmalıdır.');
      return;
    }
    if (!firebaseUser) return;

    setIsSaving(true);
    try {
      const token = typeof (firebaseUser as any)?.getIdToken === 'function'
        ? await (firebaseUser as any).getIdToken()
        : (firebaseUser as any)?.idToken;
      const res = await fetch('/api/forum/entry', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          entryId,
          content: editContent.trim(),
        }),
      });

      if (res.ok) {
        setEditingEntryId(null);
        if (onEntryUpdated) {
          onEntryUpdated(entryId, editContent.trim());
        }
      } else {
        const data = await res.json();
        showAlert('Hata', data.error || 'Güncelleme başarısız.');
      }
    } catch (e) {
      console.error(e);
      showAlert('Hata', 'Sunucu hatası oluştu.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteEntry = (entryId: string) => {
    if (!firebaseUser) return;

    showConfirm(
      'Entry\'i Sil',
      'Bu entry\'i kalıcı olarak silmek istediğinizden emin misiniz?',
      async () => {
        try {
          const token = typeof (firebaseUser as any)?.getIdToken === 'function'
            ? await (firebaseUser as any).getIdToken()
            : (firebaseUser as any)?.idToken;
          const res = await fetch(`/api/forum/entry?entryId=${entryId}`, {
            method: 'DELETE',
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });

          if (res.ok) {
            if (onEntryDeleted) {
              onEntryDeleted(entryId);
            }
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

  if (entries.length === 0) {
    return (
      <div className="py-16 text-center text-muted-foreground">
        <p className="text-lg mb-1">Henüz entry yok.</p>
        <p className="text-sm">İlk entry'i sen yaz!</p>
      </div>
    );
  }

  return (
    <div className="space-y-0">
      {entries.map((entry, index) => {
        const isOwner = dbUser?.id === entry.author_id;
        const isAdminOrEditor = ['admin', 'editor'].includes(dbUser?.role || '');
        const isEditing = editingEntryId === entry.id;

        const isLiked = likedEntries[entry.id] ?? Boolean(entry.is_liked);
        const currentLikesCount = likesCounts[entry.id] ?? (entry.likes_count ?? 0);

        return (
          <motion.div
            key={entry.id}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-20px' }}
            transition={{ delay: Math.min(index * 0.04, 0.3), duration: 0.4 }}
            className="group py-5 border-b border-border/50 last:border-0"
          >
            <div className="flex gap-4">
              {/* Numara */}
              <span className="flex-shrink-0 text-xs text-muted-foreground/50 font-mono mt-1 w-6 text-right">
                {index + 1}
              </span>

              <div className="flex-1 min-w-0">
                {/* Entry Metni veya Düzenleme Modu */}
                {isEditing ? (
                  <div className="space-y-2">
                    <textarea
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      rows={3}
                      className="w-full px-3 py-2 bg-secondary border border-border text-sm rounded-xl focus:outline-none focus:border-brand-primary"
                    />
                    <div className="flex gap-2 justify-end">
                      <button
                        onClick={handleCancelEdit}
                        disabled={isSaving}
                        className="p-1 px-3 bg-secondary rounded-lg text-xs font-semibold flex items-center gap-1"
                      >
                        <X className="w-3 h-3" /> İptal
                      </button>
                      <button
                        onClick={() => handleSaveEdit(entry.id)}
                        disabled={isSaving}
                        className="p-1 px-3 bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all rounded-lg text-xs font-semibold flex items-center gap-1"
                      >
                        {isSaving ? (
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
                  <div className="text-sm leading-relaxed text-foreground/90 font-reading">
                    {renderFormattedContent(entry.content)}
                  </div>
                )}

                {/* Entry Meta & Aksiyonlar */}
                <div className="flex items-center justify-between mt-3">
                  <div className="flex items-center gap-2">
                    {entry.is_anonymous ? (
                      <span className="text-xs text-muted-foreground italic">anonim</span>
                    ) : entry.author ? (
                      <Link
                        href={`/${entry.author.username}`}
                        className="flex items-center gap-1.5 group/author"
                      >
                        {entry.author.avatar_url ? (
                          <Image
                            src={entry.author.avatar_url}
                            alt={entry.author.display_name ?? ''}
                            width={20}
                            height={20}
                            className="rounded-full"
                          />
                        ) : (
                          <div className="w-5 h-5 rounded-full bg-brand-primary/20 flex items-center justify-center">
                            <span className="text-[10px] font-bold text-brand-primary">
                              {(entry.author.display_name ?? 'A')[0].toUpperCase()}
                            </span>
                          </div>
                        )}
                        <span className="text-xs text-muted-foreground group-hover/author:text-brand-primary transition-colors">
                          {entry.author.username}
                        </span>
                      </Link>
                    ) : (
                      <span className="text-xs text-muted-foreground italic">silinmiş kullanıcı</span>
                    )}
                  </div>

                  <div className="flex items-center gap-3.5">
                    {/* Beğeni / Upvote Butonu */}
                    <button
                      type="button"
                      onClick={() => handleLikeEntry(entry.id, currentLikesCount)}
                      className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold transition-all ${
                        isLiked
                          ? 'text-rose-500 bg-rose-500/10 border border-rose-500/20'
                          : 'text-muted-foreground hover:text-foreground hover:bg-secondary border border-transparent'
                      }`}
                      title={isLiked ? 'Beğenmekten Vazgeç' : 'Beğen'}
                    >
                      <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-current' : ''}`} />
                      <span>{currentLikesCount}</span>
                    </button>

                    {/* Düzenle / Sil / Şikayet Aksiyon Butonları */}
                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      {isOwner && !isEditing && (
                        <>
                          <button
                            onClick={() => handleStartEdit(entry.id, entry.content)}
                            className="p-1 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
                            title="Düzenle"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => handleDeleteEntry(entry.id)}
                            className="p-1 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-all"
                            title="Sil"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </>
                      )}

                      {!isOwner && isAdminOrEditor && (
                        <button
                          onClick={() => handleDeleteEntry(entry.id)}
                          className="p-1 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-all"
                          title="Sil (Admin/Editör)"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}

                      {!isOwner && dbUser && (
                        <button
                          onClick={() => openReportModal('forum_entry', entry.id)}
                          className="p-1 rounded hover:bg-secondary text-muted-foreground hover:text-destructive transition-all"
                          title="Şikayet Et"
                        >
                          <Flag className="w-3 h-3" />
                        </button>
                      )}
                    </div>

                    <span className="text-xs text-muted-foreground/60">
                      {formatRelativeTime(entry.created_at)}
                      {entry.updated_at && entry.updated_at !== entry.created_at && (
                        <span className="text-[10px] italic ml-1">(düzenlendi)</span>
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
