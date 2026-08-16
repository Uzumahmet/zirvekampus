'use client';

import React, { useState, useEffect, useRef } from 'react';
import { NodeViewWrapper, NodeViewProps } from '@tiptap/react';
import DOMPurify from 'isomorphic-dompurify';
import {
  GitFork,
  Edit3,
  Eye,
  Trash2,
  AlertCircle,
  Copy,
  Check,
  Sparkles,
  Layers,
  AlignLeft,
  AlignCenter,
  AlignRight,
  GripVertical,
} from 'lucide-react';
import { useNodeWrapAndResize } from '../utils/useNodeWrapAndResize';

const PRESET_DIAGRAMS = [
  {
    name: 'Akış Şeması (Flowchart)',
    code: `graph TD\n  A[Başlat] --> B[Veriyi Oku]\n  B --> C{Geçerli mi?}\n  C -- Evet --> D[Firebase Storage Yükle]\n  C -- Hayır --> E[Hata Bildir]\n  D --> F[Bitiş]`,
  },
  {
    name: 'Sekans Diyagramı (Sequence)',
    code: `sequenceDiagram\n  autonumber\n  Kullanıcı->>TipTap Editör: Görsel Seç\n  TipTap Editör->>Firebase Storage: Resim Yükle\n  Firebase Storage-->>TipTap Editör: Download URL Döner\n  TipTap Editör-->>Kullanıcı: Yüksek Kalite Görsel Render Et`,
  },
  {
    name: 'Sınıf Diyagramı (Class)',
    code: `classDiagram\n  class RichTextEditor {\n    +EditorState state\n    +RibbonToolbar toolbar\n    +render()\n  }\n  class CustomNode {\n    +String type\n    +Object attrs\n  }\n  RichTextEditor "1" *-- "many" CustomNode`,
  },
  {
    name: 'Durum Diyagramı (State)',
    code: `stateDiagram-v2\n  [*] --> Beklemede\n  Beklemede --> Yükleniyor: Dosya Seçildi\n  Yükleniyor --> Tamamlandı: Firebase URL Geldi\n  Yükleniyor --> Hata: Yükleme Başarısız\n  Hata --> Beklemede\n  Tamamlandı --> [*]`,
  },
];

