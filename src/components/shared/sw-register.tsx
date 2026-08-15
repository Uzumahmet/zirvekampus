'use client';

import { useEffect } from 'react';

export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => {
          console.log('Service Worker başarıyla kaydedildi. Kapsam:', reg.scope);
        })
        .catch((err) => {
          console.error('Service Worker kaydı başarısız oldu:', err);
        });
    }
  }, []);

  return null;
}
