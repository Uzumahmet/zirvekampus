'use client';

import React, { useState } from 'react';
import { useAuth } from '@/app/providers';
import { useModals } from '@/context/modal-context';
import { X, AlertTriangle, Loader2 } from 'lucide-react';

interface ReportModalProps {
  contentType: 'article' | 'forum_entry' | 'project' | 'gonderi' | 'comment';
  contentId: string;
  onClose: () => void;
}

const REPORT_REASONS = [
  { value: 'hate_speech', label: 'Nefret Söylemi veya Hakaret' },
  { value: 'spam', label: 'Spam veya Yanıltıcı İçerik' },
  { value: 'harassment', label: 'Taciz veya Zorbalık' },
  { value: 'inappropriate', label: 'Cinsel İçerik veya Müstehcenlik' },
  { value: 'violence', label: 'Şiddet veya Tehdit' },
  { value: 'other', label: 'Diğer (Açıklama alanına yazın)' }
];

export default function ReportModal({ contentType, contentId, onClose }: ReportModalProps) {
  const { firebaseUser, isAuthenticated } = useAuth();
  const { showAlert } = useModals();

  const [selectedReason, setSelectedReason] = useState(REPORT_REASONS[0].value);
  const [description, setDescription] = useState('');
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
      showAlert('Hata', 'Şikayet etmek için önce giriş yapmalısınız.');
      onClose();
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/user/report', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${firebaseUser.idToken}`
        },
        body: JSON.stringify({
          contentType,
          contentId,
          reason: selectedReason,
          description: description.trim()
        })
      });

      if (res.ok) {
        showAlert('Başarılı', 'Şikayetiniz sistem yönetimine iletildi. Teşekkür ederiz.');
        onClose();
      } else {
        const data = await res.json();
        showAlert('Hata', data.error || 'Şikayet iletilemedi.');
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
          <AlertTriangle className="w-5 h-5 text-brand-primary" />
          <h2 className="text-base font-black text-foreground">İçeriği Şikayet Et</h2>
        </div>

        <p className="text-xs text-muted-foreground mb-4 leading-relaxed">
          Eğer bu içeriğin topluluk kurallarını ihlal ettiğini düşünüyorsanız şikayet edebilirsiniz. Platform yönetimi en kısa sürede inceleyecektir.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">Şikayet Nedeni</label>
            <div className="space-y-2">
              {REPORT_REASONS.map((reason) => (
                <label
                  key={reason.value}
                  className="flex items-center gap-2.5 p-3 rounded-xl border border-border/80 bg-secondary/20 hover:bg-secondary/40 cursor-pointer transition-all text-xs font-semibold text-foreground/95"
                >
                  <input
                    type="radio"
                    name="reason"
                    value={reason.value}
                    checked={selectedReason === reason.value}
                    onChange={(e) => setSelectedReason(e.target.value)}
                    className="w-4 h-4 text-brand-primary border-border focus:ring-brand-primary bg-secondary cursor-pointer"
                  />
                  <span>{reason.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">Açıklama (İsteğe Bağlı)</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detaylı bilgi vererek incelemeyi hızlandırabilirsiniz..."
              rows={3}
              className="w-full px-3 py-2 bg-secondary border border-border text-xs rounded-xl focus:outline-none focus:border-brand-primary transition-all"
            />
          </div>

          <div className="flex gap-2 justify-end pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-bold rounded-full bg-secondary hover:bg-secondary/80 text-foreground transition-all"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-1.5 px-5 py-2 text-xs font-bold rounded-full bg-brand-primary hover:bg-brand-primary-hover text-white transition-all shadow-md"
            >
              {isSubmitting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                'Şikayet Et'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
