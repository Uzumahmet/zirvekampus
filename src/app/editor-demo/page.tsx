'use client';

import React, { useState } from 'react';
import { notFound } from 'next/navigation';
import RichTextEditor from '@/components/editor/RichTextEditor';
import { exportToPdf } from '@/components/editor/utils/exportToPdf';
import { exportToDocx } from '@/components/editor/utils/exportToDocx';
import {
  Sparkles,
  FileCode,
  FileType,
  FileText,
  Scissors,
  LayoutGrid,
  Eye,
  Code,
  Download,
} from 'lucide-react';

// Bu sayfa yalnızca geliştirme ortamı içindir; production build'de 404 döner.
if (process.env.NODE_ENV === 'production') {
  notFound();
}

const INITIAL_CONTENT = `
<h2>🚀 ideora Word Tarzı Sayfalı Rich Text Editor</h2>
<p>Bu editör; <strong>Microsoft Word'ün A4 Sayfa Sayfa Görünümü (Paginated Paper View)</strong>, <strong>Sayfa Sonu Ekleme (Page Break)</strong>, <strong>VS Code Monaco kod bloğu</strong>, <strong>Obsidian Mermaid.js diyagram motoru</strong> ve <strong>PDF / Word (.docx) İndirme</strong> altyapısına sahiptir.</p>

<hr />

<div data-type="page-break"></div>

<h3>1. VS Code (Monaco) Kod Bloğu Örneği</h3>
<p>Aşağıdaki bloğa tıkladığınızda gerçek VS Code karanlık teması (<code>#1e1e1e</code>), sözdizimi renklendirmesi ve satır numaraları ile çalışabilirsiniz. <em>En alt satırdayken <strong>Aşağı Ok</strong> tuşuna basarak kod bloğundan çıkabilirsiniz.</em></p>

<div data-type="code-canvas" code="function calculateIdeoraScore(user: { name: string; articlesCount: number }): number {&#10;  console.log('[ideora] ' + user.name + ' kullanicisinin puani hesaplaniyor...');&#10;  return user.articlesCount * 100;&#10;}&#10;&#10;// Test fonksiyonu&#10;const score = calculateIdeoraScore({ name: 'Ahmet Uzum', articlesCount: 15 });&#10;console.log('Hesaplanan Puan:', score);" language="typescript" filename="ideora-score.ts"></div>

<div data-type="page-break"></div>

<h3>2. Mermaid.js Şema & Akış Diyagramı Örneği</h3>
<p>Aşağıdaki şemayı <strong>"Düzenle"</strong> sekmesine geçerek plaintext olarak değiştirebilir veya <strong>"Önizleme"</strong> sekmesinde dinamik SVG dönüşümünü görebilirsiniz.</p>

<div data-type="mermaid-diagram" title="Kullanıcı & Firebase Yükleme Akışı" code="graph TD&#10;  A[Kullanıcı Editörde Resim Ekle'ye Basar] --> B[Yerel Dosya Seçici Açılır]&#10;  B --> C[Editörde Skeleton/Spinner Bloğu Oluşur]&#10;  C --> D[Firebase Storage'a Yükleme Başlar]&#10;  D --> E{Yükleme Başarılı mı?}&#10;  E -- Evet --> F[Download URL ve StoragePath Düğüme Atanır]&#10;  E -- Hayır --> G[Skeleton Kaldırılır ve Hata Gösterilir]&#10;  F --> H[Yüksek Kaliteli Görsel Frame Render Edilir]"></div>

<h3>3. PDF & Word (.docx) İndirme Desteği</h3>
<p>Makalenin en üst araç çubuğunda yer alan <strong>"Dışa Aktar"</strong> sekmesinden veya alt bilgi çubuğundan tek tıkla <strong>PDF</strong> ya da <strong>Word (.docx)</strong> formatında belge indirebilirsiniz.</p>
`;

