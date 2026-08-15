'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useEditor, EditorContent, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import TextStyle from '@tiptap/extension-text-style';
import Color from '@tiptap/extension-color';
import FontFamily from '@tiptap/extension-font-family';
import TextAlign from '@tiptap/extension-text-align';
import Highlight from '@tiptap/extension-highlight';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import CharacterCount from '@tiptap/extension-character-count';

// Table Extensions
import { TableExtension, TableRowExtension, TableCellExtension, TableHeaderExtension } from './extensions/TableExtension';

// Code Block with Lowlight (replaces Monaco)
import { CodeBlockExtension, lowlight } from './extensions/CodeBlockExtension';

// Collapsible Heading Extension (Word style foldable H1-H6)
import { CollapsibleHeadingExtension } from './extensions/CollapsibleHeadingExtension';

// FontSize extension for text size control
import { FontSizeExtension } from './extensions/FontSizeExtension';

// Custom TipTap Extensions (kept)
import { CustomImageExtension } from './extensions/CustomImageExtension';
import { MermaidExtension } from './extensions/MermaidExtension';
import { PageBreakExtension } from './extensions/PageBreakExtension';

// AI Markdown support
import { MarkdownExtension } from './utils/markdownToTiptap';

// Context Menu, Ribbon Toolbar & Custom CSS & Export Helpers
import TableFloatingToolbar from './nodes/TableFloatingToolbar';
import EditorContextMenu from './EditorContextMenu';
import RibbonToolbar from './RibbonToolbar';
import EditorSearchModal from './EditorSearchModal';
import { extractSelectionFormat, applyFormatToSelection, type CopiedFormat } from './utils/formatPainter';
import './styles/editor.css';
import { exportToPdf } from './utils/exportToPdf';
import { exportToDocx } from './utils/exportToDocx';
import { sanitizeWordHtml } from './utils/importDocument';

// Firebase image upload for drag-drop
import { uploadEditorImage } from '@/lib/firebase/storage-utils';

// Icons
import {
  CheckCircle2,
  FileType,
  FileText,
  Scissors,
  LayoutGrid,
  Type,
  Hash,
  Loader2,
  AlertCircle,
} from 'lucide-react';

import { useToast } from '@/components/ui/toast';

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  readOnly?: boolean;
  coverImage?: string | null;
  onCoverImageChange?: (url: string | null) => void;
  autoSaveStatus?: 'idle' | 'saving' | 'saved' | 'error';
  lastSavedAt?: Date | null;
  onPublish?: () => void;
  onSaveDraft?: () => void;
  isPending?: boolean;
  publishButtonText?: string;
}


/**
 * Detect whether a string is TipTap JSON or HTML
 */
import type { JSONContent } from '@tiptap/core';

function isJsonContent(content: string): boolean {
  if (!content) return false;
  const trimmed = content.trim();
  return trimmed.startsWith('{') && trimmed.includes('"type"');
}

function parseContent(content: string): JSONContent | string {
  if (!content) return '';
  if (isJsonContent(content)) {
    try {
      const parsed = JSON.parse(content);
      
      // MIGRATION: Block to Inline CustomImage & Remove pageBreak
      if (parsed.type === 'doc' && Array.isArray(parsed.content)) {
        parsed.content = parsed.content
          .filter((node: { type?: string }) => node.type !== 'pageBreak');
      }
      
      return parsed;
    } catch {
      return content; // Fallback to HTML
    }
  }
  return content; // HTML string — TipTap handles this natively
}

