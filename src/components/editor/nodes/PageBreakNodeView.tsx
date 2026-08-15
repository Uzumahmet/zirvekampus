'use client';

import React from 'react';
import { NodeViewWrapper, NodeViewProps } from '@tiptap/react';

export default function PageBreakNodeView(props: NodeViewProps) {
  return (
    <NodeViewWrapper
      contentEditable={false}
      className="my-16 select-none relative group print:hidden -ml-[calc(3.5rem+2px)] -mr-[calc(3.5rem+2px)] w-[calc(100%+7rem+4px)] pointer-events-auto flex flex-col"
    >
      {/* Fake Footer for the page ABOVE this gap */}
      <div className="h-12 w-full bg-white dark:bg-[#18181b] relative z-20">
        <div className="absolute bottom-4 left-14 right-14 flex items-center justify-between text-[11px] text-[#94a3b8] font-mono border-t border-dashed border-[#94a3b8]/20 pt-1">
          <span>https://ideora.app</span>
          <span>Sürekli Sayfa (Görsel Ayrım)</span>
        </div>
      </div>

      {/* 
        Word-style page gap separator:
        Completely overlaps the parent's padding and borders to create a true 'gap' illusion.
        Uses the exact same background and radial gradient as .word-workspace-canvas
      */}
      <div 
        className="h-16 relative flex items-center justify-center transition-all z-10 border-y border-[#8b2635]/30"
        style={{
          backgroundColor: '#1a0a10',
          backgroundImage: 'radial-gradient(rgba(37, 99, 235, 0.08) 1px, transparent 0)',
          backgroundSize: '24px 24px',
        }}
      >
        {/* Shadow for the bottom of the previous page */}
        <div className="absolute top-0 left-0 w-full h-[1px] shadow-[0_15px_30px_rgba(0,0,0,0.4)] z-0" />
        
        {/* Shadow for the top of the next page */}
        <div className="absolute bottom-0 left-0 w-full h-[1px] shadow-[0_-15px_30px_rgba(0,0,0,0.4)] z-0" />
        
        <button
          type="button"
          onClick={props.deleteNode}
          className="opacity-0 group-hover:opacity-100 transition-opacity px-4 py-1.5 rounded-full bg-red-600/90 hover:bg-red-600 text-white text-[11px] font-mono shadow-xl backdrop-blur-sm z-30"
          title="Sayfa Ayrımını Kaldır"
        >
          🗑️ Sayfa Kesmesini Kaldır
        </button>
      </div>

      {/* Fake Header for the page BELOW this gap */}
      <div className="h-12 w-full bg-white dark:bg-[#18181b] relative z-20">
        <div className="absolute top-4 left-14 right-14 flex items-center justify-between text-[11px] text-[#94a3b8] font-mono border-b border-dashed border-[#94a3b8]/20 pb-1">
          <span>ideora CMS - MAKALE DOKÜMANI</span>
          <span>CONFIDENTIAL / A4 FORMAT</span>
        </div>
      </div>
    </NodeViewWrapper>
  );
}
