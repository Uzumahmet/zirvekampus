'use client';

import { useEffect } from 'react';

export default function MediaProtection() {
  useEffect(() => {
    // Safely resolves an Element target from EventTarget to prevent "target.closest is not a function"
    const getElementTarget = (target: EventTarget | null): Element | null => {
      if (!target) return null;
      if (target instanceof Element) return target;
      if ('parentElement' in target && (target as Node).parentElement) {
        return (target as Node).parentElement;
      }
      return null;
    };

    // Engelleme fonksiyonu: Sağ tık yapıldığında hedef eleman resim veya video ise context menüsünü engeller
    const handleContextMenu = (e: MouseEvent) => {
      const element = getElementTarget(e.target);
      if (!element || typeof element.closest !== 'function') return;

      // Fotoğraf Stüdyosu & Kırpıcı modalı içindeki işlemleri engelleme
      if (
        element.closest('.react-crop') ||
        element.closest('[data-studio]') ||
        element.closest('.image-studio-modal')
      ) {
        return;
      }

      const isImg = element.tagName === 'IMG' || element.closest('img') !== null;
      const isVideo = element.tagName === 'VIDEO' || element.closest('video') !== null;
      const isMediaContainer =
        element.closest('[data-media]') !== null || element.closest('.media-container') !== null;

      if (isImg || isVideo || isMediaContainer) {
        e.preventDefault();
      }
    };

    // Sürükle-bırak yöntemiyle resim/video kaydedilmesini de engeller (Stüdyo modalı hariç)
    const handleDragStart = (e: DragEvent) => {
      const element = getElementTarget(e.target);
      if (!element || typeof element.closest !== 'function') return;

      // Fotoğraf Stüdyosu & Kırpıcı modalı içindeki sürüklemeleri engelleme
      if (
        element.closest('.react-crop') ||
        element.closest('[data-studio]') ||
        element.closest('.image-studio-modal')
      ) {
        return;
      }

      const isImg = element.tagName === 'IMG' || element.closest('img') !== null;
      const isVideo = element.tagName === 'VIDEO' || element.closest('video') !== null;

      if (isImg || isVideo) {
        e.preventDefault();
      }
    };

    document.addEventListener('contextmenu', handleContextMenu, true);
    document.addEventListener('dragstart', handleDragStart, true);

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu, true);
      document.removeEventListener('dragstart', handleDragStart, true);
    };
  }, []);

  return null;
}