export default function RichTextEditor({
  value,
  onChange,
  placeholder = 'Harika içeriklerinizi yazmaya başlayın...',
  readOnly = false,
  coverImage,
  onCoverImageChange,
  autoSaveStatus,
  lastSavedAt,
  onPublish,
  onSaveDraft,
  isPending = false,
  publishButtonText,
}: RichTextEditorProps) {

  const { toast } = useToast();
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // Format Painter state
  const [copiedFormat, setCopiedFormat] = useState<CopiedFormat | null>(null);
  const [isFormatPainterActive, setIsFormatPainterActive] = useState(false);
  const [isCaptionFocused, setIsCaptionFocused] = useState(false);

  // Listen for image caption focus events to make top toolbar transparent
  useEffect(() => {
    const handleCaptionFocusEvent = (e: Event) => {
      const customEvent = e as CustomEvent<{ focused: boolean }>;
      setIsCaptionFocused(!!customEvent.detail?.focused);
    };

    const handlePointerDownGlobal = (e: MouseEvent | TouchEvent) => {
      const target = e.target as HTMLElement;
      if (
        !target.closest('[data-caption-area="true"]') &&
        !target.closest('.editor-caption-input') &&
        !target.closest('.caption-context-menu')
      ) {
        setIsCaptionFocused(false);
      }
    };

    window.addEventListener('editor-caption-focus', handleCaptionFocusEvent);
    document.addEventListener('pointerdown', handlePointerDownGlobal);

    return () => {
      window.removeEventListener('editor-caption-focus', handleCaptionFocusEvent);
      document.removeEventListener('pointerdown', handlePointerDownGlobal);
    };
  }, []);

  /**
   * Handle image drop onto editor
   */
  const handleImageDrop = useCallback(async (file: File, editor: Editor) => {
    try {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result as string;
        editor
          .chain()
          .focus()
          .setCustomImage({
            src: dataUrl,
            alt: file.name,
            alignment: 'center',
            isUploading: false,
            uploadProgress: 100,
          })
          .run();
      };
      reader.readAsDataURL(file);
    } catch (err: unknown) {
      console.error('Görsel ekleme hatası:', err);
      toast('Görsel sürüklenirken bir hata oluştu.', 'error');
    }
  }, [toast]);

  const editor = useEditor({
    immediatelyRender: false,
    editable: !readOnly,
    extensions: [
      StarterKit.configure({
        heading: false, // Replaced by CollapsibleHeadingExtension (H1-H6)
        codeBlock: false, // Replaced by CodeBlockLowlight
      }),
      CollapsibleHeadingExtension,
      Underline,
      TextStyle,
      Color,
      FontFamily,
      FontSizeExtension,
      Highlight.configure({ multicolor: true }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      TaskList,
      TaskItem.configure({ nested: true }),
      CharacterCount,
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: 'editor-link',
        },
      }),
      Placeholder.configure({ placeholder }),
      // Table
      TableExtension.extend({ draggable: true }),
      TableRowExtension,
      TableCellExtension,
      TableHeaderExtension,
      // Code block with syntax highlighting
      CodeBlockExtension.extend({ draggable: true }).configure({
        lowlight,
        defaultLanguage: 'javascript',
      }),
      // Custom Node Extensions (kept)
      CustomImageExtension,
      MermaidExtension,
      PageBreakExtension, // Required to avoid crashes on old documents
      // Markdown paste/copy support for AI outputs
      MarkdownExtension,
    ],
    content: parseContent(value),
    editorProps: {
      attributes: {
        class:
          'prose prose-lg dark:prose-invert max-w-none focus:outline-none min-h-[500px] text-foreground font-sans leading-relaxed selection:bg-red-500/20',
      },
      // Drag-and-drop image upload
      handleDrop: (view, event, slice, moved) => {
        if (!moved && event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files.length > 0) {
          const file = event.dataTransfer.files[0];
          if (file.type.startsWith('image/')) {
            event.preventDefault();
            if (editor) handleImageDrop(file, editor);
            return true;
          }
        }
        return false;
      },
      // Sanitize pasted HTML from MS Word or other sources
      transformPastedHTML: (html) => {
        return sanitizeWordHtml(html);
      },
      // Paste image upload
      handlePaste: (view, event) => {
        if (event.clipboardData && event.clipboardData.files && event.clipboardData.files.length > 0) {
          const file = event.clipboardData.files[0];
          if (file.type.startsWith('image/')) {
            event.preventDefault();
            if (editor) handleImageDrop(file, editor);
            return true;
          }
        }
        return false;
      },
    },
    onUpdate: ({ editor }) => {
      setSaveStatus('saving');

      // Save as JSON format (new articles)
      const jsonContent = JSON.stringify(editor.getJSON());
      onChange(jsonContent);
      setSaveStatus('saved');
      
      // Debounced local storage saving
      if (typeof window !== 'undefined') {
        const DRAFT_KEY = 'editor-draft';
        const win = window as unknown as { saveTimer?: ReturnType<typeof setTimeout> };
        if (win.saveTimer) clearTimeout(win.saveTimer);
        win.saveTimer = setTimeout(() => {
          localStorage.setItem(DRAFT_KEY, jsonContent);
        }, 500);
      }
    },
  });

  const handleToggleFormatPainter = useCallback(() => {
    if (!editor) return;

    if (isFormatPainterActive) {
      setIsFormatPainterActive(false);
      setCopiedFormat(null);
      toast('Biçim boyacısı kapatıldı.', 'info');
    } else {
      const format = extractSelectionFormat(editor);
      setCopiedFormat(format);
      setIsFormatPainterActive(true);
      toast('Biçim kopyalandı! Şimdi uygulamak istediğiniz metni seçin.', 'success');
    }
  }, [editor, isFormatPainterActive, toast]);

  useEffect(() => {
    if (!editor) return;

    const handleSelectionUpdate = () => {
      if (isFormatPainterActive && copiedFormat && !editor.state.selection.empty) {
        applyFormatToSelection(editor, copiedFormat);
        setIsFormatPainterActive(false);
        setCopiedFormat(null);
        toast('Biçim başarıyla aktarıldı!', 'success');
      }
    };

    editor.on('selectionUpdate', handleSelectionUpdate);
    return () => {
      editor.off('selectionUpdate', handleSelectionUpdate);
    };
  }, [editor, isFormatPainterActive, copiedFormat, toast]);

  // Sync external value changes and load initial draft
  useEffect(() => {
    if (editor && !editor.isDestroyed) {
      const currentJson = JSON.stringify(editor.getJSON());
      if (value !== currentJson && !editor.isFocused) {
        editor.commands.setContent(parseContent(value));
      }
    }
  }, [value, editor]);

  // Load draft on mount if empty
  useEffect(() => {
    if (editor && !editor.isDestroyed && (!value || value === '' || value === '<p></p>' || value === '{"type":"doc","content":[{"type":"paragraph"}]}')) {
      const DRAFT_KEY = 'editor-draft';
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) {
        try {
          editor.commands.setContent(parseContent(saved));
        } catch {}
      }
    }
  }, [editor]); // Run only when editor initializes

  // beforeunload event listener
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (saveStatus === 'saving' || editor?.getText().trim()) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [saveStatus, editor]);

  // Character and word counts from CharacterCount extension
  const charCount = editor?.storage.characterCount?.characters() ?? 0;
  const wordCount = editor?.storage.characterCount?.words() ?? 0;

  // Ctrl+F / Cmd+F Keyboard Shortcut for Word Search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <EditorContextMenu
      editor={editor}
      isFormatPainterActive={isFormatPainterActive}
      onToggleFormatPainter={handleToggleFormatPainter}
    >
      <div
        className={`w-full max-w-full flex flex-col rounded-3xl border border-border bg-card shadow-2xl transition-all ${
          isFullscreen ? 'fixed inset-0 z-50 rounded-none border-none overflow-y-auto' : 'relative h-auto'
        }`}
      >
        {/* 1. MS WORD STYLE RIBBON TOOLBAR */}
        <RibbonToolbar
          editor={editor}
          isFullscreen={isFullscreen}
          onToggleFullscreen={() => setIsFullscreen(!isFullscreen)}
          onOpenSearch={() => setIsSearchOpen(true)}
          isFormatPainterActive={isFormatPainterActive}
          onToggleFormatPainter={handleToggleFormatPainter}
          onPublish={onPublish}
          onSaveDraft={onSaveDraft}
          isPending={isPending}
          publishButtonText={publishButtonText}
          isCaptionFocused={isCaptionFocused}
        />


        {/* 2. FLOATING WORD SEARCH & REPLACE MODAL (Ctrl + F) */}
        <EditorSearchModal
          editor={editor}
          isOpen={isSearchOpen}
          onClose={() => setIsSearchOpen(false)}
        />

        {/* 3. TIPTAP WRITING CANVAS (CONTINUOUS MODE) */}
        <div
          id="editor-print-container"
          className={`w-full print-area ${
            isFullscreen ? 'flex-1 overflow-y-auto' : 'h-auto overflow-visible'
          } bg-background/50 py-10 px-4 sm:px-8`}
        >
          <div className="max-w-[850px] mx-auto">
            <TableFloatingToolbar editor={editor} />
            <EditorContent editor={editor} />
          </div>
        </div>

        {/* 4. FOOTER STATUS BAR — Always visible page info, character/word count and export buttons */}
        <div className="bg-card border-t border-border px-4 py-2 flex flex-col sm:flex-row items-center justify-between text-xs text-muted-foreground select-none gap-2">
          <div className="flex items-center gap-4">
            {/* Status Info */}
            <div className="flex items-center gap-3 font-mono text-[11px]">
              <span className="flex items-center gap-1 text-blue-400">
                <LayoutGrid className="w-3 h-3" /> ideora CMS
              </span>
              <span className="flex items-center gap-1">
                <Scissors className="w-3 h-3 text-purple-400" /> Sürekli Akış
              </span>
            </div>

            <div className="h-3 w-px bg-border" />

            {/* Character & Word Count — ALWAYS VISIBLE */}
            <div className="flex items-center gap-3 font-mono text-[11px]">
              <span className="flex items-center gap-1">
                <Type className="w-3 h-3 text-amber-400" />
                <strong className="text-foreground">{charCount}</strong> karakter
              </span>
              <span className="flex items-center gap-1">
                <Hash className="w-3 h-3 text-emerald-400" />
                <strong className="text-foreground">{wordCount}</strong> kelime
              </span>
            </div>
          </div>

          {/* QUICK EXPORT ACTION BUTTONS */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={async () => {
                try {
                  toast('PDF dokümanı hazırlanıyor ve indiriliyor...', 'info');
                  const ok = await exportToPdf(editor || 'editor-print-container', 'ideora-makale.pdf');
                  if (ok) {
                    toast('PDF başarıyla indirildi.', 'success');
                  } else {
                    toast('PDF indirilirken bir sorun oluştu.', 'error');
                  }
                } catch (e) {
                  toast('PDF indirilirken bir hata oluştu.', 'error');
                }
              }}
              className="px-2.5 py-1 rounded-lg bg-red-500/10 hover:bg-red-500 text-red-400 hover:text-white border border-red-500/30 text-xs font-medium flex items-center gap-1.5 transition-all"
            >
              <FileType className="w-3.5 h-3.5" />
              <span>PDF İndir</span>
            </button>

            <button
              type="button"
              onClick={async () => {
                try {
                  toast('Word (.docx) dokümanı hazırlanıyor ve indiriliyor...', 'info');
                  const ok = await exportToDocx(editor || '', 'ideora-makale.docx');
                  if (ok) {
                    toast('Word dosyası başarıyla indirildi.', 'success');
                  } else {
                    toast('Word dosyası indirilirken bir sorun oluştu.', 'error');
                  }
                } catch (e) {
                  toast('Word dosyası indirilirken bir hata oluştu.', 'error');
                }
              }}
              className="px-2.5 py-1 rounded-lg bg-blue-500/10 hover:bg-blue-500 text-blue-400 hover:text-white border border-blue-500/30 text-xs font-medium flex items-center gap-1.5 transition-all"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Word (.docx) İndir</span>
            </button>
          </div>
        </div>
      </div>
    </EditorContextMenu>
  );
}