export default function EditorDemoPage() {
  const [content, setContent] = useState<string>(INITIAL_CONTENT);
  const [showHTML, setShowHTML] = useState<boolean>(false);
  const [coverImage, setCoverImage] = useState<string | null>(
    'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=1200&auto=format&fit=crop'
  );

  return (
    <div className="min-h-screen bg-background text-foreground py-8 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* PAGE HEADER */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-card border border-border p-6 rounded-3xl shadow-lg">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary/20 text-primary border border-primary/30 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> Next.js App Router
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-500/20 text-blue-400 border border-blue-500/30 flex items-center gap-1">
                <LayoutGrid className="w-3.5 h-3.5" /> A4 Paginated Word View
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-500/20 text-red-400 border border-red-500/30 flex items-center gap-1">
                <FileType className="w-3.5 h-3.5" /> PDF & Word Export
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
              ideora Sayfalı MS Word Editor (CMS)
            </h1>
            <p className="text-sm text-muted-foreground">
              A4 Sayfa Sayfa Görünüm, Sayfa Sonu (Page Break), PDF ve Word (.docx) İndirme Desteği.
            </p>
          </div>

          {/* EXPORT TOP ACTION BUTTONS */}
          <div className="flex items-center gap-2 self-stretch sm:self-auto">
            <button
              type="button"
              onClick={() => exportToPdf('editor-print-container', 'ideora-makale.pdf')}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-brand-primary to-brand-accent hover:from-red-700 hover:to-rose-700 text-white font-medium text-xs flex items-center gap-1.5 shadow-md transition-all"
            >
              <FileType className="w-4 h-4" />
              <span>PDF İndir</span>
            </button>

            <button
              type="button"
              onClick={() => exportToDocx(content, 'ideora-makale.docx')}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-medium text-xs flex items-center gap-1.5 shadow-md transition-all"
            >
              <FileText className="w-4 h-4" />
              <span>Word İndir</span>
            </button>

            <button
              type="button"
              onClick={() => setShowHTML(!showHTML)}
              className="px-3.5 py-2 rounded-xl border border-border bg-secondary/50 hover:bg-secondary text-foreground text-xs font-medium flex items-center gap-1.5 transition-colors"
            >
              {showHTML ? <Eye className="w-4 h-4 text-blue-400" /> : <Code className="w-4 h-4 text-purple-400" />}
              <span>{showHTML ? 'Editör' : 'HTML'}</span>
            </button>
          </div>
        </div>

        {/* MAIN EDITOR SHOWCASE */}
        {showHTML ? (
          <div className="bg-card border border-border rounded-3xl p-6 shadow-xl space-y-3">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <FileCode className="w-4 h-4 text-emerald-400" /> Üretilen HTML İçi İçerik (Output Data)
              </h3>
              <span className="text-xs font-mono text-muted-foreground">{content.length} Karakter</span>
            </div>
            <pre className="p-4 bg-zinc-950 text-emerald-400 text-xs font-mono rounded-2xl overflow-x-auto max-h-[600px] leading-relaxed border border-zinc-800 select-all">
              {content}
            </pre>
          </div>
        ) : (
          <RichTextEditor
            value={content}
            onChange={setContent}
            coverImage={coverImage}
            onCoverImageChange={setCoverImage}
          />
        )}

        {/* SPECIFICATION CARD GRID SUMMARY */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-card border border-border p-4 rounded-2xl space-y-2">
            <div className="w-8 h-8 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold">
              1
            </div>
            <h4 className="font-semibold text-sm">A4 Sayfalı Görünüm</h4>
            <p className="text-xs text-muted-foreground">
              MS Word / Google Docs tarzında A4 (210mm x 297mm) fiziki kağıt sayfaları ve gölge efekti.
            </p>
          </div>

          <div className="bg-card border border-border p-4 rounded-2xl space-y-2">
            <div className="w-8 h-8 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center font-bold">
              2
            </div>
            <h4 className="font-semibold text-sm">Sayfa Sonu (Page Break)</h4>
            <p className="text-xs text-muted-foreground">
              Araç çubuğundan "Sayfa Sonu Ekle" butonuna basarak iki sayfa arasına kesim çizgisi koyabilme.
            </p>
          </div>

          <div className="bg-card border border-border p-4 rounded-2xl space-y-2">
            <div className="w-8 h-8 rounded-xl bg-red-500/20 text-red-400 flex items-center justify-center font-bold">
              3
            </div>
            <h4 className="font-semibold text-sm">PDF Olarak İndir</h4>
            <p className="text-xs text-muted-foreground">
              Makalelerin yüksek çözünürlüklü A4 baskı ve PDF formatında bilgisayara indirilmesi.
            </p>
          </div>

          <div className="bg-card border border-border p-4 rounded-2xl space-y-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
              4
            </div>
            <h4 className="font-semibold text-sm">Word (.docx) İndir</h4>
            <p className="text-xs text-muted-foreground">
              İçeriğin gerçek Microsoft Word `.docx` dosyasına dönüştürülüp açılabilir biçimde kaydedilmesi.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
