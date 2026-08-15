'use client';

import React, { useState } from 'react';
import { Editor, BubbleMenu } from '@tiptap/react';
import {
  Rows3,
  Columns3,
  Trash2,
  Combine,
  Split,
  Heading,
  Eye,
  EyeOff,
  Palette,
  Plus,
  Minus,
  Sparkles,
  Grid2X2,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Maximize2,
  ArrowUp,
  ArrowDown,
  GripVertical,
  Scaling,
} from 'lucide-react';

interface TableFloatingToolbarProps {
  editor: Editor | null;
}

const CELL_BG_COLORS = [
  { name: 'Temizle', value: '' },
  { name: 'Kırmızı', value: 'rgba(37, 99, 235, 0.12)' },
  { name: 'Mavi', value: 'rgba(59, 130, 246, 0.12)' },
  { name: 'Yeşil', value: 'rgba(34, 197, 94, 0.12)' },
  { name: 'Sarı', value: 'rgba(234, 179, 8, 0.15)' },
  { name: 'Mor', value: 'rgba(168, 85, 247, 0.12)' },
  { name: 'Gri', value: 'rgba(107, 114, 128, 0.12)' },
];

const TABLE_WIDTHS = [
  { label: '%100 Tam', value: '100%' },
  { label: '%75 Geniş', value: '75%' },
  { label: '%50 Orta', value: '50%' },
  { label: 'Otomatik', value: 'auto' },
];