export default function MermaidNodeView(props: NodeViewProps) {
  const { node, updateAttributes, deleteNode, selected } = props;
  const { code, activeTab = 'preview', title = 'Şema / Akış Diyagramı', alignment = 'center', width = '100%' } = node.attrs;

  const [svgContent, setSvgContent] = useState<string>('');
  const [renderError, setRenderError] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  const { containerRef, getWrapperStyle, handleResizeStart } = useNodeWrapAndResize({
    alignment,
    width,
    updateAttributes,
  });

  // Initialize Mermaid library once
  useEffect(() => {
    import('mermaid').then((m) => {
      const mermaid = m.default;
      mermaid.initialize({
        startOnLoad: false,
        theme: 'dark',
        securityLevel: 'strict',
        fontFamily: 'Inter, system-ui, sans-serif',
        themeVariables: {
          darkMode: true,
          background: '#18181b',
          primaryColor: '#3b82f6',
          primaryTextColor: '#ffffff',
          primaryBorderColor: '#60a5fa',
          lineColor: '#94a3b8',
          secondaryColor: '#ec4899',
          tertiaryColor: '#10b981',
        },
      });
    }).catch(console.error);
  }, []);

  // Render Mermaid code into SVG whenever code or tab changes
  useEffect(() => {
    let isMounted = true;

    async function renderDiagram() {
      if (!code || !code.trim()) {
        setSvgContent('');
        setRenderError('Lütfen bir Mermaid şema kodu girin.');
        return;
      }

      try {
        setRenderError(null);
        const mermaid = (await import('mermaid')).default;
        const uniqueId = `mermaid-svg-${Math.random().toString(36).substring(2, 9)}`;
        const { svg } = await mermaid.render(uniqueId, code);
        const sanitizedSvg = DOMPurify.sanitize(svg, { USE_PROFILES: { svg: true, svgFilters: true } });

        if (isMounted) {
          setSvgContent(sanitizedSvg);
        }
      } catch (err: unknown) {
        console.warn('[Mermaid Render Warning]:', err);
        if (isMounted) {
          setRenderError((err as Error)?.message || 'Mermaid sözdizimi hatası! Şema kodu okunamadı.');
        }
      }
    }

    renderDiagram();

    return () => {
      isMounted = false;
    };
  }, [code]);

  const handleCopyCode = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <NodeViewWrapper ref={containerRef} style={getWrapperStyle()} className="my-3 select-none group relative">
      <div
        className={`relative rounded-2xl overflow-hidden border border-border bg-card shadow-xl transition-all duration-200 ${
          selected ? 'ring-2 ring-primary ring-offset-2 ring-offset-background' : ''
        }`}
      >
        {/* DRAG HANDLE */}
        <div
          data-drag-handle="true"
          className="absolute top-3 right-3 z-40 p-1.5 bg-black/60 hover:bg-blue-600 backdrop-blur-md rounded-lg cursor-grab active:cursor-grabbing text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center shadow-lg"
          title="Sürükle"
        >
          <GripVertical className="w-4 h-4" />
        </div>

        {/* RESIZE HANDLE */}
        <div
          onMouseDown={handleResizeStart}
          className="absolute bottom-3 right-3 z-30 w-7 h-7 rounded-xl bg-black/80 hover:bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center cursor-ew-resize opacity-0 group-hover:opacity-100 transition-all shadow-xl border border-white/20"
          title="Şema Genişliğini Sürükleyerek Ayarla"
        >
          <div className="w-2.5 h-2.5 border-r-2 border-b-2 border-white" />
        </div>

        {/* HEADER TOOLBAR WITH TABS & PRESETS */}
        <div className="bg-secondary/60 px-4 py-2 flex items-center justify-between border-b border-border flex-wrap gap-2">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 font-medium text-xs text-primary">
              <GitFork className="w-4 h-4 text-blue-500" />
              <input
                type="text"
                value={title}
                onChange={(e) => updateAttributes({ title: e.target.value })}
                className="bg-transparent text-xs font-semibold text-foreground focus:outline-none focus:bg-background/80 px-1.5 py-0.5 rounded border border-transparent focus:border-border"
              />
            </div>

            {/* PRESET SELECTOR DROPDOWN */}
            <div className="hidden sm:flex items-center gap-1.5 ml-2 border-l border-border pl-3">
              <Layers className="w-3.5 h-3.5 text-muted-foreground" />
              <select
                onChange={(e) => {
                  const idx = parseInt(e.target.value, 10);
                  if (!isNaN(idx) && PRESET_DIAGRAMS[idx]) {
                    updateAttributes({
                      code: PRESET_DIAGRAMS[idx].code,
                      activeTab: 'preview',
                    });
                  }
                }}
                className="bg-background/80 text-xs text-muted-foreground hover:text-foreground px-2 py-0.5 rounded border border-border focus:outline-none cursor-pointer"
                defaultValue=""
              >
                <option value="" disabled>
                  Şablon Yükle...
                </option>
                {PRESET_DIAGRAMS.map((preset, idx) => (
                  <option key={idx} value={idx}>
                    {preset.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Alignment options */}
            <div className="flex items-center p-0.5 rounded-lg bg-background border border-border text-xs">
              <button
                type="button"
                onClick={() => updateAttributes({ alignment: 'left' })}
                className={`p-1.5 rounded hover:bg-secondary transition-colors ${
                  alignment === 'left' ? 'text-primary font-bold' : 'text-muted-foreground'
                }`}
                title="Sola Hizala"
              >
                <AlignLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => updateAttributes({ alignment: 'center' })}
                className={`p-1.5 rounded hover:bg-secondary transition-colors ${
                  alignment === 'center' ? 'text-primary font-bold' : 'text-muted-foreground'
                }`}
                title="Ortala"
              >
                <AlignCenter className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => updateAttributes({ alignment: 'right' })}
                className={`p-1.5 rounded hover:bg-secondary transition-colors ${
                  alignment === 'right' ? 'text-primary font-bold' : 'text-muted-foreground'
                }`}
                title="Sağa Hizala"
              >
                <AlignRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* MODE SWITCH TABS: DÜZENLE (Plaintext) vs ÖNİZLEME (Render) */}
            <div className="flex items-center p-0.5 rounded-lg bg-background border border-border text-xs">
              <button
                type="button"
                onClick={() => updateAttributes({ activeTab: 'edit' })}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-colors ${
                  activeTab === 'edit'
                    ? 'bg-primary text-primary-foreground font-medium shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Düzenle</span>
              </button>
              <button
                type="button"
                onClick={() => updateAttributes({ activeTab: 'preview' })}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-colors ${
                  activeTab === 'preview'
                    ? 'bg-primary text-primary-foreground font-medium shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Önizleme</span>
              </button>
            </div>

            {/* Copy Button */}
            <button
              type="button"
              onClick={handleCopyCode}
              className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors border border-border"
              title="Mermaid Kodunu Kopyala"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>

            {/* Delete Button */}
            <button
              type="button"
              onClick={deleteNode}
              className="p-1.5 rounded-lg hover:bg-red-500/20 text-muted-foreground hover:text-red-400 transition-colors border border-border"
              title="Şemayı Sil"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* BODY AREA */}
        {activeTab === 'edit' ? (
          /* PLAINTEXT CODE EDITOR MODE */
          <div className="p-4 bg-zinc-950">
            <div className="flex items-center justify-between mb-2 text-xs text-muted-foreground font-mono">
              <span className="flex items-center gap-1 text-blue-400">
                <Sparkles className="w-3 h-3" /> Mermaid Plaintext Sözdizimi
              </span>
              <span>Obsidian Mermaid Entegrasyonu</span>
            </div>
            <textarea
              value={code}
              onChange={(e) => updateAttributes({ code: e.target.value })}
              onBlur={() => updateAttributes({ activeTab: 'preview' })}
              rows={8}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-xs font-mono text-emerald-400 focus:outline-none focus:ring-1 focus:ring-primary leading-relaxed resize-y"
              placeholder="graph TD&#10;  A[Başlat] --> B[Bitiş]"
            />
            <p className="text-[11px] text-muted-foreground mt-2 italic">
              * Odaktan çıktığınızda (blur) veya 'Önizleme' sekmesine tıkladığınızda şema otomatik SVG'ye dönüştürülür.
            </p>
          </div>
        ) : (
          /* SVG RENDER PREVIEW MODE */
          <div className="p-6 bg-zinc-900 flex flex-col items-center justify-center min-h-[220px]">
            {renderError ? (
              <div className="w-full max-w-md bg-red-950/40 border border-red-800/60 rounded-xl p-4 text-red-300 text-xs flex flex-col gap-2">
                <div className="flex items-center gap-2 font-semibold text-red-200">
                  <AlertCircle className="w-4 h-4 text-red-400" />
                  <span>Şema Dönüştürme Hatası</span>
                </div>
                <p className="font-mono text-[11px] bg-red-900/30 p-2 rounded overflow-x-auto">
                  {renderError}
                </p>
                <button
                  type="button"
                  onClick={() => updateAttributes({ activeTab: 'edit' })}
                  className="self-start text-xs underline text-red-300 hover:text-white mt-1"
                >
                  Plaintext Kodunu Düzenle
                </button>
              </div>
            ) : svgContent ? (
              <div
                ref={containerRef}
                className="w-full overflow-x-auto flex justify-center items-center py-2 [&_svg]:max-w-full [&_svg]:h-auto"
                dangerouslySetInnerHTML={{ __html: svgContent }}
              />
            ) : (
              <div className="text-sm text-muted-foreground italic flex items-center gap-2">
                Şema Yükleniyor...
              </div>
            )}
          </div>
        )}
      </div>
    </NodeViewWrapper>
  );
}
