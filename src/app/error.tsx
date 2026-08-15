'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, RefreshCw, Home, ArrowLeft } from 'lucide-react';

/**
 * Global Hata Sayfası (Error Boundary)
 * ─────────────────────────────────────
 * Herhangi bir sayfada yakalanmamış hata olduğunda gösterilir.
 * Next.js App Router otomatik olarak bu bileşeni kullanır.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Hata logla (production'da bir error tracking servisi kullanılabilir)
    console.error('[GlobalError]', error);
  }, [error]);

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center">
        {/* İkon */}
        <div className="mx-auto w-20 h-20 rounded-full bg-destructive/10 flex items-center justify-center mb-6">
          <AlertTriangle className="w-10 h-10 text-destructive" />
        </div>

        {/* Başlık */}
        <h1 className="text-2xl font-bold text-foreground mb-2">
          Bir Şeyler Ters Gitti
        </h1>

        {/* Açıklama */}
        <p className="text-muted-foreground mb-8 leading-relaxed">
          Sayfa yüklenirken beklenmedik bir hata oluştu.
          Lütfen tekrar deneyin veya ana sayfaya dönün.
        </p>

        {/* Hata Kodu (varsa) */}
        {error.digest && (
          <p className="text-xs text-muted-foreground/60 mb-6 font-mono">
            Hata kodu: {error.digest}
          </p>
        )}

        {/* Butonlar */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={reset}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl
                       bg-primary text-primary-foreground font-semibold text-sm
                       hover:bg-primary/90 transition-all duration-200
                       shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30
                       active:scale-[0.98]"
          >
            <RefreshCw className="w-4 h-4" />
            Tekrar Dene
          </button>

          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl
                       bg-secondary text-secondary-foreground font-semibold text-sm
                       hover:bg-secondary/80 transition-all duration-200
                       active:scale-[0.98]"
          >
            <Home className="w-4 h-4" />
            Ana Sayfa
          </Link>
        </div>

        {/* Geri Dön */}
        <button
          onClick={() => window.history.back()}
          className="mt-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground
                     hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Önceki sayfaya dön
        </button>
      </div>
    </div>
  );
}
