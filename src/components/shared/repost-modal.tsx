'use client';

import React, { useState } from 'react';
import { useAuth } from '@/app/providers';
import { useModals } from '@/context/modal-context';
import { X, Repeat, Loader2 } from 'lucide-react';

interface RepostModalProps {
  ogeId: string;
  ogeTipi: 'article' | 'forum' | 'project' | 'gonderi';
  onClose: () => void;
}

export default function RepostModal({ ogeId, ogeTipi, onClose }: RepostModalProps) {
  const { firebaseUser, isAuthenticated } = useAuth();
  const { showAlert } = useModals();

  const [quoteText, setQuoteText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  React.useEffect(() => {
    const originalBodyOverflow = document.body.style.overflow;
    const originalDocOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalBodyOverflow;
      document.documentElement.style.overflow = originalDocOverflow;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated || !firebaseUser) {
      showAlert('Hata', 'Yeniden paylaşmak için giriş yapmalısınız.');
      onClose();
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/user/repost', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${firebaseUser.idToken}`
        },
        body: JSON.stringify({
          ogeId,
          ogeTipi,
          quoteText: quoteText.trim()
        })
      });

      if (res.ok) {
        const data = await res.json();
        showAlert(
          'Başarılı',
          data.reposted
            ? 'İçerik profilinizde başarıyla paylaşıldı!'
            : 'Yeniden paylaşım kaldırıldı.'
        );
        onClose();
        window.location.reload();
      } else {
        const data = await res.json();
        showAlert('Hata', data.error || 'İşlem gerçekleştirilemedi.');
      }
    } catch (err) {
      console.error(err);
      showAlert('Hata', 'Bağlantı hatası oluştu.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div onClick={onClose} className="absolute inset-0 bg-black/80 backdrop-blur-xs" />

      {/* Modal Box */}
      <div className="relative w-full max-w-md bg-card border border-border rounded-3xl p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-secondary text-muted-foreground transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2 mb-4">
          <Repeat className="w-5 h-5 text-brand-accent" />
          <h2 className="text-base font-black text-foreground">Yeniden Paylaş</h2>
        </div>

        <p className="text-xs text-muted-foreground mb-4 leading-relaxed">
          Bu içeriği kendi profilinizde yeniden paylaşmak üzeresiniz. Dilerseniz Instagram'daki gibi üzerine bir alıntı yazısı ekleyebilirsiniz.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">Alıntı Yazısı (İsteğe Bağlı)</label>
            <textarea
              value={quoteText}
              onChange={(e) => setQuoteText(e.target.value)}
              placeholder="Yeniden paylaşırken söylemek istediğiniz bir şeyler var mı?..."
              rows={3}
              maxLength={280}
              className="w-full px-3 py-2 bg-secondary border border-border text-xs rounded-xl focus:outline-none focus:border-brand-accent transition-all"
            />
            <div className="text-right text-[10px] text-muted-foreground">
              {quoteText.length}/280
            </div>
          </div>

          <div className="flex gap-2 justify-end pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-bold rounded-full bg-secondary hover:bg-secondary/80 text-foreground transition-all"
            >
              İptal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-1.5 px-5 py-2 text-xs font-bold rounded-full bg-brand-accent hover:bg-brand-accent-dark text-neutral-900 font-extrabold transition-all shadow-md"
            >
              {isSubmitting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                'Şimdi Paylaş'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
