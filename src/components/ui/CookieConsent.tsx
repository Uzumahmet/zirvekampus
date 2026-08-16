'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Script from 'next/script';
import { Cookie, X } from 'lucide-react';

export const COOKIE_CONSENT_KEY = 'ideora_cookie_consent';
export const COOKIE_CONSENT_EVENT = 'cookie-consent-updated';

/**
 * AdSense & Google Analytics Script Wrapper
 * ──────────────────────────────────────────
 * Yalnızca kullanıcı çerezleri onayladığında ('accepted')
 * AdSense ve Google Analytics scriptlerini dinamik olarak enjekte eder.
 */
export function CookieConsentScripts() {
  const [consent, setConsent] = useState<'accepted' | 'declined' | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(COOKIE_CONSENT_KEY) as 'accepted' | 'declined' | null;
      if (saved) {
        setConsent(saved);
      }
    } catch {}

    const handleConsentUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<{ consent: 'accepted' | 'declined' }>;
      if (customEvent.detail?.consent) {
        setConsent(customEvent.detail.consent);
      }
    };

    window.addEventListener(COOKIE_CONSENT_EVENT, handleConsentUpdate);
    return () => {
      window.removeEventListener(COOKIE_CONSENT_EVENT, handleConsentUpdate);
    };
  }, []);

  if (consent !== 'accepted') {
    return null;
  }

  const gaId =
    process.env.NEXT_PUBLIC_GA_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID ||
    'G-9BKBG86F8J';

  const adsenseId =
    process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID ||
    process.env.NEXT_PUBLIC_ADSENSE_ID ||
    '';

  return (
    <>
      {gaId && (
        <>
          <Script
            id="google-analytics-tag"
            strategy="afterInteractive"
            src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
          />
          <Script
            id="google-analytics-init"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${gaId}', {
                  page_path: window.location.pathname,
                });
              `,
            }}
          />
        </>
      )}

      {adsenseId && (
        <Script
          id="google-adsense-tag"
          strategy="afterInteractive"
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsenseId}`}
          crossOrigin="anonymous"
        />
      )}
    </>
  );
}

/**
 * Çerez Onay Banner'ı (KVKK / GDPR Uyumlu)
 * ──────────────────────────────────────────
 * İlk ziyarette gösterilir. Kullanıcı kabul/reddetme sonrası
 * tercihini localStorage'a kaydeder ve tekrar göstermez.
 */
export default function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      // localStorage'da tercih yoksa banner'ı göster
      const consent = localStorage.getItem(COOKIE_CONSENT_KEY);
      if (!consent) {
        // Kısa gecikme ile göster (sayfa yüklenmesini engellemesin)
        const timer = setTimeout(() => setVisible(true), 1500);
        return () => clearTimeout(timer);
      }
    } catch {}
  }, []);

  const handleAccept = () => {
    try {
      localStorage.setItem(COOKIE_CONSENT_KEY, 'accepted');
    } catch {}
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent(COOKIE_CONSENT_EVENT, { detail: { consent: 'accepted' } })
      );
    }
    setVisible(false);
  };

  const handleDecline = () => {
    try {
      localStorage.setItem(COOKIE_CONSENT_KEY, 'declined');
    } catch {}
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent(COOKIE_CONSENT_EVENT, { detail: { consent: 'declined' } })
      );
    }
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
