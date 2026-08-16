'use client';

import { useEffect, useRef } from 'react';

/**
 * Android Donanım Geri Tuşu & Tarayıcı Geri Düğmesi Modal Hook'u
 *
 * Modal veya alt çekmece (bottom sheet) açıldığında `window.history`'ye
 * sanal bir durum ekler (`pushState`).
 *
 * Kullanıcı Android'in donanım/hareketle geri tuşuna veya tarayıcının geri düğmesine bastığında
 * `popstate` olayını yakalar ve `onClose` geri çağırımını tetikler.
 *
 * Modal arayüz üzerinden kapatıldığında (`isOpen` -> false), eklenen sanal geçmiş kaydını
 * geri alarak (`history.back()`) tarayıcı geçmişinin kirlenmesini önler.
 *
 * @param isOpen Modal'ın açık olup olmadığını belirten boolean değer
 * @param onClose Modal kapatılmak istendiğinde çalıştırılacak fonksiyon
 * @param modalKey Opsiyonel benzersiz modal anahtarı
 */
export function useModalHistory(
  isOpen: boolean,
  onClose: () => void,
  modalKey: string = 'modal'
) {
  const isPushedRef = useRef(false);
  const onCloseRef = useRef(onClose);

  // Güncel onClose referansını sakla
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (isOpen) {
      const stateId = `${modalKey}_${Date.now()}`;
      window.history.pushState({ modalOpen: true, modalKey, stateId }, '');
      isPushedRef.current = true;

      const handlePopState = () => {
        // Geri tuşu tarayıcı tarafından tüketildi
        isPushedRef.current = false;
        onCloseRef.current();
      };

      window.addEventListener('popstate', handlePopState);

      return () => {
        window.removeEventListener('popstate', handlePopState);
        // Modal UI (X butonu, backdrop vb.) üzerinden kapatıldıysa history entry'sini geri al
        if (isPushedRef.current) {
          isPushedRef.current = false;
          window.history.back();
        }
      };
    }
  }, [isOpen, modalKey]);
}

export default useModalHistory;
