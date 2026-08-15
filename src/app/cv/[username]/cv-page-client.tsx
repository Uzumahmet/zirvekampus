'use client';

import { useState } from 'react';
import type { Kullanici } from '@/types';
import { CV_TEMPLATES, CVTemplateRenderer } from './cv-templates';
import { exportToPdf } from '@/components/editor/utils/exportToPdf';
import { Download, Edit, ArrowLeft, Sparkles, Check, FileText } from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '@/app/providers';
import { cn } from '@/lib/utils';
import { useToast } from '@/components/ui/toast';

interface CVPageClientProps {
  user: Kullanici;
}

export default function CVPageClient({ user }: CVPageClientProps) {
  const { dbUser } = useAuth();
  const { toast } = useToast();
  const [selectedTemplate, setSelectedTemplate] = useState<string>('klasik');
  const [isExporting, setIsExporting] = useState<boolean>(false);

  const isOwnCv = dbUser?.id === user.id;

  const handleDownloadPdf = async () => {
    setIsExporting(true);
    try {
      const filename = `${user.username}-CV.pdf`;
      const ok = await exportToPdf('cv-print-container', filename);
      if (ok) {
        toast('CV PDF formatında indirildi!', 'success');
      }
    } catch (err) {
      console.error(err);
      toast('PDF indirme hatası oluştu.', 'error');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-zinc-950 py-8 px-4 sm:px-6 lg:px-8 text-foreground">
      {/* Üst Kontrol Barı (Print Sırasında Gizlenir) */}
      <div className="max-w-4xl mx-auto mb-8 bg-card border border-border rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4 print:hidden">
        {/* Sol: Geri & Profil Bağlantısı */}
        <div className="flex items-center gap-3">
          <Link
            href={`/${user.username}`}
            className="p-2 rounded-xl bg-secondary/80 hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
            title="Profile Dön"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-sm font-bold text-foreground flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-brand-primary" />
              {user.display_name || user.username} — CV
            </h1>
            <p className="text-[11px] text-muted-foreground">
              ideora.com.tr/cv/{user.username}
            </p>
          </div>
        </div>

        {/* Orta: Şablon Seçimi */}
        <div className="flex items-center gap-1.5 bg-secondary/40 p-1 rounded-xl border border-border/60">
          {CV_TEMPLATES.map((tmpl) => (
            <button
              key={tmpl.id}
              onClick={() => setSelectedTemplate(tmpl.id)}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5',
                selectedTemplate === tmpl.id
                  ? 'bg-background text-foreground shadow-xs border border-border'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {selectedTemplate === tmpl.id && <Check className="w-3 h-3 text-brand-primary" />}
              {tmpl.name.split(' ')[0]}
            </button>
          ))}
        </div>

        {/* Sağ: İndir ve Düzenle Butonları */}
        <div className="flex items-center gap-2">
          {isOwnCv && (
            <Link
              href="/ayarlar"
              className="px-3.5 py-2 rounded-xl bg-secondary hover:bg-secondary/80 text-foreground text-xs font-semibold border border-border transition-all flex items-center gap-1.5"
            >
              <Edit className="w-3.5 h-3.5" />
              Bilgileri Düzenle
            </Link>
          )}

          <button
            onClick={handleDownloadPdf}
            disabled={isExporting}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white text-xs font-bold shadow-glow-premium hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all flex items-center gap-1.5 disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            {isExporting ? 'Hazırlanıyor...' : 'PDF Olarak İndir'}
          </button>
        </div>
      </div>

      {/* CV YAZDIRMA & GÖRÜNTÜLEME ALANI */}
      <div id="cv-print-container" className="my-0">
        <CVTemplateRenderer user={user} templateId={selectedTemplate} />
      </div>
    </div>
  );
}
