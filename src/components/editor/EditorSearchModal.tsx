'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Editor } from '@tiptap/react';
import { Search, ChevronUp, ChevronDown, X, Replace } from 'lucide-react';

interface EditorSearchModalProps {
  editor: Editor | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function EditorSearchModal({ editor, isOpen, onClose }: EditorSearchModalProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [replaceTerm, setReplaceTerm] = useState('');
  const [showReplace, setShowReplace] = useState(false);
  const [matches, setMatches] = useState<{ from: number; to: number }[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setSearchTerm('');
      setMatches([]);
      setCurrentIndex(0);
    }
  }, [isOpen]);

  // Perform search across TipTap document
  const performSearch = (term: string) => {
    if (!editor || !term.trim()) {
      setMatches([]);
      setCurrentIndex(0);
      return [];
    }

    const doc = editor.state.doc;
    const query = term.toLowerCase();
    const foundMatches: { from: number; to: number }[] = [];

    doc.descendants((node, pos) => {
      if (node.isText && node.text) {
        const text = node.text.toLowerCase();
        let index = text.indexOf(query);
        while (index !== -1) {
          foundMatches.push({
            from: pos + index,
            to: pos + index + query.length,
          });
          index = text.indexOf(query, index + 1);
        }
      }
    });

    setMatches(foundMatches);
    return foundMatches;
  };

  useEffect(() => {
    const found = performSearch(searchTerm);
    setCurrentIndex(found.length > 0 ? 0 : -1);

    if (found.length > 0) {
      jumpToMatch(found[0]);
    }
  }, [searchTerm, editor]);

  const jumpToMatch = (match: { from: number; to: number }) => {
    if (!editor || !match) return;
    try {
      editor.chain().focus().setTextSelection({ from: match.from, to: match.to }).run();

      const domAtPos = editor.view.domAtPos(match.from);
      const element = domAtPos.node instanceof HTMLElement ? domAtPos.node : domAtPos.node.parentElement;
      element?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (e) {
      console.error('[Search Jump Error]:', e);
    }
  };

  const handleNext = () => {
    if (matches.length === 0) return;
    const nextIdx = (currentIndex + 1) % matches.length;
    setCurrentIndex(nextIdx);
    jumpToMatch(matches[nextIdx]);
  };

  const handlePrev = () => {
    if (matches.length === 0) return;
    const prevIdx = (currentIndex - 1 + matches.length) % matches.length;
    setCurrentIndex(prevIdx);
    jumpToMatch(matches[prevIdx]);
  };

  const handleReplaceOne = () => {
    if (!editor || matches.length === 0 || currentIndex < 0) return;
    const match = matches[currentIndex];
    editor.chain().focus().insertContentAt({ from: match.from, to: match.to }, replaceTerm).run();

    setTimeout(() => {
      const updated = performSearch(searchTerm);
      if (updated.length > 0) {
        const nextIdx = Math.min(currentIndex, updated.length - 1);
        setCurrentIndex(nextIdx);
        jumpToMatch(updated[nextIdx]);
      } else {
        setCurrentIndex(-1);
      }
    }, 50);
  };

  const handleReplaceAll = () => {
    if (!editor || !searchTerm.trim()) return;
    const currentMatches = performSearch(searchTerm);
    if (currentMatches.length === 0) return;

    editor.chain().focus();
    for (let i = currentMatches.length - 1; i >= 0; i--) {
      const match = currentMatches[i];
      editor.commands.insertContentAt({ from: match.from, to: match.to }, replaceTerm);
    }

    setTimeout(() => {
      performSearch(searchTerm);
    }, 50);
  };

  if (!isOpen) return null;

  return (
    <div className="absolute top-14 right-4 z-[9999] bg-card/95 backdrop-blur-xl border border-border shadow-2xl rounded-2xl p-3 w-80 text-foreground animate-in fade-in zoom-in-95 duration-150 select-none">
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground uppercase tracking-wider">
          <Search className="w-3.5 h-3.5 text-brand-primary" />
          <span>Kelime Ara & Değiştir</span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setShowReplace(!showReplace)}
            className={`p-1 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all ${
              showReplace ? 'bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all' : 'hover:bg-secondary text-muted-foreground'
            }`}
            title="Değiştir Seçenekleri"
          >
            <Replace className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1 hover:bg-secondary rounded-lg text-muted-foreground hover:text-foreground transition-all"
            title="Kapat (ESC)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Arama Kutusu */}
      <div className="flex items-center gap-1.5 bg-secondary/60 rounded-xl px-3 py-1.5 border border-border focus-within:border-brand-primary transition-all">
        <input
          ref={inputRef}
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleNext();
            }
            if (e.key === 'Escape') {
              onClose();
            }
          }}
          placeholder="Kelime arayın..."
          className="w-full bg-transparent text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
        />

        {/* Sonuç Sayacı */}
        <span className="text-[10px] font-mono text-muted-foreground whitespace-nowrap px-1">
          {searchTerm.trim() ? (matches.length > 0 ? `${currentIndex + 1}/${matches.length}` : '0') : ''}
        </span>

        {/* Gezinme Butonları */}
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={handlePrev}
            disabled={matches.length === 0}
            className="p-1 hover:bg-secondary rounded text-muted-foreground disabled:opacity-30"
            title="Önceki (Shift+Enter)"
          >
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            disabled={matches.length === 0}
            className="p-1 hover:bg-secondary rounded text-muted-foreground disabled:opacity-30"
            title="Sonraki (Enter)"
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Değiştir Seçenekleri */}
      {showReplace && (
        <div className="mt-2 space-y-2 pt-2 border-t border-border/60 animate-in fade-in duration-100">
          <input
            type="text"
            value={replaceTerm}
            onChange={(e) => setReplaceTerm(e.target.value)}
            placeholder="Yeni kelime ile değiştir..."
            className="w-full bg-secondary/60 rounded-xl px-3 py-1.5 border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-brand-primary transition-all"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReplaceOne}
              disabled={matches.length === 0}
              className="flex-1 py-1 px-2 bg-secondary hover:bg-secondary/80 text-foreground text-[11px] font-semibold rounded-lg border border-border transition-all disabled:opacity-40"
            >
              Değiştir
            </button>
            <button
              type="button"
              onClick={handleReplaceAll}
              disabled={matches.length === 0}
              className="flex-1 py-1 px-2 bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all text-[11px] font-semibold rounded-lg transition-all disabled:opacity-40"
            >
              Tümünü Değiştir
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
