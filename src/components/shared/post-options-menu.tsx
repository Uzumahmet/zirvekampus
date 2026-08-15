'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  MoreHorizontal,
  Flag,
  UserX,
  UserPlus,
  Bookmark,
  Info,
  ExternalLink,
  Share2,
  Copy,
  Code2,
  Trash2,
  Github,
  FolderCode,
} from 'lucide-react';
import { useAuth } from '@/app/providers';
import { useToast } from '@/components/ui/toast';
import { useModals } from '@/context/modal-context';
import AboutAccountModal from './about-account-modal';

interface PostOptionsMenuProps {
  post: {
    id: string;
    author?: {
      id?: string;
      username?: string;
      display_name?: string | null;
      avatar_url?: string | null;
      created_at?: string;
      location?: string | null;
      verified_at?: string;
      is_verified?: boolean;
      role?: string;
      unvan?: string | null;
      fakulte?: string | null;
    } | null;
    title?: string;
    description?: string;
    slug?: string;
    type?: string;
    github_url?: string | null;
  };
  isFollowingAuthor?: boolean;
  onFollowToggle?: () => void;
  isSaved?: boolean;
  onBookmarkToggle?: () => void;
  onDelete?: () => void;
  customPostUrl?: string;
}

export default function PostOptionsMenu({
  post,
  isFollowingAuthor = false,
  onFollowToggle,
  isSaved = false,
  onBookmarkToggle,
  onDelete,
  customPostUrl,
}: PostOptionsMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const { dbUser, firebaseUser } = useAuth();
  const { toast } = useToast();
  const { openReportModal, openPostDetail } = useModals();

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const isProject = post.type === 'project' || (post.github_url !== undefined && post.github_url !== null);
  const isArticle = post.type === 'article' || post.type === 'makale';
  const isPost = !isProject && !isArticle;

  let path = '';
  if (isProject) {
    path = `/projeler/${post.id}`;
  } else if (isArticle) {
    path = `/makale/${post.slug || post.id}`;
  } else {
    path = `/gonderi/${post.id}`;
  }

  const postUrl =
    customPostUrl ||
    (typeof window !== 'undefined'
      ? `${window.location.origin}${path}`
      : path);

  // 1. Şikayet Et
  const handleReport = () => {
    setIsOpen(false);
    openReportModal(isProject ? 'project' : isArticle ? 'article' : 'gonderi', post.id);
  };

  // 2. Takibi Bırak / Takip Et
  const handleFollowToggle = async () => {
    setIsOpen(false);
    if (onFollowToggle) {
      onFollowToggle();
    } else if (post.author?.id && firebaseUser) {
      try {
        const res = await fetch('/api/author/follow', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${firebaseUser.idToken}`,
          },
          body: JSON.stringify({ authorId: post.author.id }),
        });
        if (res.ok) {
          toast(
            isFollowingAuthor ? 'Takip Bırakıldı' : 'Takip Ediliyor',
            'success'
          );
        }
      } catch (err) {
        console.error(err);
      }
    }
  };

  // 3. GitHub Deposu (Projeye özel)
  const handleOpenGithub = () => {
    setIsOpen(false);
    if (post.github_url) {
      window.open(post.github_url, '_blank');
    } else {
      toast('Bu projede GitHub deposu eklenmemiş.', 'info');
    }
  };

  // 4. Projeye / Gönderiye Git
  const handleGoToPost = () => {
    setIsOpen(false);
    if (isProject) {
      window.location.href = `/projeler/${post.id}`;
    } else if (isArticle) {
      window.location.href = `/makale/${post.slug || post.id}`;
    } else if (isPost) {
      if (typeof openPostDetail === 'function') {
        openPostDetail(post.id);
      } else {
        window.location.href = `/gonderi/${post.id}`;
      }
    } else {
      window.location.href = postUrl;
    }
  };

  // 5. Favorilere Ekle / Çıkar
  const handleBookmarkToggle = () => {
    setIsOpen(false);
    if (onBookmarkToggle) {
      onBookmarkToggle();
    } else {
      toast(
        isSaved ? 'Favorilerden Çıkarıldı' : 'Favorilere Eklendi',
        'success'
      );
    }
  };

  // 6. Bu Hesap Hakkında
  const handleOpenAbout = () => {
    setIsOpen(false);
    setShowAboutModal(true);
  };

  // 7. Paylaş...
  const handleShare = async () => {
    setIsOpen(false);
    if (navigator.share) {
      try {
        await navigator.share({
          title: post.title || 'ideora Paylaşımı',
          text: post.description || 'Bu içeriğe göz atın!',
          url: postUrl,
        });
      } catch (err) {
        // User cancelled
      }
    } else {
      handleCopyLink();
    }
  };

  // 8. Bağlantıyı Kopyala
  const handleCopyLink = () => {
    setIsOpen(false);
    navigator.clipboard.writeText(postUrl);
    toast('Bağlantı panoya kopyalandı.', 'success');
  };

  // 9. Sitene Göm
  const handleEmbedCode = () => {
    setIsOpen(false);
    const iframeCode = `<iframe src="${postUrl}/embed" width="500" height="600" frameborder="0" scrolling="no"></iframe>`;
    navigator.clipboard.writeText(iframeCode);
    toast('HTML gömme (embed) kodu panoya kopyalandı.', 'success');
  };

  const isOwnerOrAdmin =
    dbUser?.id === post.author?.id || dbUser?.role === 'admin' || dbUser?.role === 'editor';

  return (
    <>
      <div className="relative inline-block text-left" ref={menuRef}>
        {/* 3 DOTS BUTTON */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsOpen(!isOpen);
          }}
          className="p-1.5 rounded-full hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
          title="Diğer Seçenekler"
        >
          <MoreHorizontal className="w-5 h-5" />
        </button>

        {/* INSTAGRAM-STYLE DROPDOWN MENU */}
        {isOpen && (
          <div className="absolute right-0 top-9 w-56 bg-[#212328] border border-white/10 text-white rounded-2xl shadow-2xl z-50 py-1.5 overflow-hidden animate-in fade-in zoom-in-95 duration-150 text-xs font-medium space-y-0.5">
            {/* 1. Şikayet Et (Red) */}
            <button
              type="button"
              onClick={handleReport}
              className="w-full px-4 py-2.5 text-left text-red-500 hover:bg-white/10 font-semibold flex items-center gap-2.5 transition-colors"
            >
              <Flag className="w-4 h-4 text-red-500" />
              <span>Şikayet Et</span>
            </button>

            {/* 2. Takibi Bırak / Takip Et */}
            <button
              type="button"
              onClick={handleFollowToggle}
              className={`w-full px-4 py-2.5 text-left hover:bg-white/10 font-semibold flex items-center gap-2.5 transition-colors ${
                isFollowingAuthor ? 'text-red-500' : 'text-gray-200'
              }`}
            >
              {isFollowingAuthor ? (
                <>
                  <UserX className="w-4 h-4 text-red-500" />
                  <span>Takibi Bırak</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4 text-blue-400" />
                  <span>Takip Et</span>
                </>
              )}
            </button>

            {/* PROJEYE ÖZEL: 3. GitHub Deposu */}
            {isProject && post.github_url && (
              <button
                type="button"
                onClick={handleOpenGithub}
                className="w-full px-4 py-2.5 text-left hover:bg-white/10 text-emerald-400 font-semibold flex items-center gap-2.5 transition-colors border-t border-b border-white/5 bg-emerald-500/5"
              >
                <Github className="w-4 h-4 text-emerald-400" />
                <span>GitHub / Kod Deposu</span>
              </button>
            )}

            {/* PROJEYE ÖZEL / GÖNDERİYE GİT */}
            <button
              type="button"
              onClick={handleGoToPost}
              className="w-full px-4 py-2.5 text-left hover:bg-white/10 text-gray-200 flex items-center gap-2.5 transition-colors"
            >
              {isProject ? <FolderCode className="w-4 h-4 text-emerald-400" /> : <ExternalLink className="w-4 h-4 text-gray-300" />}
              <span>{isProject ? 'Projeye Git / Detaylar' : isArticle ? 'Makaleye git' : 'Gönderiye git'}</span>
            </button>

            {/* Favorilere ekle */}
            <button
              type="button"
              onClick={handleBookmarkToggle}
              className="w-full px-4 py-2.5 text-left hover:bg-white/10 text-gray-200 flex items-center gap-2.5 transition-colors"
            >
              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`} />
              <span>{isSaved ? 'Favorilerden çıkar' : 'Favorilere ekle'}</span>
            </button>

            {/* Bu hesap hakkında */}
            <button
              type="button"
              onClick={handleOpenAbout}
              className="w-full px-4 py-2.5 text-left hover:bg-white/10 text-gray-200 flex items-center gap-2.5 transition-colors"
            >
              <Info className="w-4 h-4 text-gray-300" />
              <span>Bu hesap hakkında</span>
            </button>

            {/* Paylaş... */}
            <button
              type="button"
              onClick={handleShare}
              className="w-full px-4 py-2.5 text-left hover:bg-white/10 text-gray-200 flex items-center gap-2.5 transition-colors"
            >
              <Share2 className="w-4 h-4 text-gray-300" />
              <span>Paylaş...</span>
            </button>

            {/* Bağlantıyı Kopyala */}
            <button
              type="button"
              onClick={handleCopyLink}
              className="w-full px-4 py-2.5 text-left hover:bg-white/10 text-gray-200 flex items-center gap-2.5 transition-colors"
            >
              <Copy className="w-4 h-4 text-gray-300" />
              <span>Bağlantıyı Kopyala</span>
            </button>

            {/* Sitene Göm */}
            <button
              type="button"
              onClick={handleEmbedCode}
              className="w-full px-4 py-2.5 text-left hover:bg-white/10 text-gray-200 flex items-center gap-2.5 transition-colors"
            >
              <Code2 className="w-4 h-4 text-gray-300" />
              <span>Sitene Göm</span>
            </button>

            {/* Optional Delete (Owner/Admin) */}
            {isOwnerOrAdmin && onDelete && (
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onDelete();
                }}
                className="w-full px-4 py-2.5 text-left hover:bg-red-500/20 text-red-400 font-bold flex items-center gap-2.5 border-t border-white/10 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                <span>{isProject ? 'Projeyi Sil' : isArticle ? 'Makaleyi Sil' : 'Gönderiyi Sil'}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* "BU HESAP HAKKINDA" MODAL */}
      {showAboutModal && post.author && (
        <AboutAccountModal
          user={post.author}
          onClose={() => setShowAboutModal(false)}
        />
      )}
    </>
  );
}
