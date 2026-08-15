'use client';

/**
 * Firebase İstemci Tarafı Yapılandırması
 * ----------------------------------------
 * Bu dosya yalnızca tarayıcıda çalışır ('use client' direktifi).
 * Firebase Auth SDK'yı başlatır ve Google ile email auth sağlayıcılarını yapılandırır.
 *
 * Kullanım:
 *   import { auth, googleProvider } from '@/lib/firebase/clientApp';
 */

import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAnalytics, isSupported, type Analytics } from 'firebase/analytics';
import {
  getAuth,
  GoogleAuthProvider,
  type Auth,
} from 'firebase/auth';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyBTaJbL8HglPIvYA5D9jUVFedNgm2Begjc",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "ideora-2026.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "ideora-2026",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "ideora-2026.firebasestorage.app",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "61555247292",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:61555247292:web:cfb17d0a1567bbd15268b9",
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID || "G-9BKBG86F8J",
};

/**
 * Firebase App Singleton
 * Next.js Hot Reload'da duplicate app oluşmasını önler.
 */
const app: FirebaseApp =
  getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

/**
 * Firebase Analytics
 * Tarayıcı ortamında destekleniyorsa başlatılır.
 */
let analytics: Analytics | null = null;
if (typeof window !== 'undefined') {
  isSupported().then((supported) => {
    if (supported) {
      analytics = getAnalytics(app);
    }
  });
}

/**
 * Firebase Authentication instance'ı.
 * Giriş/çıkış ve kullanıcı durumu için tüm bileşenlerde kullanılır.
 */
export const auth: Auth = getAuth(app);
export const storage = getStorage(app);
export { analytics };

/**
 * Google OAuth Sağlayıcısı.
 */
export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('email');
googleProvider.addScope('profile');

export default app;
