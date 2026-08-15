'use client';

import React from 'react';
import Link from 'next/link';
import { PenTool, ShieldAlert, ArrowRight, X, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface AuthorRequiredModalProps {
  onClose: () => void;
}

export default function AuthorRequiredModal({ onClose }: AuthorRequiredModalProps) {
  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 15 }}
          className="w-full max-w-md bg-[#18191c] border border-amber-500/30 text-white rounded-3xl shadow-[0_0_50px_rgba(245,158,11,0.15)] overflow-hidden flex flex-col relative"
        >
          {/* TOP DECORATIVE GLOW */}
          <div className="absolute -top-24 -left-24 w-48 h-48 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-brand-primary/20 rounded-full blur-3xl pointer-events-none" />

          {/* CLOSE BUTTON */}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-full hover:bg-white/10 text-gray-400 hover:text-white transition-colors z-10"
          >
            <X className="w-4 h-4" />
          </button>

          {/* MODAL CONTENT */}
          <div className="p-7 text-center space-y-5 flex flex-col items-center">
            {/* ICON BADGE */}
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-500/20 to-orange-500/10 border border-amber-500/40 flex items-center justify-center text-amber-400 shadow-inner">
              <PenTool className="w-8 h-8" />
            </div>

            {/* TITLE & WARNING TEXT */}
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[11px] font-bold uppercase tracking-wider">
                <Sparkles className="w-3 h-3" /> Yazarlık Başvurusu Gerekli
              </span>

              <h3 className="font-extrabold text-lg text-white leading-snug pt-1">
                Lütfen önce yazarlık başvurusunda bulunun ve onaylanmasını bekleyin.
              </h3>

              <p className="text-xs text-gray-400 leading-relaxed max-w-sm pt-1">
                ideora topluluğunda akademik makaleler, rehberler ve zengin içerikler yayımlayabilmek için onaylı yazar kadrosunda yer almanız gerekmektedir.
              </p>
            </div>

            {/* INFO BOX */}
            <div className="w-full p-4 rounded-2xl bg-white/5 border border-white/10 text-left text-xs space-y-1.5">
              <div className="flex items-center gap-2 text-amber-400 font-bold">
                <ShieldAlert className="w-4 h-4" />
                <span>Neden Yazar Olmalıyım?</span>
              </div>
              <p className="text-[11px] text-gray-300 leading-normal">
                Başvurunuz onaylandıktan sonra TipTap Zengin Metin Editörü, Mermaid diyagram aracı ve VS Code kod bloğu modüllerine tam erişim kazanırsınız.
              </p>
            </div>

            {/* ACTION BUTTONS */}
            <div className="w-full space-y-2.5 pt-2">
              <Link
                href="/basvuru"
                onClick={onClose}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white font-extrabold text-xs flex items-center justify-center gap-2 transition-all shadow-lg shadow-amber-500/25 group"
              >
                <span>Yazarlık Başvurusu Yap</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>

              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 rounded-2xl hover:bg-white/5 text-gray-400 hover:text-white text-xs font-semibold transition-colors"
              >
                Kapat
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
