'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Cookie, X } from 'lucide-react';

/**
 * Çerez Onay Banner'ı (KVKK / GDPR Uyumlu)
 * ──────────────────────────────────────────
 * İlk ziyarette gösterilir. Kullanıcı kabul/reddetme sonrası
 * tercihini localStorage'a kaydeder ve tekrar göstermez.
 */
export default function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // localStorage'da tercih yoksa banner'ı göster
    const consent = localStorage.getItem('zk_cookie_consent');
    if (!consent) {
      // Kısa gecikme ile göster (sayfa yüklenmesini engellemesin)
      const timer = setTimeout(() => setVisible(true), 1500);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem('zk_cookie_consent', 'accepted');
    setVisible(false);
  };

  const handleDecline = () => {
    localStorage.setItem('zk_cookie_consent', 'declined');
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      className="fixed bottom-0 inset-x-0 z-[9999] p-4 sm:p-6 animate-in slide-in-from-bottom-4 duration-500"
      role="dialog"
      aria-label="Çerez onayı"
    >
      <div
        className="max-w-2xl mx-auto rounded-2xl border border-border bg-card/95 backdrop-blur-xl
                    shadow-2xl shadow-black/10 dark:shadow-black/30 p-5 sm:p-6"
      >
        <div className="flex items-start gap-4">
          {/* İkon */}
          <div className="hidden sm:flex shrink-0 w-10 h-10 rounded-full bg-primary/10 items-center justify-center mt-0.5">
            <Cookie className="w-5 h-5 text-primary" />
          </div>

          {/* İçerik */}
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-foreground text-sm mb-1.5">
              🍪 Çerez Kullanımı
            </h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              ideora, deneyiminizi iyileştirmek için çerezler kullanır.
              Devam ederek{' '}
              <Link
                href="/sozlesmeler/gizlilik-politikasi"
                className="text-primary hover:underline font-medium"
              >
                Gizlilik Politikası
              </Link>
              {' '}ve{' '}
              <Link
                href="/sozlesmeler/kvkk"
                className="text-primary hover:underline font-medium"
              >
                KVKK Aydınlatma Metni
              </Link>
              &apos;ni kabul etmiş olursunuz.
            </p>

            {/* Butonlar */}
            <div className="flex items-center gap-3 mt-4">
              <button
                onClick={handleAccept}
                className="px-5 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold
                           hover:bg-primary/90 transition-all duration-200
                           shadow-sm shadow-primary/20 active:scale-[0.98]"
              >
                Kabul Et
              </button>
              <button
                onClick={handleDecline}
                className="px-5 py-2 rounded-lg bg-secondary text-secondary-foreground text-sm font-medium
                           hover:bg-secondary/80 transition-all duration-200
                           active:scale-[0.98]"
              >
                Reddet
              </button>
            </div>
          </div>

          {/* Kapat Butonu */}
          <button
            onClick={handleDecline}
            className="shrink-0 p-1.5 rounded-lg hover:bg-secondary transition-colors"
            aria-label="Çerez banner'ını kapat"
          >
            <X className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>
      </div>
    </div>
  );
}
