'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

interface UseNodeWrapAndResizeOptions {
  alignment?: 'left' | 'center' | 'right';
  width?: string;
  updateAttributes: (attrs: Record<string, any>) => void;
}

export function useNodeWrapAndResize({
  alignment = 'center',
  width = '100%',
  updateAttributes,
}: UseNodeWrapAndResizeOptions) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState<number>(800);
  const [isMobile, setIsMobile] = useState<boolean>(false);
  const [isResizing, setIsResizing] = useState<boolean>(false);

  // Measure container width and check mobile screen
  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        const editorEl = containerRef.current.closest('.ProseMirror') || containerRef.current.parentElement;
        const w = editorEl ? editorEl.clientWidth : containerRef.current.clientWidth;
        const currentW = w || 800;
        setContainerWidth(currentW);
        setIsMobile(currentW < 550 || (typeof window !== 'undefined' && window.innerWidth < 640));
      }
    };

    updateSize();
    window.addEventListener('resize', updateSize);

    let ro: ResizeObserver | null = null;
    if (containerRef.current && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(updateSize);
      ro.observe(containerRef.current);
    }

    return () => {
      window.removeEventListener('resize', updateSize);
      if (ro) ro.disconnect();
    };
  }, []);

  // Parse width string into numeric px relative to container
  const getWidthInPx = useCallback(() => {
    if (!width) return containerWidth;
    if (width.endsWith('%')) {
      const pct = parseFloat(width);
      return (containerWidth * pct) / 100;
    }
    if (width.endsWith('px')) {
      return parseFloat(width);
    }
    return containerWidth;
  }, [width, containerWidth]);

  // Compute dynamic wrapper style for text wrap logic
  const getWrapperStyle = useCallback((): React.CSSProperties => {
    const nodeWidthPx = getWidthInPx();
    const nodeWidthPct = Math.min(100, Math.max(15, Math.round((nodeWidthPx / containerWidth) * 100)));
    
    // On mobile screens (< 550px container or < 640px viewport), force float: none for readability
    if (isMobile) {
      return {
        float: 'none',
        display: 'block',
        width: '100%',
        margin: '1.5rem auto',
        clear: 'both',
      };
    }

    // Full width images (>= 95%) don't wrap text, they center as full block
    if (nodeWidthPct >= 95) {
      return {
        float: 'none',
        display: 'block',
        width: '100%',
        margin: '1.5rem auto',
        clear: 'both',
      };
    }

    if (alignment === 'left') {
      return {
        float: 'left',
        display: 'inline-block',
        maxWidth: `${nodeWidthPct}%`,
        width: `${nodeWidthPct}%`,
        marginRight: '1.5rem',
        marginBottom: '0.75rem',
        marginTop: '0.5rem',
        clear: 'none',
      };
    }

    if (alignment === 'right') {
      return {
        float: 'right',
        display: 'inline-block',
        maxWidth: `${nodeWidthPct}%`,
        width: `${nodeWidthPct}%`,
        marginLeft: '1.5rem',
        marginBottom: '0.75rem',
        marginTop: '0.5rem',
        clear: 'none',
      };
    }

    // Center alignment
    return {
      float: 'none',
      display: 'block',
      maxWidth: `${nodeWidthPct}%`,
      width: `${nodeWidthPct}%`,
      margin: '1.5rem auto',
      clear: 'both',
    };
  }, [alignment, width, containerWidth, getWidthInPx, isMobile]);

  // Handle drag resizing
  const handleResizeStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsResizing(true);

    const startX = e.clientX;
    const startWidthPx = getWidthInPx();

    const onMouseMove = (moveEvent: MouseEvent) => {
      const deltaX = moveEvent.clientX - startX;
      const newWidthPx = Math.max(150, Math.min(containerWidth, startWidthPx + deltaX));
      const newPct = Math.round((newWidthPx / containerWidth) * 100);
      updateAttributes({ width: `${newPct}%` });
    };

    const onMouseUp = () => {
      setIsResizing(false);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  }, [containerWidth, getWidthInPx, updateAttributes]);

  return {
    containerRef,
    containerWidth,
    isMobile,
    isResizing,
    getWrapperStyle,
    handleResizeStart,
  };
}
