'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Editor } from '@tiptap/react';
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  Paintbrush,
  Palette,
  Highlighter,
  Link2,
  RemoveFormatting,
  Copy,
  Heading1,
  Heading2,
  Heading3,
  Type,
  ChevronDown,
} from 'lucide-react';
import { applyHeadingToSelection } from './utils/headingUtils';
import { TEXT_COLORS, HIGHLIGHT_COLORS } from './utils/editorConstants';
import { usePrompt } from '@/components/ui/prompt-modal';

interface EditorBubbleMenuProps {
  editor: Editor | null;
  isFormatPainterActive: boolean;
  onToggleFormatPainter: () => void;
}

export default function EditorBubbleMenu({
  editor,
  isFormatPainterActive,
  onToggleFormatPainter,
}: EditorBubbleMenuProps) {
  const prompt = usePrompt();
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  const [visible, setVisible] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showHighlightPicker, setShowHighlightPicker] = useState(false);
  const [showHeadingPicker, setShowHeadingPicker] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!editor) return;

    const updateMenuPosition = () => {
      const { selection } = editor.state;
      const { empty } = selection;

      if (empty || !editor.isFocused) {
        setVisible(false);
        setShowColorPicker(false);
        setShowHighlightPicker(false);
        setShowHeadingPicker(false);
        return;
      }

      const domSelection = window.getSelection();
      if (!domSelection || domSelection.rangeCount === 0) {
        setVisible(false);
        return;
      }

      const range = domSelection.getRangeAt(0);
      const rect = range.getBoundingClientRect();

      if (rect.width === 0 || rect.height === 0) {
        setVisible(false);
        return;
      }

      // Calculate position above selection
      let top = rect.top - 54;
      if (top < 70) {
        // If selection is too close to top of viewport, float below selection
        top = rect.bottom + 10;
      }

      let left = rect.left + rect.width / 2;
      // Clamp left to avoid overflowing screen boundaries
      const windowWidth = window.innerWidth;
      if (left < 180) left = 180;
      if (left > windowWidth - 180) left = windowWidth - 180;

      setPosition({ top, left });
      setVisible(true);
    };

    editor.on('selectionUpdate', updateMenuPosition);
    editor.on('focus', updateMenuPosition);

    const handleMouseUp = () => {
      setTimeout(updateMenuPosition, 10);
    };

    const handleDocumentClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowColorPicker(false);
        setShowHighlightPicker(false);
        setShowHeadingPicker(false);
      }
    };

    document.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('mousedown', handleDocumentClick);

    return () => {
      editor.off('selectionUpdate', updateMenuPosition);
      editor.off('focus', updateMenuPosition);
      document.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('mousedown', handleDocumentClick);
    };
  }, [editor]);

  if (!editor || !visible || !position) return null;

  const handleSetLink = async () => {
    const previousUrl = editor.getAttributes('link').href;
    const url = await prompt({
      title: 'Bağlantı Ekle / Düzenle',
      message: 'Seçili metne eklemek istediğiniz URL adresini girin:',
      defaultValue: previousUrl || '',
      placeholder: 'https://example.com',
      confirmText: 'Bağlantıyı Uygula',
      cancelText: 'İptal',
    });

    if (url === null) return;
    if (url === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
    } else {
      editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
    }
  };

  const btnClass = (isActive = false) =>
    `p-1.5 rounded-lg transition-colors flex items-center justify-center ${
      isActive
        ? 'bg-[#8b2635] text-white shadow-sm'
        : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
    }`;

  return (
    <div
      ref={menuRef}
      className="fixed z-50 bg-card/95 backdrop-blur-2xl border border-border/80 rounded-2xl shadow-2xl p-1.5 flex items-center gap-1 text-foreground select-none animate-in fade-in zoom-in-95 duration-150 editor-bubble-menu"
      style={{
        top: `${position.top}px`,
        left: `${position.left}px`,
        transform: 'translateX(-50%)',
      }}
      onClick={(e) => e.stopPropagation()}
    >
      {/* 1. Format Painter (Word Style Fırça) */}
      <button
        type="button"
        onClick={onToggleFormatPainter}
        className={`p-1.5 rounded-lg transition-all flex items-center gap-1 text-xs font-semibold ${
          isFormatPainterActive
            ? 'bg-amber-500 text-white shadow-md animate-pulse ring-2 ring-amber-400/50'
            : 'text-amber-500 hover:bg-amber-500/10'
        }`}
        title="Biçim Boyacısı (Word Fırça - Metin biçimini kopyalar/aktarır)"
      >
        <Paintbrush className="w-4 h-4" />
        {isFormatPainterActive && <span className="text-[10px]">Aktif</span>}
      </button>

      <div className="w-px h-4 bg-border/60 mx-0.5" />

      {/* 2. Bold, Italic, Underline, Strike */}
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleBold().run()}
        className={btnClass(editor.isActive('bold'))}
        title="Kalın (Ctrl+B)"
      >
        <Bold className="w-4 h-4" />
      </button>

      <button
        type="button"
        onClick={() => editor.chain().focus().toggleItalic().run()}
        className={btnClass(editor.isActive('italic'))}
        title="İtalik (Ctrl+I)"
      >
        <Italic className="w-4 h-4" />
      </button>

      <button
        type="button"
        onClick={() => editor.chain().focus().toggleUnderline().run()}
        className={btnClass(editor.isActive('underline'))}
        title="Altı Çizili (Ctrl+U)"
      >
        <UnderlineIcon className="w-4 h-4" />
      </button>

      <button
        type="button"
        onClick={() => editor.chain().focus().toggleStrike().run()}
        className={btnClass(editor.isActive('strike'))}
        title="Üstü Çizili"
      >
        <Strikethrough className="w-4 h-4" />
      </button>

      <div className="w-px h-4 bg-border/60 mx-0.5" />

      {/* 3. Text Color Picker */}
      <div className="relative">
        <button
          type="button"
          onClick={() => {
            setShowColorPicker(!showColorPicker);
            setShowHighlightPicker(false);
            setShowHeadingPicker(false);
          }}
          className="p-1.5 rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors flex flex-col items-center"
          title="Metin Rengi"
        >
          <Palette className="w-4 h-4" />
          <div
            className="w-3.5 h-0.5 mt-0.5 rounded-full"
            style={{ backgroundColor: editor.getAttributes('textStyle').color || '#000000' }}
          />
        </button>
        {showColorPicker && (
          <div className="absolute top-full left-0 mt-2 z-50 bg-card border border-border rounded-xl shadow-2xl p-2 w-36 animate-in fade-in zoom-in-95">
            <div className="grid grid-cols-4 gap-1">
              {TEXT_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => {
                    editor.chain().focus().setColor(color).run();
                    setShowColorPicker(false);
                  }}
                  className="w-6 h-6 rounded-md border border-border hover:scale-110 transition-transform"
                  style={{ backgroundColor: color }}
                  title={color}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 4. Highlight Picker */}
      <div className="relative">
        <button
          type="button"
          onClick={() => {
            setShowHighlightPicker(!showHighlightPicker);
            setShowColorPicker(false);
            setShowHeadingPicker(false);
          }}
          className="p-1.5 rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors flex flex-col items-center"
          title="Vurgu Rengi"
        >
          <Highlighter className="w-4 h-4" />
          <div
            className="w-3.5 h-0.5 mt-0.5 rounded-full"
            style={{
              backgroundColor: editor.isActive('highlight')
                ? editor.getAttributes('highlight').color
                : 'transparent',
            }}
          />
        </button>
        {showHighlightPicker && (
          <div className="absolute top-full left-0 mt-2 z-50 bg-card border border-border rounded-xl shadow-2xl p-2 w-32 animate-in fade-in zoom-in-95">
            <div className="flex flex-col gap-1">
              {HIGHLIGHT_COLORS.map((color) => (
                <button
                  key={color.value}
                  type="button"
                  onClick={() => {
                    editor.chain().focus().toggleHighlight({ color: color.value }).run();
                    setShowHighlightPicker(false);
                  }}
                  className="w-full flex items-center gap-2 p-1 rounded hover:bg-secondary transition-colors text-left"
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-border"
                    style={{ backgroundColor: color.value }}
                  />
                  <span className="text-xs">{color.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="w-px h-4 bg-border/60 mx-0.5" />

      {/* 5. Headings Selection (H1, H2, H3, P) */}
      <div className="relative">
        <button
          type="button"
          onClick={() => {
            setShowHeadingPicker(!showHeadingPicker);
            setShowColorPicker(false);
            setShowHighlightPicker(false);
          }}
          className="px-2 py-1 rounded-lg text-xs font-semibold text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors flex items-center gap-1 border border-border/60"
          title="Başlık Seviyesi"
        >
          <span>
            {editor.isActive('heading', { level: 1 })
              ? 'H1'
              : editor.isActive('heading', { level: 2 })
              ? 'H2'
              : editor.isActive('heading', { level: 3 })
              ? 'H3'
              : 'Metin'}
          </span>
          <ChevronDown className="w-3 h-3" />
        </button>
        {showHeadingPicker && (
          <div className="absolute top-full left-0 mt-2 z-50 bg-card border border-border rounded-xl shadow-2xl p-1.5 w-32 flex flex-col gap-1 animate-in fade-in zoom-in-95">
            <button
              type="button"
              onClick={() => {
                applyHeadingToSelection(editor, undefined);
                setShowHeadingPicker(false);
              }}
              className="w-full px-2 py-1 rounded text-xs text-left hover:bg-secondary flex items-center gap-1.5"
            >
              <Type className="w-3.5 h-3.5" /> Normal Metin
            </button>
            <button
              type="button"
              onClick={() => {
                applyHeadingToSelection(editor, 1);
                setShowHeadingPicker(false);
              }}
              className="w-full px-2 py-1 rounded text-xs font-bold text-left hover:bg-secondary flex items-center gap-1.5"
            >
              <Heading1 className="w-3.5 h-3.5 text-[#8b2635]" /> Başlık 1
            </button>
            <button
              type="button"
              onClick={() => {
                applyHeadingToSelection(editor, 2);
                setShowHeadingPicker(false);
              }}
              className="w-full px-2 py-1 rounded text-xs font-bold text-left hover:bg-secondary flex items-center gap-1.5"
            >
              <Heading2 className="w-3.5 h-3.5 text-[#8b2635]" /> Başlık 2
            </button>
            <button
              type="button"
              onClick={() => {
                applyHeadingToSelection(editor, 3);
                setShowHeadingPicker(false);
              }}
              className="w-full px-2 py-1 rounded text-xs font-bold text-left hover:bg-secondary flex items-center gap-1.5"
            >
              <Heading3 className="w-3.5 h-3.5 text-[#8b2635]" /> Başlık 3
            </button>
          </div>
        )}
      </div>

      <div className="w-px h-4 bg-border/60 mx-0.5" />

      {/* 6. Link */}
      <button
        type="button"
        onClick={handleSetLink}
        className={btnClass(editor.isActive('link'))}
        title="Bağlantı Ekle"
      >
        <Link2 className="w-4 h-4" />
      </button>

      {/* 7. Clear formatting */}
      <button
        type="button"
        onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}
        className={btnClass()}
        title="Biçimlendirmeyi Temizle"
      >
        <RemoveFormatting className="w-4 h-4" />
      </button>

      {/* 8. Copy */}
      <button
        type="button"
        onClick={() => {
          document.execCommand('copy');
        }}
        className={btnClass()}
        title="Kopyala"
      >
        <Copy className="w-4 h-4" />
      </button>
    </div>
  );
}
