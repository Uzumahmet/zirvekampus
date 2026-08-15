import Link from 'next/link';
import { Home, BookOpen, MessageSquare, Search } from 'lucide-react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sayfa Bulunamadı',
  description: 'Aradığınız sayfa bulunamadı veya kaldırılmış olabilir.',
};

/**
 * 404 — Sayfa Bulunamadı
 * ──────────────────────
 * Var olmayan URL'lere erişildiğinde gösterilir.
 */
export default function NotFound() {
  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <div className="max-w-lg w-full text-center">
        {/* 404 Sayısı */}
        <div className="relative mb-6">
          <span className="text-[10rem] sm:text-[12rem] font-black leading-none text-primary/5 select-none">
            404
          </span>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <div className="text-6xl sm:text-7xl font-black text-primary mb-1">404</div>
              <div className="text-sm font-semibold text-muted-foreground uppercase tracking-widest">
                Sayfa Bulunamadı
              </div>
            </div>
          </div>
        </div>

        {/* Açıklama */}
        <p className="text-muted-foreground mb-10 leading-relaxed max-w-sm mx-auto">
          Aradığınız sayfa kaldırılmış, adı değiştirilmiş veya
          geçici olarak kullanım dışı olabilir.
        </p>

        {/* Navigasyon Linkleri */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
          <Link
            href="/"
            className="flex flex-col items-center gap-2 p-4 rounded-xl
                       bg-card border border-border hover:border-primary/30
                       hover:bg-primary/5 transition-all duration-200 group"
          >
            <Home className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
            <span className="text-xs font-medium text-muted-foreground group-hover:text-foreground transition-colors">
              Ana Sayfa
            </span>
          </Link>

          <Link
            href="/makale"
            className="flex flex-col items-center gap-2 p-4 rounded-xl
                       bg-card border border-border hover:border-primary/30
                       hover:bg-primary/5 transition-all duration-200 group"
          >
            <BookOpen className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
            <span className="text-xs font-medium text-muted-foreground group-hover:text-foreground transition-colors">
              Makaleler
            </span>
          </Link>

          <Link
            href="/forum"
            className="flex flex-col items-center gap-2 p-4 rounded-xl
                       bg-card border border-border hover:border-primary/30
                       hover:bg-primary/5 transition-all duration-200 group"
          >
            <MessageSquare className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
            <span className="text-xs font-medium text-muted-foreground group-hover:text-foreground transition-colors">
              Forum
            </span>
          </Link>

          <Link
            href="/kesfet"
            className="flex flex-col items-center gap-2 p-4 rounded-xl
                       bg-card border border-border hover:border-primary/30
                       hover:bg-primary/5 transition-all duration-200 group"
          >
            <Search className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
            <span className="text-xs font-medium text-muted-foreground group-hover:text-foreground transition-colors">
              Keşfet
            </span>
          </Link>
        </div>

        {/* Ana Sayfaya Dön Butonu */}
        <Link
          href="/"
          className="inline-flex items-center justify-center gap-2 px-8 py-3 rounded-xl
                     bg-primary text-primary-foreground font-semibold text-sm
                     hover:bg-primary/90 transition-all duration-200
                     shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30
                     active:scale-[0.98]"
        >
          <Home className="w-4 h-4" />
          Ana Sayfaya Dön
        </Link>
      </div>
    </div>
  );
}