export default function TableFloatingToolbar({ editor }: TableFloatingToolbarProps) {
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showWidthPicker, setShowWidthPicker] = useState(false);

  if (!editor) {
    return null;
  }

  const tableAttrs = editor.getAttributes('table');
  const isNoBorders = !!tableAttrs.noBorders;
  const isStriped = !!tableAttrs.striped;
  const currentAlignment = tableAttrs.alignment || 'center';
  const currentWidth = tableAttrs.tableWidth || '100%';

  const moveTable = (direction: 'up' | 'down') => {
    const { $anchor } = editor.state.selection;
    let tablePos = -1;
    for (let d = $anchor.depth; d > 0; d--) {
      if ($anchor.node(d).type.name === 'table') {
        tablePos = $anchor.before(d);
        break;
      }
    }
    if (tablePos >= 0) {
      const tableNode = editor.state.doc.nodeAt(tablePos);
      if (!tableNode) return;
      const $pos = editor.state.doc.resolve(tablePos);
      const index = $pos.index();
      if (direction === 'up' && index > 0) {
        const prevSibling = $pos.parent.child(index - 1);
        const prevPos = tablePos - prevSibling.nodeSize;
        const nodeJson = tableNode.toJSON();
        editor
          .chain()
          .focus()
          .deleteRange({ from: tablePos, to: tablePos + tableNode.nodeSize })
          .insertContentAt(prevPos, nodeJson)
          .run();
      } else if (direction === 'down' && index < $pos.parent.childCount - 1) {
        const nextSibling = $pos.parent.child(index + 1);
        const nextPos = tablePos + tableNode.nodeSize + nextSibling.nodeSize;
        const nodeJson = tableNode.toJSON();
        editor
          .chain()
          .focus()
          .deleteRange({ from: tablePos, to: tablePos + tableNode.nodeSize })
          .insertContentAt(nextPos - tableNode.nodeSize, nodeJson)
          .run();
      }
    }
  };

  return (
    <BubbleMenu
      editor={editor}
      pluginKey="tableFloatingToolbarMenu"
      tippyOptions={{
        duration: 150,
        placement: 'top',
        offset: [0, 8],
        maxWidth: 'none',
        zIndex: 90,
      }}
      shouldShow={({ editor }) => editor.isActive('table')}
    >
      <div className="my-1 p-1.5 bg-card/95 backdrop-blur-xl border border-border/80 rounded-2xl shadow-2xl flex flex-wrap items-center gap-1 text-xs text-foreground animate-in fade-in zoom-in-95 duration-150 select-none z-30 max-w-[90vw] sm:max-w-none">
      {/* TAŞIMA / SÜRÜKLEME VE BAŞLIK */}
      <div className="flex items-center gap-1 px-2 py-1 bg-primary/10 text-primary font-semibold rounded-xl text-[11px] mr-1" title="Tabloyu Sürükle / Taşı">
        <GripVertical className="w-3.5 h-3.5 cursor-grab active:cursor-grabbing text-primary" />
        <Grid2X2 className="w-3.5 h-3.5" />
        <span>Tablo Araçları</span>
      </div>

      {/* SAYFA İÇİ KONUM TAŞIMA (YUKARI/AŞAĞI) */}
      <div className="flex items-center gap-0.5 bg-secondary/40 p-0.5 rounded-xl border border-border/40">
        <button
          type="button"
          onClick={() => moveTable('up')}
          className="p-1.5 hover:bg-background rounded-lg transition-colors flex items-center gap-1 text-muted-foreground hover:text-foreground"
          title="Tabloyu Yukarı Taşı"
        >
          <ArrowUp className="w-3.5 h-3.5 text-blue-500" />
        </button>
        <button
          type="button"
          onClick={() => moveTable('down')}
          className="p-1.5 hover:bg-background rounded-lg transition-colors flex items-center gap-1 text-muted-foreground hover:text-foreground"
          title="Tabloyu Aşağı Taşı"
        >
          <ArrowDown className="w-3.5 h-3.5 text-blue-500" />
        </button>
      </div>

      {/* HİZALAMA KONTROLLERİ */}
      <div className="flex items-center gap-0.5 bg-secondary/40 p-0.5 rounded-xl border border-border/40">
        <button
          type="button"
          onClick={() => editor.chain().focus().updateAttributes('table', { alignment: 'left' }).run()}
          className={`p-1.5 rounded-lg transition-colors ${
            currentAlignment === 'left' ? 'bg-primary/20 text-primary font-bold' : 'hover:bg-background text-muted-foreground hover:text-foreground'
          }`}
          title="Tabloyu Sola Hizala"
        >
          <AlignLeft className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().updateAttributes('table', { alignment: 'center' }).run()}
          className={`p-1.5 rounded-lg transition-colors ${
            currentAlignment === 'center' ? 'bg-primary/20 text-primary font-bold' : 'hover:bg-background text-muted-foreground hover:text-foreground'
          }`}
          title="Tabloyu Ortala"
        >
          <AlignCenter className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().updateAttributes('table', { alignment: 'right' }).run()}
          className={`p-1.5 rounded-lg transition-colors ${
            currentAlignment === 'right' ? 'bg-primary/20 text-primary font-bold' : 'hover:bg-background text-muted-foreground hover:text-foreground'
          }`}
          title="Tabloyu Sağa Hizala"
        >
          <AlignRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* GENEL TABLO GENİŞLİĞİ BOYUTLANDIRMA */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setShowWidthPicker(!showWidthPicker)}
          className="flex items-center gap-1 px-2 py-1 bg-secondary/40 hover:bg-background rounded-xl border border-border/40 text-xs text-muted-foreground hover:text-foreground font-medium transition-colors"
          title="Genel Tablo Genişliği"
        >
          <Scaling className="w-3.5 h-3.5 text-amber-500" />
          <span>{currentWidth}</span>
        </button>

        {showWidthPicker && (
          <div className="absolute top-full left-0 mt-1 z-50 bg-card border border-border rounded-xl shadow-2xl p-1.5 min-w-[120px] flex flex-col gap-1">
            <div className="text-[10px] font-semibold text-muted-foreground mb-1 px-1">Genişlik</div>
            {TABLE_WIDTHS.map((w) => (
              <button
                key={w.value}
                type="button"
                onClick={() => {
                  editor.chain().focus().updateAttributes('table', { tableWidth: w.value }).run();
                  setShowWidthPicker(false);
                }}
                className={`text-left px-2 py-1 text-xs rounded-lg hover:bg-secondary transition-colors ${
                  currentWidth === w.value ? 'bg-primary/10 text-primary font-semibold' : ''
                }`}
              >
                {w.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* SATIR İŞLEMLERİ */}
      <div className="flex items-center gap-0.5 bg-secondary/40 p-0.5 rounded-xl border border-border/40">
        <button
          type="button"
          onClick={() => editor.chain().focus().addRowBefore().run()}
          className="p-1.5 hover:bg-background rounded-lg transition-colors flex items-center gap-1 text-muted-foreground hover:text-foreground"
          title="Üste Satır Ekle"
        >
          <Plus className="w-3.5 h-3.5 text-emerald-500" />
          <Rows3 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().addRowAfter().run()}
          className="p-1.5 hover:bg-background rounded-lg transition-colors flex items-center gap-1 text-muted-foreground hover:text-foreground"
          title="Alta Satır Ekle"
        >
          <Rows3 className="w-3.5 h-3.5" />
          <Plus className="w-3.5 h-3.5 text-emerald-500" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().deleteRow().run()}
          className="p-1.5 hover:bg-red-500/10 hover:text-red-500 rounded-lg transition-colors flex items-center gap-1 text-muted-foreground"
          title="Satırı Sil"
        >
          <Rows3 className="w-3.5 h-3.5" />
          <Minus className="w-3.5 h-3.5 text-red-500" />
        </button>
      </div>

      {/* SÜTUN İŞLEMLERİ */}
      <div className="flex items-center gap-0.5 bg-secondary/40 p-0.5 rounded-xl border border-border/40">
        <button
          type="button"
          onClick={() => editor.chain().focus().addColumnBefore().run()}
          className="p-1.5 hover:bg-background rounded-lg transition-colors flex items-center gap-1 text-muted-foreground hover:text-foreground"
          title="Sola Sütun Ekle"
        >
          <Plus className="w-3.5 h-3.5 text-emerald-500" />
          <Columns3 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().addColumnAfter().run()}
          className="p-1.5 hover:bg-background rounded-lg transition-colors flex items-center gap-1 text-muted-foreground hover:text-foreground"
          title="Sağa Sütun Ekle"
        >
          <Columns3 className="w-3.5 h-3.5" />
          <Plus className="w-3.5 h-3.5 text-emerald-500" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().deleteColumn().run()}
          className="p-1.5 hover:bg-red-500/10 hover:text-red-500 rounded-lg transition-colors flex items-center gap-1 text-muted-foreground"
          title="Sütunu Sil"
        >
          <Columns3 className="w-3.5 h-3.5" />
          <Minus className="w-3.5 h-3.5 text-red-500" />
        </button>
      </div>

      {/* BİRLEŞTİR / BÖL */}
      <div className="flex items-center gap-0.5 bg-secondary/40 p-0.5 rounded-xl border border-border/40">
        <button
          type="button"
          onClick={() => editor.chain().focus().mergeCells().run()}
          className="p-1.5 hover:bg-background rounded-lg transition-colors text-muted-foreground hover:text-foreground flex items-center gap-1"
          title="Hücreleri Birleştir"
        >
          <Combine className="w-3.5 h-3.5 text-indigo-500" />
          <span className="hidden sm:inline text-[11px]">Birleştir</span>
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().splitCell().run()}
          className="p-1.5 hover:bg-background rounded-lg transition-colors text-muted-foreground hover:text-foreground flex items-center gap-1"
          title="Hücreyi Böl"
        >
          <Split className="w-3.5 h-3.5 text-amber-500" />
          <span className="hidden sm:inline text-[11px]">Böl</span>
        </button>
      </div>

      {/* STİL & BAŞLIK */}
      <div className="flex items-center gap-0.5 bg-secondary/40 p-0.5 rounded-xl border border-border/40">
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeaderRow().run()}
          className="p-1.5 hover:bg-background rounded-lg transition-colors text-muted-foreground hover:text-foreground flex items-center gap-1"
          title="Başlık Satırını Aç/Kapat"
        >
          <Heading className="w-3.5 h-3.5 text-cyan-500" />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().updateAttributes('table', { noBorders: !isNoBorders }).run()}
          className={`p-1.5 rounded-lg transition-colors flex items-center gap-1 ${
            isNoBorders ? 'bg-amber-500/20 text-amber-600 dark:text-amber-400' : 'hover:bg-background text-muted-foreground hover:text-foreground'
          }`}
          title={isNoBorders ? 'Çizgileri Göster' : 'Çizgileri Gizle/Noktalı Yap'}
        >
          {isNoBorders ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5 text-blue-500" />}
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().updateAttributes('table', { striped: !isStriped }).run()}
          className={`p-1.5 rounded-lg transition-colors flex items-center gap-1 ${
            isStriped ? 'bg-purple-500/20 text-purple-600 dark:text-purple-400' : 'hover:bg-background text-muted-foreground hover:text-foreground'
          }`}
          title="Zebra Satır Stili Aç/Kapat"
        >
          <Sparkles className="w-3.5 h-3.5 text-purple-500" />
        </button>

        {/* HÜCRE ARKA PLAN RENK SEÇİCİ */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowColorPicker(!showColorPicker)}
            className="p-1.5 hover:bg-background rounded-lg transition-colors text-muted-foreground hover:text-foreground flex items-center gap-1"
            title="Hücre Vurgu Rengi"
          >
            <Palette className="w-3.5 h-3.5 text-pink-500" />
          </button>

          {showColorPicker && (
            <div className="absolute top-full left-0 mt-1 z-50 bg-card border border-border rounded-xl shadow-2xl p-2 min-w-[140px]">
              <div className="text-[10px] font-semibold text-muted-foreground mb-1 px-1">Vurgu Rengi</div>
              <div className="grid grid-cols-4 gap-1">
                {CELL_BG_COLORS.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    title={c.name}
                    onClick={() => {
                      if (c.value) {
                        editor.chain().focus().setCellAttribute('backgroundColor', c.value).run();
                      } else {
                        editor.chain().focus().setCellAttribute('backgroundColor', null).run();
                      }
                      setShowColorPicker(false);
                    }}
                    className="w-6 h-6 rounded-md border border-border flex items-center justify-center hover:scale-110 transition-transform"
                    style={{ backgroundColor: c.value || 'transparent' }}
                  >
                    {!c.value && <span className="text-[9px] text-muted-foreground">✕</span>}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* TABLOYU SİL */}
      <button
        type="button"
        onClick={() => editor.chain().focus().deleteTable().run()}
        className="p-1.5 ml-auto hover:bg-red-500/20 hover:text-red-500 text-red-400 rounded-lg transition-colors flex items-center gap-1"
        title="Tabloyu Tamamen Sil"
      >
        <Trash2 className="w-3.5 h-3.5" />
        <span className="hidden md:inline text-[11px]">Tabloyu Sil</span>
      </button>
    </div>
  </BubbleMenu>
  );
}

