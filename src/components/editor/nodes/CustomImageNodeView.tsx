'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { NodeViewWrapper, NodeViewProps } from '@tiptap/react';
import {
  Loader2,
  Trash2,
  AlignLeft,
  AlignCenter,
  AlignRight,
  MessageSquare,
  Sparkles,
  Link2,
  RefreshCw,
  Frame,
  Smile,
  ExternalLink,
  GripVertical,
  Scissors,
  Lock,
  Unlock,
  MoveUp,
  MoveDown,
  WrapText,
  Maximize2,
  Minimize2,
  Check,
  X,
  Palette,
  Type,
  FileType,
} from 'lucide-react';
import { deleteEditorImage, uploadEditorImage } from '@/lib/firebase/storage-utils';
import ImageStudioModal from './ImageStudioModal';

const EMOJI_BADGES = ['🚀', '⭐', '💡', '🔥', '🏆', '📌', '❤️', '✅', '⚡', '🎉'];

const FRAME_OPTIONS = [
  { id: 'rounded', label: 'Yuvarlatılmış', class: 'rounded-3xl border border-border/80 shadow-lg' },
  { id: 'none', label: 'Sade', class: 'rounded-none border-none shadow-none' },
  { id: 'glass', label: 'Cam (Glass)', class: 'image-frame-glass' },
  { id: 'polaroid', label: 'Polaroid Kart', class: 'image-frame-polaroid' },
  { id: 'neon', label: 'Neon Bordo', class: 'image-frame-neon' },
  { id: 'shadow', label: '3D Gölge', class: 'rounded-xl border border-border shadow-2xl' },
  { id: 'border', label: 'Çerçeveli', class: 'rounded-2xl border-4 border-primary/40 shadow-md' },
];

