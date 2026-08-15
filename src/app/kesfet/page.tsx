import type { Metadata } from 'next';
import { Compass } from 'lucide-react';
import KesfetListesi from './kesfet-listesi';

export const metadata: Metadata = {
  title: 'Keşfet | ideora',
  description:
    'ideora topluluğunun projelerini, makalelerini, öğrencilerini ve kulüplerini keşfedin.',
};

export const dynamic = 'force-dynamic';

export default function KesfetPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Üst Başlık */}
      <div className="mb-6 text-center sm:text-left flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-brand-primary/10 border border-brand-primary/20">
          <Compass className="w-6 h-6 text-brand-primary animate-spin-slow" />
        </div>
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight" style={{ fontFamily: 'var(--font-display)' }}>
            Keşfet
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Kampüsteki en son projeleri, fikirleri, makaleleri ve öğrencileri keşfedin.
          </p>
        </div>
      </div>

      <KesfetListesi />
    </div>
  );
}
