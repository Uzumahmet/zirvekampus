'use client';

import React, { useEffect, useState, useRef } from 'react';
import { Editor } from '@tiptap/react';
import {
  Copy,
  Scissors,
  Volume2,
  Link2,
  RemoveFormatting,
  List,
  ListOrdered,
  ListChecks,
  Rows3,
  Columns3,
  Trash2,
  Combine,
  Split,
  Eye,
  FileCode2,
  Paintbrush,
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  Heading1,
  Heading2,
  Heading3,
  Type,
  Palette,
  Highlighter,
} from 'lucide-react';
import { usePrompt } from '@/components/ui/prompt-modal';
import { applyHeadingToSelection } from './utils/headingUtils';
import { TEXT_COLORS, HIGHLIGHT_COLORS } from './utils/editorConstants';

interface EditorContextMenuProps {
  editor: Editor | null;
  isFormatPainterActive?: boolean;
  onToggleFormatPainter?: () => void;
  children: React.ReactNode;
}

export default function EditorContextMenu({
  editor,
  isFormatPainterActive = false,
  onToggleFormatPainter,
  children,
}: EditorContextMenuProps) {
  const prompt = usePrompt();
  const [visible, setVisible] = useState(false);
  const [position, setPosition] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [selectedText, setSelectedText] = useState('');

  const [showTextColorPicker, setShowTextColorPicker] = useState(false);
  const [showHighlightPicker, setShowHighlightPicker] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      // Check if right-click occurred inside image caption area (which uses its own specialized menu)
      if (target.closest('[data-caption-area="true"]') || target.closest('.editor-caption-input')) {
        setVisible(false);
        return;
      }

      // Check if right-click occurred inside editor print container or editor canvas
      if (
        !target.closest('.word-workspace-canvas') &&
        !target.closest('.tiptap-editor') &&
        !target.closest('#editor-print-container')
      ) {
        setVisible(false);
        return;
      }

      e.preventDefault();
      const selection = window.getSelection()?.toString() || '';
      setSelectedText(selection);

      // Reset color pickers
      setShowTextColorPicker(false);
      setShowHighlightPicker(false);

      // Prevent menu going offscreen
      const screenWidth = window.innerWidth;
      const screenHeight = window.innerHeight;
      const x = e.clientX + 270 > screenWidth ? e.clientX - 270 : e.clientX;
      const y = e.clientY + 420 > screenHeight ? e.clientY - 420 : e.clientY;

      setPosition({ x, y });
      setVisible(true);
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setVisible(false);
        setShowTextColorPicker(false);
        setShowHighlightPicker(false);
      }
    };

    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  if (!editor) return <>{children}</>;

  const handleReadAloud = () => {
    if (!selectedText) return;
    const utterance = new SpeechSynthesisUtterance(selectedText);
    utterance.lang = 'tr-TR';
    window.speechSynthesis.speak(utterance);
    setVisible(false);
  };

  const handleSetLink = async () => {
    const previousUrl = editor.getAttributes('link').href;
    setVisible(false);
    const url = await prompt({
      title: 'Bağlantı Ekle / Düzenle',
      message: 'Makalenize eklemek istediğiniz URL adresini girin:',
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

  const miniBtnClass = (isActive = false) =>
    `p-1.5 rounded-lg transition-colors flex items-center justify-center ${
      isActive
        ? 'bg-[#8b2635] text-white shadow-sm'
        : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
    }`;

  return (
    <div className="relative w-full">
      {children}

      {/* FLOATING WORD RIGHT-CLICK CONTEXT MENU */}
      {visible && (
        <div
          ref={menuRef}
          className="fixed z-[9999] w-64 bg-card/95 backdrop-blur-xl border border-border/80 rounded-2xl shadow-2xl p-1.5 text-foreground text-xs font-sans animate-in fade-in zoom-in-95 duration-150 select-none editor-context-menu"
          style={{ left: `${position.x}px`, top: `${position.y}px` }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* MS WORD MINI FORMATTING TOOLBAR AT TOP OF CONTEXT MENU */}
          <div className="flex items-center justify-between p-1 bg-secondary/50 rounded-xl mb-1.5 border border-border/50 relative">
            {onToggleFormatPainter && (
              <button
                type="button"
                onClick={() => {
                  onToggleFormatPainter();
                  setVisible(false);
                }}
                className={`p-1.5 rounded-lg transition-all ${
                  isFormatPainterActive
                    ? 'bg-amber-500 text-white shadow-sm ring-2 ring-amber-400/50'
                    : 'text-amber-500 hover:bg-amber-500/10'
                }`}
                title="Biçim Boyacısı (Word Fırça)"
              >
                <Paintbrush className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={() => editor.chain().focus().toggleBold().run()}
              className={miniBtnClass(editor.isActive('bold'))}
              title="Kalın"
            >
              <Bold className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => editor.chain().focus().toggleItalic().run()}
              className={miniBtnClass(editor.isActive('italic'))}
              title="İtalik"
            >
              <Italic className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => editor.chain().focus().toggleUnderline().run()}
              className={miniBtnClass(editor.isActive('underline'))}
              title="Altı Çizili"
            >
              <UnderlineIcon className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => editor.chain().focus().toggleStrike().run()}
              className={miniBtnClass(editor.isActive('strike'))}
              title="Üstü Çizili"
            >
              <Strikethrough className="w-3.5 h-3.5" />
            </button>

            {/* Metin Rengi */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowTextColorPicker(!showTextColorPicker);
                  setShowHighlightPicker(false);
                }}
                className="p-1 rounded-lg text-muted-foreground hover:bg-secondary flex flex-col items-center"
                title="Metin Rengi"
              >
                <Palette className="w-3.5 h-3.5" />
                <div
                  className="w-3 h-0.5 mt-0.5 rounded-full"
                  style={{ backgroundColor: editor.getAttributes('textStyle').color || '#000000' }}
                />
              </button>
              {showTextColorPicker && (
                <div className="absolute top-full right-0 mt-1 z-[10000] bg-card border border-border rounded-xl shadow-2xl p-1.5 w-36">
                  <div className="grid grid-cols-4 gap-1">
                    {TEXT_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => {
                          editor.chain().focus().setColor(color).run();
                          setShowTextColorPicker(false);
                        }}
                        className="w-5 h-5 rounded border border-border hover:scale-110 transition-transform"
                        style={{ backgroundColor: color }}
                        title={color}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Vurgu Rengi */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowHighlightPicker(!showHighlightPicker);
                  setShowTextColorPicker(false);
                }}
                className="p-1 rounded-lg text-muted-foreground hover:bg-secondary flex flex-col items-center"
                title="Vurgu Rengi"
              >
                <Highlighter className="w-3.5 h-3.5" />
                <div
                  className="w-3 h-0.5 mt-0.5 rounded-full"
                  style={{
                    backgroundColor: editor.isActive('highlight')
                      ? editor.getAttributes('highlight').color
                      : 'transparent',
                  }}
                />
              </button>
              {showHighlightPicker && (
                <div className="absolute top-full right-0 mt-1 z-[10000] bg-card border border-border rounded-xl shadow-2xl p-1.5 w-32">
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
                          className="w-3 h-3 rounded-full border border-border"
                          style={{ backgroundColor: color.value }}
                        />
                        <span className="text-xs">{color.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="w-px h-3.5 bg-border/60" />

            <button
              type="button"
              onClick={() => {
                applyHeadingToSelection(editor, 1);
                setVisible(false);
              }}
              className={miniBtnClass(editor.isActive('heading', { level: 1 }))}
              title="Başlık 1 (H1)"
            >
              <Heading1 className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                applyHeadingToSelection(editor, 2);
                setVisible(false);
              }}
              className={miniBtnClass(editor.isActive('heading', { level: 2 }))}
              title="Başlık 2 (H2)"
            >
              <Heading2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-0.5 max-h-[380px] overflow-y-auto pr-0.5">
            {/* Kes */}
            <button
              type="button"
              onClick={() => {
                document.execCommand('cut');
                setVisible(false);
              }}
              className="w-full px-2.5 py-1.5 rounded-xl hover:bg-secondary flex items-center gap-2 transition-colors text-left"
            >
              <Scissors className="w-4 h-4 text-blue-500" />
              <span>Kes</span>
            </button>

            {/* Kopyala */}
            <button
              type="button"
              onClick={() => {
                document.execCommand('copy');
                setVisible(false);
              }}
              className="w-full px-2.5 py-1.5 rounded-xl hover:bg-secondary flex items-center gap-2 transition-colors text-left"
            >
              <Copy className="w-4 h-4 text-emerald-500" />
              <span>Kopyala</span>
            </button>

            {/* Biçim Boyacısı (Word Fırça) */}
            {onToggleFormatPainter && (
              <button
                type="button"
                onClick={() => {
                  onToggleFormatPainter();
                  setVisible(false);
                }}
                className="w-full px-2.5 py-1.5 rounded-xl hover:bg-secondary flex items-center gap-2 transition-colors text-left"
              >
                <Paintbrush className="w-4 h-4 text-amber-500" />
                <span>
                  {isFormatPainterActive
                    ? 'Biçim Boyacısını Kapat'
                    : 'Biçim Boyacısı (Fırça)'}
                </span>
              </button>
            )}

            <div className="h-px bg-border my-1" />

            {/* Sesli Oku */}
            <button
              type="button"
              onClick={handleReadAloud}
              disabled={!selectedText}
              className="w-full px-2.5 py-1.5 rounded-xl hover:bg-secondary disabled:opacity-40 flex items-center gap-2 transition-colors text-left"
            >
              <Volume2 className="w-4 h-4 text-purple-500" />
              <span>Sesli Oku</span>
            </button>

            {/* Bağlantı İliştir */}
            <button
              type="button"
              onClick={handleSetLink}
              className="w-full px-2.5 py-1.5 rounded-xl hover:bg-secondary flex items-center gap-2 transition-colors text-left"
            >
              <Link2 className="w-4 h-4 text-amber-500" />
              <span>Bağlantı (URL) İliştir</span>
            </button>

            {/* Başlık Seviyesi Seçenekleri */}
            <div className="h-px bg-border my-1" />
            <div className="px-2.5 py-1 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
              Başlık & Paragraf
            </div>

            <button
              type="button"
              onClick={() => {
                applyHeadingToSelection(editor, undefined);
                setVisible(false);
              }}
              className="w-full px-2.5 py-1.5 rounded-xl hover:bg-secondary flex items-center gap-2 transition-colors text-left"
            >
              <Type className="w-4 h-4 text-slate-500" />
              <span>Normal Metin (Paragraf)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                applyHeadingToSelection(editor, 1);
                setVisible(false);
              }}
              className="w-full px-2.5 py-1.5 rounded-xl hover:bg-secondary flex items-center gap-2 transition-colors text-left"
            >
              <Heading1 className="w-4 h-4 text-[#8b2635]" />
              <span>Başlık 1 (H1) Yap</span>
            </button>

            <button
              type="button"
              onClick={() => {
                applyHeadingToSelection(editor, 2);
                setVisible(false);
              }}
              className="w-full px-2.5 py-1.5 rounded-xl hover:bg-secondary flex items-center gap-2 transition-colors text-left"
            >
              <Heading2 className="w-4 h-4 text-[#8b2635]" />
              <span>Başlık 2 (H2) Yap</span>
            </button>

            <button
              type="button"
              onClick={() => {
                applyHeadingToSelection(editor, 3);
                setVisible(false);
              }}
              className="w-full px-2.5 py-1.5 rounded-xl hover:bg-secondary flex items-center gap-2 transition-colors text-left"
            >
              <Heading3 className="w-4 h-4 text-[#8b2635]" />
              <span>Başlık 3 (H3) Yap</span>
            </button>

            {/* Liste Seçenekleri */}
            <div className="h-px bg-border my-1" />

            <button
              type="button"
              onClick={() => {
                editor.chain().focus().toggleBulletList().run();
                setVisible(false);
              }}
              className="w-full px-2.5 py-1.5 rounded-xl hover:bg-secondary flex items-center gap-2 transition-colors text-left"
            >
              <List className="w-4 h-4 text-cyan-500" />
              <span>Madde İşaretli Liste {editor.isActive('bulletList') ? '(Kaldır)' : ''}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                editor.chain().focus().toggleOrderedList().run();
                setVisible(false);
              }}
              className="w-full px-2.5 py-1.5 rounded-xl hover:bg-secondary flex items-center gap-2 transition-colors text-left"
            >
              <ListOrdered className="w-4 h-4 text-indigo-500" />
              <span>Numaralı Liste {editor.isActive('orderedList') ? '(Kaldır)' : ''}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                editor.chain().focus().toggleTaskList().run();
                setVisible(false);
              }}
              className="w-full px-2.5 py-1.5 rounded-xl hover:bg-secondary flex items-center gap-2 transition-colors text-left"
            >
              <ListChecks className="w-4 h-4 text-teal-500" />
              <span>Görev Listesi {editor.isActive('taskList') ? '(Kaldır)' : ''}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                editor.chain().focus().toggleCodeBlock().run();
                setVisible(false);
              }}
              className="w-full px-2.5 py-1.5 rounded-xl hover:bg-secondary flex items-center gap-2 transition-colors text-left"
            >
              <FileCode2 className="w-4 h-4 text-purple-500" />
              <span>Kod Bloğu {editor.isActive('codeBlock') ? '(Kaldır)' : ''}</span>
            </button>

            {/* Biçim Temizle */}
            <button
              type="button"
              onClick={() => {
                editor.chain().focus().unsetAllMarks().clearNodes().run();
                setVisible(false);
              }}
              className="w-full px-2.5 py-1.5 rounded-xl hover:bg-secondary flex items-center gap-2 transition-colors text-left"
            >
              <RemoveFormatting className="w-4 h-4 text-red-500" />
              <span>Biçimlendirmeyi Temizle</span>
            </button>

            {/* Tablo Seçenekleri */}
            {editor.isActive('table') && (
              <>
                <div className="h-px bg-border my-1" />
                <div className="px-2.5 py-1 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                  Tablo İşlemleri
                </div>

                <button
                  type="button"
                  onClick={() => {
                    editor.chain().focus().addRowAfter().run();
                    setVisible(false);
                  }}
                  className="w-full px-2.5 py-1.5 rounded-xl hover:bg-secondary flex items-center gap-2 transition-colors text-left"
                >
                  <Rows3 className="w-4 h-4 text-emerald-500" />
                  <span>Alta Satır Ekle</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    editor.chain().focus().addColumnAfter().run();
                    setVisible(false);
                  }}
                  className="w-full px-2.5 py-1.5 rounded-xl hover:bg-secondary flex items-center gap-2 transition-colors text-left"
                >
                  <Columns3 className="w-4 h-4 text-blue-500" />
                  <span>Sağa Sütun Ekle</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    editor.chain().focus().mergeCells().run();
                    setVisible(false);
                  }}
                  className="w-full px-2.5 py-1.5 rounded-xl hover:bg-secondary flex items-center gap-2 transition-colors text-left"
                >
                  <Combine className="w-4 h-4 text-indigo-500" />
                  <span>Hücreleri Birleştir</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    editor.chain().focus().splitCell().run();
                    setVisible(false);
                  }}
                  className="w-full px-2.5 py-1.5 rounded-xl hover:bg-secondary flex items-center gap-2 transition-colors text-left"
                >
                  <Split className="w-4 h-4 text-amber-500" />
                  <span>Hücreyi Böl</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const hasNoBorders = editor.getAttributes('table').noBorders;
                    editor.chain().focus().updateAttributes('table', { noBorders: !hasNoBorders }).run();
                    setVisible(false);
                  }}
                  className="w-full px-2.5 py-1.5 rounded-xl hover:bg-secondary flex items-center gap-2 transition-colors text-left"
                >
                  <Eye className="w-4 h-4 text-orange-500" />
                  <span>
                    {editor.getAttributes('table').noBorders
                      ? 'Tablo Çizgilerini Göster'
                      : 'Tablo Çizgilerini Gizle'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    editor.chain().focus().deleteTable().run();
                    setVisible(false);
                  }}
                  className="w-full px-2.5 py-1.5 rounded-xl hover:bg-red-500/10 text-red-500 flex items-center gap-2 transition-colors text-left font-medium"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Tabloyu Sil</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