export default function CustomImageNodeView(props: NodeViewProps) {
  const { node, updateAttributes, deleteNode, selected, editor, getPos } = props;
  const {
    src,
    alt,
    caption,
    captionTextColor = '',
    captionFontSize = '12px',
    captionBold = false,
    captionItalic = true,
    captionUnderline = false,
    captionStrikethrough = false,
    captionFontFamily = 'inherit',
    captionOpacity = 100,
    captionTransform = 'none',
    href,
    emojiBadge,
    borderStyle = 'rounded',
    isUploading,
    uploadProgress,
    storagePath,
    alignment = 'center',
    width = 500,
    height,
    aspectRatioLocked = true,
    rotation = 0,
    flipH = false,
    flipV = false,
    brightness = 100,
    contrast = 100,
    saturation = 100,
    blur = 0,
    sepia = 0,
    grayscale = 0,
  } = node.attrs;

  const [showCaptionInput, setShowCaptionInput] = useState<boolean>(!!caption);
  const [showLinkInput, setShowLinkInput] = useState<boolean>(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState<boolean>(false);
  const [showFramePicker, setShowFramePicker] = useState<boolean>(false);
  const [isStudioOpen, setIsStudioOpen] = useState<boolean>(false);

  // --- Caption Context Menu State & Ref ---
  const [showCaptionContextMenu, setShowCaptionContextMenu] = useState(false);
  const [captionMenuPosition, setCaptionMenuPosition] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const captionMenuRef = useRef<HTMLDivElement>(null);
  const captionInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutsideCaptionMenu = (e: MouseEvent) => {
      if (captionMenuRef.current && !captionMenuRef.current.contains(e.target as Node)) {
        setShowCaptionContextMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutsideCaptionMenu);
    return () => {
      document.removeEventListener('mousedown', handleClickOutsideCaptionMenu);
    };
  }, []);

  const notifyCaptionFocus = (focused: boolean) => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('editor-caption-focus', { detail: { focused } })
      );
    }
  };

  const handleCaptionContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    notifyCaptionFocus(true);

    const screenWidth = window.innerWidth;
    const screenHeight = window.innerHeight;
    const menuWidth = 285;
    const menuHeight = 440;

    const x = e.clientX + menuWidth > screenWidth ? Math.max(10, e.clientX - menuWidth) : e.clientX;
    const y = e.clientY + menuHeight > screenHeight ? Math.max(10, e.clientY - menuHeight) : e.clientY;

    setCaptionMenuPosition({ x, y });
    setShowCaptionContextMenu(true);
  };

  const captionStyle: React.CSSProperties = {
    color: captionTextColor || undefined,
    fontSize: captionFontSize || '12px',
    fontWeight: captionBold ? 'bold' : 'normal',
    fontStyle: captionItalic ? 'italic' : 'normal',
    textDecoration: [
      captionUnderline ? 'underline' : '',
      captionStrikethrough ? 'line-through' : '',
    ].filter(Boolean).join(' ') || 'none',
    fontFamily: captionFontFamily !== 'inherit' ? captionFontFamily : undefined,
    opacity: captionOpacity !== undefined ? Number(captionOpacity) / 100 : 1,
    textTransform: captionTransform !== 'none' ? (captionTransform as any) : undefined,
  };

  const fileInputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const imgElementRef = useRef<HTMLImageElement>(null);

  // --- Natural Dimensions & Aspect Ratio State ---
  const [naturalDimensions, setNaturalDimensions] = useState<{ width: number; height: number } | null>(null);

  useEffect(() => {
    if (src) {
      const img = new window.Image();
      img.src = src;
      img.onload = () => {
        setNaturalDimensions({ width: img.naturalWidth, height: img.naturalHeight });
      };
    }
  }, [src]);

  // --- POINTER EVENTS BASED 8-POINT RESIZE ENGINE (MS WORD STYLE) ---
  const [isResizing, setIsResizing] = useState(false);

  const handlePointerDownResize = (
    e: React.PointerEvent<HTMLDivElement>,
    direction: 'tl' | 'tc' | 'tr' | 'cr' | 'br' | 'bc' | 'bl' | 'cl'
  ) => {
    e.preventDefault();
    e.stopPropagation();

    const targetElement = e.currentTarget;
    targetElement.setPointerCapture(e.pointerId);

    setIsResizing(true);

    const parentContainerWidth = containerRef.current?.parentElement?.clientWidth || window.innerWidth || 800;
    const startX = e.clientX;
    const startY = e.clientY;

    const currentNumericWidth = typeof width === 'number' ? width : parseFloat(width) || 500;
    const startWidth = Math.min(currentNumericWidth, parentContainerWidth);

    const aspect = naturalDimensions
      ? naturalDimensions.width / naturalDimensions.height
      : (imgElementRef.current?.clientWidth || 500) / (imgElementRef.current?.clientHeight || 300);

    const currentNumericHeight = typeof node.attrs.height === 'number'
      ? node.attrs.height
      : Math.round(startWidth / (aspect || 1.33));
    const startHeight = currentNumericHeight;

    const handlePointerMove = (moveEvent: PointerEvent) => {
      const deltaX = moveEvent.clientX - startX;
      const deltaY = moveEvent.clientY - startY;

      let calculatedWidth = startWidth;
      let calculatedHeight = startHeight;
      const isShiftPressed = moveEvent.shiftKey;

      // ----------------------------------------------------
      // 1. SIDE HANDLES (Direct single-axis transformation)
      // ----------------------------------------------------
      if (direction === 'cr') {
        // Right edge drag -> Left edge stationary
        calculatedWidth = startWidth + deltaX;
        calculatedHeight = startHeight;
      } else if (direction === 'cl') {
        // Left edge drag -> Right edge stationary
        calculatedWidth = startWidth - deltaX;
        calculatedHeight = startHeight;
      } else if (direction === 'bc') {
        // Bottom edge drag -> Top edge stationary
        calculatedWidth = startWidth;
        calculatedHeight = startHeight + deltaY;
      } else if (direction === 'tc') {
        // Top edge drag -> Bottom edge stationary
        calculatedWidth = startWidth;
        calculatedHeight = startHeight - deltaY;
      }

      // ----------------------------------------------------
      // 2. CORNER HANDLES (MS Word style: Shift key for proportional aspect ratio)
      // ----------------------------------------------------
      else if (direction === 'br') {
        calculatedWidth = startWidth + deltaX;
        calculatedHeight = isShiftPressed
          ? Math.round(calculatedWidth / (aspect || 1.33))
          : startHeight + deltaY;
      } else if (direction === 'bl') {
        calculatedWidth = startWidth - deltaX;
        calculatedHeight = isShiftPressed
          ? Math.round(calculatedWidth / (aspect || 1.33))
          : startHeight + deltaY;
      } else if (direction === 'tr') {
        calculatedWidth = startWidth + deltaX;
        calculatedHeight = isShiftPressed
          ? Math.round(calculatedWidth / (aspect || 1.33))
          : startHeight - deltaY;
      } else if (direction === 'tl') {
        calculatedWidth = startWidth - deltaX;
        calculatedHeight = isShiftPressed
          ? Math.round(calculatedWidth / (aspect || 1.33))
          : startHeight - deltaY;
      }

      // Constraints
      const minW = 60;
      const minH = 40;
      const maxW = parentContainerWidth;

      const finalW = Math.max(minW, Math.min(calculatedWidth, maxW));
      const finalH = Math.max(minH, calculatedHeight);

      const updatedAttrs: Record<string, any> = {
        width: Math.round(finalW),
      };

      if (direction === 'bc' || direction === 'tc' || direction === 'br' || direction === 'bl' || direction === 'tr' || direction === 'tl') {
        updatedAttrs.height = Math.round(finalH);
      } else if (direction === 'cr' || direction === 'cl') {
        // Keep height fixed at startHeight during side drags so bottom doesn't jump or shrink!
        updatedAttrs.height = Math.round(startHeight);
      }

      updateAttributes(updatedAttrs);
    };

    const handlePointerUp = (upEvent: PointerEvent) => {
      setIsResizing(false);
      try {
        targetElement.releasePointerCapture(upEvent.pointerId);
      } catch {}
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
  };

  // --- QUICK WIDTH PRESET BUTTONS ---
  const handleApplyWidthPreset = (presetPercent: number) => {
    const parentContainerWidth = containerRef.current?.parentElement?.clientWidth || 800;
    const targetWidth = Math.round((parentContainerWidth * presetPercent) / 100);
    updateAttributes({ width: targetWidth });
  };

  // --- MOVE NODE UP / DOWN PARAGRAPH CONTROLS FOR MOBILE ---
  const handleMoveNode = (direction: 'up' | 'down') => {
    if (typeof getPos !== 'function' || !editor) return;
    const pos = getPos();
    if (pos === undefined || pos === null) return;

    const tr = editor.state.tr;
    const doc = editor.state.doc;
    const currentNode = doc.nodeAt(pos);
    if (!currentNode) return;

    const nodeSize = currentNode.nodeSize;

    if (direction === 'up' && pos > 0) {
      const prevPos = doc.resolve(pos).before();
      const prevNode = doc.nodeAt(prevPos);
      if (prevNode) {
        tr.delete(pos, pos + nodeSize);
        tr.insert(prevPos, currentNode);
        editor.view.dispatch(tr);
      }
    } else if (direction === 'down') {
      const nextPos = pos + nodeSize;
      if (nextPos < doc.content.size) {
        const nextNode = doc.nodeAt(nextPos);
        if (nextNode) {
          const insertPos = nextPos + nextNode.nodeSize;
          tr.insert(insertPos, currentNode);
          tr.delete(pos, pos + nodeSize);
          editor.view.dispatch(tr);
        }
      }
    }
  };

  // --- TOUCH SWIPE TO MOVE NODE BETWEEN PARAGRAPHS (MOBILE) ---
  const touchStartY = useRef<number | null>(null);

  const handleTouchStartNodeMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 1) {
      touchStartY.current = e.touches[0].clientY;
    }
  };

  const handleTouchMoveNode = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartY.current === null) return;
    const currentY = e.touches[0].clientY;
    const diffY = currentY - touchStartY.current;

    // Threshold of 45px drag distance to jump a paragraph
    if (Math.abs(diffY) > 45) {
      if (diffY < 0) {
        handleMoveNode('up');
      } else {
        handleMoveNode('down');
      }
      touchStartY.current = currentY;
    }
  };

  const handleTouchEndNodeMove = () => {
    touchStartY.current = null;
  };

  // --- DELETE & REPLACE HANDLERS ---
  const handleDelete = async () => {
    if (storagePath) {
      await deleteEditorImage(storagePath);
    }
    deleteNode();
  };

  const handleReplaceImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const file = files[0];
    e.target.value = '';

    updateAttributes({ isUploading: true, uploadProgress: 10 });
    try {
      const uploadResult = await uploadEditorImage(file, 'editor-images', (progress) => {
        updateAttributes({ uploadProgress: progress });
      });
      updateAttributes({
        src: uploadResult.url,
        storagePath: uploadResult.storagePath,
        isUploading: false,
        uploadProgress: 100,
        alt: file.name,
      });
    } catch (err: unknown) {
      console.error('Resim değiştirme başarısız:', err);
      updateAttributes({ isUploading: false });
      alert((err as Error)?.message || 'Resim yükleme şu anda gerçekleştirilemiyor.');
    }
  };

  // --- STUDIO SAVE CALLBACK ---
  const handleStudioSave = async (processedBlob: Blob) => {
    const file = new File([processedBlob], `edited-${Date.now()}.jpg`, { type: 'image/jpeg' });
    updateAttributes({ isUploading: true, uploadProgress: 10 });
    try {
      const uploadResult = await uploadEditorImage(file, 'editor-images', (progress) => {
        updateAttributes({ uploadProgress: progress });
      });
      updateAttributes({
        src: uploadResult.url,
        storagePath: uploadResult.storagePath,
        isUploading: false,
        uploadProgress: 100,
      });
    } catch (err) {
      console.error('Fotoğraf stüdyosu kaydı yüklenemedi:', err);
      alert('İşlenen fotoğraf sunucuya yüklenemedi.');
      updateAttributes({ isUploading: false });
    }
  };

  // --- STYLING & CLASSES ---
  const selectedFrameClass =
    FRAME_OPTIONS.find((f) => f.id === borderStyle)?.class || 'rounded-3xl border border-border/80 shadow-lg';

  // --- CONTAINER WIDTH CALCULATION FIX ---
  const getContainerWidthCss = () => {
    if (alignment === 'full-bleed') return '100%';
    if (!width || width === '100%' || width === '100') return '100%';
    if (typeof width === 'string' && width.endsWith('%')) return width;
    
    const parsed = typeof width === 'number' ? width : parseFloat(width);
    if (!isNaN(parsed) && parsed > 100) {
      return `${parsed}px`;
    }
    return '100%';
  };

  // Render CSS filters and transforms on the image tag
  const filtersCss = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%) blur(${blur}px) sepia(${sepia}%) grayscale(${grayscale}%)`;
  const transformCss = `rotate(${rotation}deg) scaleX(${flipH ? -1 : 1}) scaleY(${flipV ? -1 : 1})`;

  // Resolution Tag Helper
  const getResolutionTag = (w: number) => {
    if (w >= 1000) return '4K / Ultra HD';
    if (w >= 700) return 'Full HD 1080p';
    if (w >= 450) return 'HD 720p';
    return 'Standart SD';
  };

  return (
    <NodeViewWrapper
      ref={containerRef}
      data-alignment={alignment}
      className={`select-none group relative my-4 transition-all duration-150 ${
        alignment === 'float-left'
          ? 'float-left mr-6 mb-4 clear-none'
          : alignment === 'float-right'
          ? 'float-right ml-6 mb-4 clear-none'
          : alignment === 'left'
          ? 'mx-0 mr-auto block'
          : alignment === 'right'
          ? 'mx-0 ml-auto block'
          : alignment === 'full-bleed'
          ? 'w-full block mx-0'
          : 'mx-auto block text-center'
      }`}
      style={{
        width: getContainerWidthCss(),
        height: typeof height === 'number' ? `${height}px` : 'auto',
        maxWidth: '100%',
      }}
    >
      <div
        className={`relative inline-block w-full ${
          selected ? 'ring-2 ring-[#8b2635] ring-offset-2 ring-offset-background rounded-3xl' : ''
        }`}
        style={{
          height: typeof height === 'number' ? `${height}px` : 'auto',
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleReplaceImage}
        />

        {isUploading ? (
          <div className="w-full min-h-[200px] rounded-3xl border-2 border-dashed border-blue-500/60 bg-slate-900/90 backdrop-blur-xl p-6 flex flex-col items-center justify-center gap-4 shadow-2xl animate-in zoom-in-95">
            <div className="relative flex items-center justify-center">
              <Loader2 className="w-12 h-12 text-blue-500 animate-spin" />
              <span className="absolute font-mono text-[11px] font-bold text-white">
                %{uploadProgress || 10}
              </span>
            </div>
            <div className="text-center space-y-2 max-w-xs w-full">
              <p className="text-xs font-semibold text-white flex items-center justify-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400 animate-bounce" />
                <span>Görsel Yükleniyor... %{uploadProgress || 10}</span>
              </p>
              <div className="w-full bg-slate-800 rounded-full h-2.5 overflow-hidden border border-slate-700 p-0.5">
                <div
                  className="bg-gradient-to-r from-blue-600 via-indigo-500 to-emerald-400 h-full rounded-full transition-all duration-300 ease-out"
                  style={{ width: `${uploadProgress || 10}%` }}
                />
              </div>
              <p className="text-[10px] text-slate-400">Cihazınızdan aktarılıyor, lütfen bekleyin...</p>
            </div>
          </div>
        ) : (
          <div
            className={`relative bg-card overflow-visible ${
              isResizing ? '' : 'transition-all duration-200'
            } ${selectedFrameClass}`}
            style={{
              width: typeof width === 'number' ? `${width}px` : width || '100%',
              height: typeof node.attrs.height === 'number' ? `${node.attrs.height}px` : 'auto',
            }}
          >
            {/* DRAG HANDLE (DESKTOP) */}
            <div
              data-drag-handle="true"
              className="absolute top-3 left-3 z-40 p-2 bg-[#1a080c]/80 hover:bg-[#8b2635] backdrop-blur-md rounded-xl cursor-grab active:cursor-grabbing text-white opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center shadow-xl border border-white/10"
              title="Tutup Sürükleyerek Paragraflar Arasına Taşı"
            >
              <GripVertical className="w-4 h-4" />
            </div>

            {/* 8-POINT WORD & POWERPOINT STYLE RESIZE HANDLES */}
            {selected && (
              <div className="absolute inset-0 pointer-events-none z-[70] overflow-visible">
                {/* 1. TOP-LEFT */}
                <div
                  onPointerDown={(e) => handlePointerDownResize(e, 'tl')}
                  className="absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full cursor-nwse-resize pointer-events-auto flex items-center justify-center resize-handle-touch"
                  title="Sol Üst Köşe: Sağ Alt Sabit Kalır, İki Yönlü Büyüt/Küçült (Shift: Orantılı)"
                >
                  <div className="w-3.5 h-3.5 bg-white border-2 border-[#8b2635] rounded-full shadow-lg hover:scale-125 transition-transform" />
                </div>

                {/* 2. TOP-CENTER */}
                <div
                  onPointerDown={(e) => handlePointerDownResize(e, 'tc')}
                  className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 cursor-ns-resize pointer-events-auto flex items-center justify-center resize-handle-touch"
                  title="Üst Kenar: Alt Sabit Kalır, Dikey Eksen Daralır/Genişler"
                >
                  <div className="w-5 h-2 bg-white border border-[#8b2635] rounded-full shadow-md hover:scale-125 transition-transform" />
                </div>

                {/* 3. TOP-RIGHT */}
                <div
                  onPointerDown={(e) => handlePointerDownResize(e, 'tr')}
                  className="absolute top-0 right-0 translate-x-1/2 -translate-y-1/2 w-6 h-6 cursor-nesw-resize pointer-events-auto flex items-center justify-center resize-handle-touch"
                  title="Sağ Üst Köşe: Sol Alt Sabit Kalır, İki Yönlü Büyüt/Küçült (Shift: Orantılı)"
                >
                  <div className="w-3.5 h-3.5 bg-white border-2 border-[#8b2635] rounded-full shadow-lg hover:scale-125 transition-transform" />
                </div>

                {/* 4. CENTER-RIGHT */}
                <div
                  onPointerDown={(e) => handlePointerDownResize(e, 'cr')}
                  className="absolute top-1/2 right-0 translate-x-1/2 -translate-y-1/2 w-6 h-6 cursor-ew-resize pointer-events-auto flex items-center justify-center resize-handle-touch"
                  title="Sağ Kenar: Sol Sabit Kalır, Yatay Düzlem Daralır/Genişler"
                >
                  <div className="w-2.5 h-6 bg-white border border-[#8b2635] rounded-full shadow-md hover:scale-125 transition-transform" />
                </div>

                {/* 5. BOTTOM-RIGHT */}
                <div
                  onPointerDown={(e) => handlePointerDownResize(e, 'br')}
                  className="absolute bottom-0 right-0 translate-x-1/2 translate-y-1/2 w-6 h-6 cursor-nwse-resize pointer-events-auto flex items-center justify-center resize-handle-touch"
                  title="Sağ Alt Köşe: Sol Üst Sabit Kalır, İki Yönlü Büyüt/Küçült (Shift: Orantılı)"
                >
                  <div className="w-3.5 h-3.5 bg-white border-2 border-[#8b2635] rounded-full shadow-lg hover:scale-125 transition-transform" />
                </div>

                {/* 6. BOTTOM-CENTER */}
                <div
                  onPointerDown={(e) => handlePointerDownResize(e, 'bc')}
                  className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 w-6 h-6 cursor-ns-resize pointer-events-auto flex items-center justify-center resize-handle-touch"
                  title="Alt Kenar: Üst Sabit Kalır, Dikey Eksen Daralır/Genişler"
                >
                  <div className="w-5 h-2 bg-white border border-[#8b2635] rounded-full shadow-md hover:scale-125 transition-transform" />
                </div>

                {/* 7. BOTTOM-LEFT */}
                <div
                  onPointerDown={(e) => handlePointerDownResize(e, 'bl')}
                  className="absolute bottom-0 left-0 -translate-x-1/2 translate-y-1/2 w-6 h-6 cursor-nesw-resize pointer-events-auto flex items-center justify-center resize-handle-touch"
                  title="Sol Alt Köşe: Sağ Üst Sabit Kalır, İki Yönlü Büyüt/Küçült (Shift: Orantılı)"
                >
                  <div className="w-3.5 h-3.5 bg-white border-2 border-[#8b2635] rounded-full shadow-lg hover:scale-125 transition-transform" />
                </div>

                {/* 8. CENTER-LEFT */}
                <div
                  onPointerDown={(e) => handlePointerDownResize(e, 'cl')}
                  className="absolute top-1/2 left-0 -translate-x-1/2 -translate-y-1/2 w-6 h-6 cursor-ew-resize pointer-events-auto flex items-center justify-center resize-handle-touch"
                  title="Sol Kenar: Sağ Sabit Kalır, Yatay Düzlem Daralır/Genişler"
                >
                  <div className="w-2.5 h-6 bg-white border border-[#8b2635] rounded-full shadow-md hover:scale-125 transition-transform" />
                </div>
              </div>
            )}

            {/* EMOJI BADGE */}
            {emojiBadge && (
              <div className="absolute top-3 right-3 z-20 w-9 h-9 rounded-full bg-[#1a080c]/90 backdrop-blur-md border border-[#8b2635]/40 flex items-center justify-center text-lg shadow-xl animate-in zoom-in-50">
                {emojiBadge}
              </div>
            )}

            {/* LINK BADGE */}
            {href && (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="absolute bottom-3 left-3 z-20 px-2.5 py-1 rounded-full bg-[#8b2635]/90 text-white backdrop-blur-md text-[11px] font-medium flex items-center gap-1.5 shadow-lg hover:bg-[#8b2635] transition-colors"
              >
                <ExternalLink className="w-3 h-3" />
                <span className="max-w-[150px] truncate">{href}</span>
              </a>
            )}

            {/* MAIN FLOATING TOOLBAR (FIXED PINNED ABOVE IMAGE WITH BORDO BRAND DESIGN) */}
            <div
              className={`absolute -top-14 left-1/2 -translate-x-1/2 z-40 transition-all duration-200 bg-[#1a080c]/95 border border-[#8b2635]/40 backdrop-blur-xl rounded-2xl p-1.5 flex items-center gap-1.5 text-white shadow-2xl ${
                selected ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none group-hover:opacity-100 group-hover:scale-100 group-hover:pointer-events-auto'
              }`}
            >
              {/* PHOTO STUDIO (CROP & FILTERS) */}
              <button
                type="button"
                onClick={() => setIsStudioOpen(true)}
                className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#4a1420] to-[#8b2635] hover:from-[#661b2c] hover:to-[#a32e40] text-white font-medium text-xs flex items-center gap-1.5 shadow-md border border-[#8b2635]/40 transition-all"
                title="Fotoğraf Stüdyosu: Kırp, Döndür, Filtre Ekle"
              >
                <Scissors className="w-3.5 h-3.5" />
                <span>Kırp & Filtrele</span>
              </button>



              <div className="w-px h-4 bg-white/20 my-auto" />

              {/* QUICK WIDTH PRESET PILLS */}
              <div className="flex items-center gap-0.5 bg-[#2a0c13]/80 p-0.5 rounded-xl border border-[#8b2635]/30 text-[11px]">
                <button
                  type="button"
                  onClick={() => handleApplyWidthPreset(25)}
                  className="px-1.5 py-0.5 hover:bg-white/20 rounded text-slate-300 font-mono"
                  title="%25 Genişlik"
                >
                  %25
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyWidthPreset(50)}
                  className="px-1.5 py-0.5 hover:bg-white/20 rounded text-slate-300 font-mono"
                  title="%50 Genişlik"
                >
                  %50
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyWidthPreset(75)}
                  className="px-1.5 py-0.5 hover:bg-white/20 rounded text-slate-300 font-mono"
                  title="%75 Genişlik"
                >
                  %75
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyWidthPreset(100)}
                  className="px-1.5 py-0.5 hover:bg-white/20 rounded text-slate-300 font-mono"
                  title="%100 Tam En"
                >
                  %100
                </button>
              </div>

              <div className="w-px h-4 bg-white/20 my-auto" />

              {/* ALIGNMENT & TEXT WRAP MODES */}
              <button
                type="button"
                onClick={() => updateAttributes({ alignment: 'float-left' })}
                className={`p-1.5 rounded-lg hover:bg-white/20 transition-colors ${
                  alignment === 'float-left' ? 'bg-blue-600 text-white' : 'text-slate-300'
                }`}
                title="Metin Solunda Akış (Float Left)"
              >
                <WrapText className="w-3.5 h-3.5 -scale-x-100" />
              </button>

              <button
                type="button"
                onClick={() => updateAttributes({ alignment: 'center' })}
                className={`p-1.5 rounded-lg hover:bg-white/20 transition-colors ${
                  alignment === 'center' ? 'bg-blue-600 text-white' : 'text-slate-300'
                }`}
                title="Ortala (Blok)"
              >
                <AlignCenter className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => updateAttributes({ alignment: 'float-right' })}
                className={`p-1.5 rounded-lg hover:bg-white/20 transition-colors ${
                  alignment === 'float-right' ? 'bg-blue-600 text-white' : 'text-slate-300'
                }`}
                title="Metin Sağında Akış (Float Right)"
              >
                <WrapText className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => updateAttributes({ alignment: 'full-bleed' })}
                className={`p-1.5 rounded-lg hover:bg-white/20 transition-colors ${
                  alignment === 'full-bleed' ? 'bg-blue-600 text-white' : 'text-slate-300'
                }`}
                title="Tam Genişlik Banner"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>

              <div className="w-px h-4 bg-white/20 my-auto" />

              {/* MOBILE PARAGRAPH SHIFT BUTTONS */}
              <button
                type="button"
                onClick={() => handleMoveNode('up')}
                className="p-1.5 rounded-lg hover:bg-white/20 text-slate-300 transition-colors"
                title="Yukarı Paragrafa Taşı"
              >
                <MoveUp className="w-3.5 h-3.5 text-blue-400" />
              </button>
              <button
                type="button"
                onClick={() => handleMoveNode('down')}
                className="p-1.5 rounded-lg hover:bg-white/20 text-slate-300 transition-colors"
                title="Aşağı Paragrafa Taşı"
              >
                <MoveDown className="w-3.5 h-3.5 text-blue-400" />
              </button>

              <div className="w-px h-4 bg-white/20 my-auto" />

              {/* FRAME STYLES DROPDOWN TOGGLE */}
              <button
                type="button"
                onClick={() => setShowFramePicker(!showFramePicker)}
                className="p-1.5 rounded-lg hover:bg-white/20 text-slate-300 transition-colors"
                title="Çerçeve Stili Seç"
              >
                <Frame className="w-3.5 h-3.5" />
              </button>

              {/* REPLACE IMAGE */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="p-1.5 rounded-lg hover:bg-white/20 text-slate-300 transition-colors"
                title="Resmi Değiştir"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>

              {/* LINK */}
              <button
                type="button"
                onClick={() => setShowLinkInput(!showLinkInput)}
                className={`p-1.5 rounded-lg hover:bg-white/20 transition-colors ${
                  href ? 'bg-blue-600 text-white' : 'text-slate-300'
                }`}
                title="Bağlantı Ekle"
              >
                <Link2 className="w-3.5 h-3.5" />
              </button>

              {/* EMOJI BADGE */}
              <button
                type="button"
                onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                className={`p-1.5 rounded-lg hover:bg-white/20 transition-colors ${
                  emojiBadge ? 'bg-[#8b2635] text-white' : 'text-slate-300'
                }`}
                title="Rozet Ekle"
              >
                <Smile className="w-3.5 h-3.5" />
              </button>

              {/* CAPTION */}
              <button
                type="button"
                onClick={() => setShowCaptionInput(!showCaptionInput)}
                className="p-1.5 rounded-lg hover:bg-white/20 text-slate-300 transition-colors"
                title="Açıklama Ekle"
              >
                <MessageSquare className="w-3.5 h-3.5" />
              </button>

              <div className="w-px h-4 bg-white/20 my-auto" />

              {/* DELETE */}
              <button
                type="button"
                onClick={handleDelete}
                className="p-1.5 rounded-lg hover:bg-red-500/80 text-red-300 hover:text-white transition-colors"
                title="Görseli Sil"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* FRAME PICKER DROPDOWN */}
            {showFramePicker && (
              <div className="absolute top-14 right-3 z-40 bg-slate-900/95 backdrop-blur-xl border border-white/20 rounded-2xl p-2 flex flex-col gap-1 shadow-2xl animate-in fade-in w-48 text-xs text-white">
                <span className="text-[11px] font-semibold text-slate-400 px-2 py-1">Çerçeve Temaları</span>
                {FRAME_OPTIONS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      updateAttributes({ borderStyle: f.id });
                      setShowFramePicker(false);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-left flex items-center justify-between hover:bg-white/10 transition-colors ${
                      borderStyle === f.id ? 'bg-blue-600 text-white' : 'text-slate-300'
                    }`}
                  >
                    <span>{f.label}</span>
                    {borderStyle === f.id && <Check className="w-3.5 h-3.5" />}
                  </button>
                ))}
              </div>
            )}

            {/* EMOJI PICKER DROPDOWN */}
            {showEmojiPicker && (
              <div className="absolute top-14 right-3 z-40 bg-slate-900/95 backdrop-blur-xl border border-white/20 rounded-2xl p-2 flex flex-wrap max-w-[200px] gap-1.5 shadow-2xl animate-in fade-in">
                <button
                  type="button"
                  onClick={() => {
                    updateAttributes({ emojiBadge: '' });
                    setShowEmojiPicker(false);
                  }}
                  className="px-2 py-1 text-xs text-red-400 hover:bg-white/10 rounded-lg w-full mb-1"
                >
                  Kaldır
                </button>
                {EMOJI_BADGES.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => {
                      updateAttributes({ emojiBadge: emoji });
                      setShowEmojiPicker(false);
                    }}
                    className="w-8 h-8 rounded-xl hover:bg-white/20 flex items-center justify-center text-lg"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}

            {/* LINK INPUT DROPDOWN */}
            {showLinkInput && (
              <div className="absolute top-14 right-3 z-40 bg-slate-900/95 backdrop-blur-xl border border-white/20 rounded-2xl p-2.5 flex items-center gap-2 shadow-2xl animate-in fade-in w-72">
                <input
                  type="text"
                  value={href || ''}
                  onChange={(e) => updateAttributes({ href: e.target.value })}
                  placeholder="https://example.com"
                  className="flex-1 px-3 py-1.5 bg-white/10 rounded-xl text-xs text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
                <button
                  type="button"
                  onClick={() => setShowLinkInput(false)}
                  className="px-3 py-1.5 bg-blue-600 text-white rounded-xl text-xs hover:bg-blue-500 font-medium"
                >
                  Tamam
                </button>
              </div>
            )}

            {/* MAIN IMAGE DISPLAY WITH FILTERS, TRANSFORMS & FULL BODY DRAG HANDLE */}
            <div
              data-drag-handle="true"
              onTouchStart={handleTouchStartNodeMove}
              onTouchMove={handleTouchMoveNode}
              onTouchEnd={handleTouchEndNodeMove}
              style={{
                height: typeof node.attrs.height === 'number' ? `${node.attrs.height}px` : 'auto',
              }}
              className="relative overflow-hidden flex items-center justify-center w-full cursor-grab active:cursor-grabbing select-none hover:opacity-95 transition-opacity"
              title="Resme veya tutaca basıp fare/parmak ile paragraflar arasında yerini değiştirin"
            >
              {src ? (
                <img
                  ref={imgElementRef}
                  src={src}
                  alt={alt || 'Görsel'}
                  draggable={false}
                  onDragStart={(e) => e.preventDefault()}
                  style={{
                    filter: filtersCss,
                    transform: transformCss,
                    width: '100%',
                    height: typeof node.attrs.height === 'number' ? `${node.attrs.height}px` : 'auto',
                    objectFit: node.attrs.height ? 'fill' : 'contain',
                    transition: isResizing ? 'none' : 'filter 0.2s ease, transform 0.2s ease',
                  }}
                  className="pointer-events-none select-none"
                  loading="eager"
                />
              ) : (
                <div className="p-12 text-center text-muted-foreground">Görsel Yüklenemedi</div>
              )}
            </div>

            {/* ELEGANT NEWSPAPER-STYLE IMAGE CAPTION INPUT */}
            <div
              data-caption-area="true"
              className={`py-2 px-3 bg-secondary/20 border-t border-border/40 text-center relative transition-all ${
                showCaptionContextMenu ? 'ring-2 ring-[#8b2635] bg-secondary/40' : ''
              }`}
              onContextMenu={handleCaptionContextMenu}
            >
              <input
                ref={captionInputRef}
                type="text"
                value={caption || ''}
                onChange={(e) => updateAttributes({ caption: e.target.value })}
                onFocus={() => notifyCaptionFocus(true)}
                onClick={() => notifyCaptionFocus(true)}
                onContextMenu={handleCaptionContextMenu}
                placeholder="Görsel açıklaması ve kaynağı yazın... (Sağ tık ile alt yazı biçimlendirme panelini açın)"
                className="w-full text-center text-muted-foreground hover:text-foreground focus:text-foreground bg-transparent focus:outline-none transition-all font-medium editor-caption-input"
                style={captionStyle}
              />
            </div>

          </div>
        )}
      </div>

      {/* DEDICATED IMAGE CAPTION CONTEXT MENU PANEL */}
      {showCaptionContextMenu && (
        <div
          ref={captionMenuRef}
          className="fixed z-[99999] w-72 bg-[#1a080c]/95 border border-[#8b2635]/60 backdrop-blur-2xl rounded-2xl p-3 text-white text-xs font-sans shadow-2xl animate-in fade-in zoom-in-95 duration-150 select-none caption-context-menu"
          style={{ left: `${captionMenuPosition.x}px`, top: `${captionMenuPosition.y}px` }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* HEADER */}
          <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-[#8b2635]/40">
            <span className="font-semibold text-xs text-amber-400 flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-[#8b2635]" /> Alt Yazı Biçimlendirme
            </span>
            <button
              type="button"
              onClick={() => setShowCaptionContextMenu(false)}
              className="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
            {/* 1. YAZI RENGI */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-slate-300 font-medium">
                <span className="flex items-center gap-1">
                  <Palette className="w-3.5 h-3.5 text-amber-400" /> Yazı Rengi
                </span>
                {captionTextColor && (
                  <button
                    type="button"
                    onClick={() => updateAttributes({ captionTextColor: '' })}
                    className="text-[10px] text-red-400 hover:underline"
                  >
                    Sıfırla
                  </button>
                )}
              </div>
              <div className="grid grid-cols-6 gap-1 bg-[#2a0c13]/80 p-1.5 rounded-xl border border-[#8b2635]/30">
                {[
                  { label: 'Siyah', value: '#000000' },
                  { label: 'Beyaz', value: '#ffffff' },
                  { label: 'Bordo', value: '#8b2635' },
                  { label: 'Kırmızı', value: '#ef4444' },
                  { label: 'Mavi', value: '#3b82f6' },
                  { label: 'Yeşil', value: '#22c55e' },
                  { label: 'Sarı', value: '#eab308' },
                  { label: 'Mor', value: '#a855f7' },
                  { label: 'Pembe', value: '#ec4899' },
                  { label: 'Turuncu', value: '#f97316' },
                ].map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => updateAttributes({ captionTextColor: c.value })}
                    className={`w-6 h-6 rounded-lg border transition-transform hover:scale-110 ${
                      captionTextColor === c.value
                        ? 'border-amber-400 ring-2 ring-amber-400/50 scale-110'
                        : 'border-white/20'
                    }`}
                    style={{ backgroundColor: c.value }}
                    title={c.label}
                  />
                ))}
                <label
                  className="w-6 h-6 rounded-lg border border-dashed border-slate-400 hover:border-white flex items-center justify-center cursor-pointer bg-white/5"
                  title="Özel Renk Seç"
                >
                  <input
                    type="color"
                    value={captionTextColor || '#ffffff'}
                    onChange={(e) => updateAttributes({ captionTextColor: e.target.value })}
                    className="sr-only"
                  />
                  <span className="text-[10px] font-bold text-slate-300">+</span>
                </label>
              </div>
            </div>

            {/* 2. YAZI BİÇİMİ VE BOYUTU */}
            <div className="space-y-1.5">
              <span className="text-[11px] text-slate-300 font-medium flex items-center gap-1">
                <Type className="w-3.5 h-3.5 text-blue-400" /> Biçim & Boyut
              </span>
              <div className="flex items-center gap-1 bg-[#2a0c13]/80 p-1.5 rounded-xl border border-[#8b2635]/30">
                {/* BOLD */}
                <button
                  type="button"
                  onClick={() => updateAttributes({ captionBold: !captionBold })}
                  className={`p-1.5 rounded-lg flex-1 font-bold text-center transition-colors text-xs ${
                    captionBold
                      ? 'bg-[#8b2635] text-white shadow-sm ring-1 ring-amber-400/50'
                      : 'text-slate-300 hover:bg-white/10'
                  }`}
                  title="Kalın (Bold)"
                >
                  K
                </button>
                {/* ITALIC */}
                <button
                  type="button"
                  onClick={() => updateAttributes({ captionItalic: !captionItalic })}
                  className={`p-1.5 rounded-lg flex-1 italic text-center transition-colors text-xs ${
                    captionItalic
                      ? 'bg-[#8b2635] text-white shadow-sm ring-1 ring-amber-400/50'
                      : 'text-slate-300 hover:bg-white/10'
                  }`}
                  title="İtalik"
                >
                  İ
                </button>
                {/* UNDERLINE */}
                <button
                  type="button"
                  onClick={() => updateAttributes({ captionUnderline: !captionUnderline })}
                  className={`p-1.5 rounded-lg flex-1 underline text-center transition-colors text-xs ${
                    captionUnderline
                      ? 'bg-[#8b2635] text-white shadow-sm ring-1 ring-amber-400/50'
                      : 'text-slate-300 hover:bg-white/10'
                  }`}
                  title="Altı Çizili"
                >
                  A
                </button>
                {/* STRIKETHROUGH */}
                <button
                  type="button"
                  onClick={() => updateAttributes({ captionStrikethrough: !captionStrikethrough })}
                  className={`p-1.5 rounded-lg flex-1 line-through text-center transition-colors text-xs ${
                    captionStrikethrough
                      ? 'bg-[#8b2635] text-white shadow-sm ring-1 ring-amber-400/50'
                      : 'text-slate-300 hover:bg-white/10'
                  }`}
                  title="Üstü Çizili"
                >
                  S
                </button>
              </div>

              {/* FONT SIZE PRESETS */}
              <div className="flex items-center gap-1 bg-[#2a0c13]/80 p-1.5 rounded-xl border border-[#8b2635]/30">
                <span className="text-[10px] text-slate-400 mr-1">Boyut:</span>
                {['9px', '10px', '11px', '12px', '14px', '16px', '18px'].map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => updateAttributes({ captionFontSize: size })}
                    className={`px-1.5 py-0.5 rounded text-[11px] font-mono transition-colors ${
                      captionFontSize === size
                        ? 'bg-amber-500 text-white font-bold'
                        : 'text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {size.replace('px', '')}
                  </button>
                ))}
              </div>

              {/* HARF DURUMU (TEXT CASE / TRANSFORM) */}
              <div className="flex items-center gap-1 bg-[#2a0c13]/80 p-1.5 rounded-xl border border-[#8b2635]/30 text-[10px]">
                <span className="text-[10px] text-slate-400 mr-1">Harf:</span>
                {[
                  { label: 'Normal', value: 'none' },
                  { label: 'BÜYÜK', value: 'uppercase' },
                  { label: 'küçük', value: 'lowercase' },
                  { label: 'Baş Harf', value: 'capitalize' },
                ].map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => updateAttributes({ captionTransform: t.value })}
                    className={`px-1.5 py-0.5 rounded transition-colors ${
                      captionTransform === t.value
                        ? 'bg-[#8b2635] text-white font-medium'
                        : 'text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 3. YAZI TÜRÜ (FONT FAMILY) */}
            <div className="space-y-1.5">
              <span className="text-[11px] text-slate-300 font-medium flex items-center gap-1">
                <FileType className="w-3.5 h-3.5 text-emerald-400" /> Yazı Türü (Font)
              </span>
              <select
                value={captionFontFamily}
                onChange={(e) => updateAttributes({ captionFontFamily: e.target.value })}
                className="w-full px-2.5 py-1.5 bg-[#2a0c13]/90 border border-[#8b2635]/40 rounded-xl text-xs text-white focus:outline-none focus:ring-1 focus:ring-amber-400"
              >
                <option value="inherit">Varsayılan (Tema Fontu)</option>
                <option value="Arial, sans-serif">Arial</option>
                <option value="Calibri, Arial, sans-serif">Calibri (Claim)</option>
                <option value="Times New Roman, serif">Times New Roman</option>
                <option value="Inter, sans-serif">Inter</option>
                <option value="Georgia, serif">Georgia</option>
                <option value="Courier New, monospace">Courier New</option>
                <option value="Playfair Display, serif">Playfair Display</option>
                <option value="Roboto, sans-serif">Roboto</option>
              </select>
            </div>

            {/* 4. ŞEFFAFLIK (OPACITY / TRANSPARENCY) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-slate-300 font-medium">
                <span className="flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-purple-400" /> Alt Yazı Şeffaflığı
                </span>
                <span className="text-amber-400 font-mono">%{captionOpacity ?? 100}</span>
              </div>

              <input
                type="range"
                min="10"
                max="100"
                step="5"
                value={captionOpacity ?? 100}
                onChange={(e) => updateAttributes({ captionOpacity: parseInt(e.target.value, 10) })}
                className="w-full accent-amber-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
              />

              <div className="flex items-center gap-1 justify-between text-[10px]">
                {[100, 80, 60, 40, 20].map((op) => (
                  <button
                    key={op}
                    type="button"
                    onClick={() => updateAttributes({ captionOpacity: op })}
                    className={`px-1.5 py-0.5 rounded font-mono transition-colors ${
                      captionOpacity === op
                        ? 'bg-purple-600 text-white font-bold'
                        : 'text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    %{op}
                  </button>
                ))}
              </div>
            </div>

            {/* RESET ALL CAPTION FORMATTING BUTTON */}
            <button
              type="button"
              onClick={() => {
                updateAttributes({
                  captionTextColor: '',
                  captionFontSize: '12px',
                  captionBold: false,
                  captionItalic: true,
                  captionUnderline: false,
                  captionStrikethrough: false,
                  captionFontFamily: 'inherit',
                  captionOpacity: 100,
                  captionTransform: 'none',
                });
              }}
              className="w-full mt-2 py-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/30 text-xs font-medium flex items-center justify-center gap-1 transition-colors"
            >
              <span>Biçimlendirmeyi Sıfırla</span>
            </button>
          </div>
        </div>
      )}

      {/* PHOTO STUDIO MODAL INTEGRATION */}
      <ImageStudioModal
        isOpen={isStudioOpen}
        onClose={() => setIsStudioOpen(false)}
        imageSrc={src}
        onSave={handleStudioSave}
      />
    </NodeViewWrapper>
  );
}
