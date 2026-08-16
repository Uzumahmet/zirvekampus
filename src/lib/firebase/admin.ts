/**
 * Firebase Admin SDK — Sunucu Tarafı Yapılandırması
 * --------------------------------------------------
 * Bu dosya SADECE sunucu ortamında (API Routes, Server Actions) çalışır.
 * Asla 'use client' bileşenlerine import edilmemelidir.
 *
 * Birincil görevi: Kullanıcıdan gelen Firebase ID Token'ını doğrulamak
 * ve içindeki kullanıcı bilgilerini (uid, email, rol) güvenle çıkarmak.
 *
 * Kullanım:
 *   import { verifyFirebaseToken } from '@/lib/firebase/admin';
 *   const decodedToken = await verifyFirebaseToken(token);
 */

import { App, getApps, initializeApp, cert } from 'firebase-admin/app';
import { getAuth, DecodedIdToken } from 'firebase-admin/auth';

/**
 * Firebase Admin App Singleton
 * Sunucu tarafında her istekte yeniden başlatmayı önler.
 */
function initializeFirebaseAdmin(): App {
  const apps = getApps();
  if (apps.length > 0) {
    return apps[0]!;
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY;

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error(
      '[Firebase Admin] FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL veya ' +
      'FIREBASE_PRIVATE_KEY ortam değişkeni tanımlı değil. .env.local dosyanızı kontrol edin.'
    );
  }

  let cleanedKey = privateKey.trim();
  
  // Strip trailing comma if present (e.g. from copy-pasting JSON)
  if (cleanedKey.endsWith(',')) {
    cleanedKey = cleanedKey.slice(0, -1).trim();
  }
  
  // Eğer başında ve sonunda çift/tek tırnak varsa kaldır
  if (cleanedKey.startsWith('"') && cleanedKey.endsWith('"')) {
    cleanedKey = cleanedKey.slice(1, -1);
  }
  if (cleanedKey.startsWith("'") && cleanedKey.endsWith("'")) {
    cleanedKey = cleanedKey.slice(1, -1);
  }
  
  // \\n kaçış metinlerini gerçek yeni satır karakterine dönüştür
  const formattedKey = cleanedKey.replace(/\\n/g, '\n').trim();

  return initializeApp({
    credential: cert({
      projectId,
      clientEmail,
      privateKey: formattedKey,
    }),
    serviceAccountId: clientEmail,
  });
}

// Admin app'i başlat
const adminApp = initializeFirebaseAdmin();

/**
 * Gelen HTTP isteğindeki Firebase ID Token'ını doğrular.
 *
 * @param token - İstemciden gelen Firebase ID Token (Bearer token)
 * @param checkRevoked - Token iptal edilmiş veya kullanıcı devre dışı bırakılmış mı kontrol et
 * @returns Doğrulanmış token içindeki kullanıcı bilgileri (uid, email, vb.)
 * @throws Token geçersiz veya süresi dolmuşsa hata fırlatır
 */
export async function verifyFirebaseToken(token: string, checkRevoked: boolean = false): Promise<DecodedIdToken> {
  return getAuth(adminApp).verifyIdToken(token, checkRevoked);
}

/**
 * Firebase UID'ye göre kullanıcı bilgisini Firebase'den getirir.
 *
 * @param uid - Firebase UID
 */
export async function getFirebaseUser(uid: string) {
  return getAuth(adminApp).getUser(uid);
}

import crypto from 'crypto';

/**
 * Firebase Custom Token üretir.
 * Google Cloud IAM API (signBlob) iznine ihtiyaç DUYMADAN,
 * doğrudan RSA-SHA256 ile lokalde sunucu hafızasında imzalar.
 */
export async function generateCustomToken(targetUid: string): Promise<string> {
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY;

  if (clientEmail && privateKey) {
    try {
      let cleanedKey = privateKey.trim();
      if (cleanedKey.endsWith(',')) cleanedKey = cleanedKey.slice(0, -1).trim();
      if (cleanedKey.startsWith('"') && cleanedKey.endsWith('"')) cleanedKey = cleanedKey.slice(1, -1);
      if (cleanedKey.startsWith("'") && cleanedKey.endsWith("'")) cleanedKey = cleanedKey.slice(1, -1);
      const formattedKey = cleanedKey.replace(/\\n/g, '\n').trim();

      const header = { alg: 'RS256', typ: 'JWT' };
      const iat = Math.floor(Date.now() / 1000);
      const exp = iat + 3600;

      const payload = {
        iss: clientEmail,
        sub: clientEmail,
        aud: 'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit',
        iat,
        exp,
        uid: targetUid,
      };

      const base64Url = (str: string | Buffer) =>
        (typeof str === 'string' ? Buffer.from(str) : str)
          .toString('base64')
          .replace(/=/g, '')
          .replace(/\+/g, '-')
          .replace(/\//g, '_');

      const unsignedToken = `${base64Url(JSON.stringify(header))}.${base64Url(JSON.stringify(payload))}`;
      const signer = crypto.createSign('RSA-SHA256');
      signer.update(unsignedToken);
      const signature = signer.sign(formattedKey, 'base64');
      const encodedSignature = signature
        .replace(/=/g, '')
        .replace(/\+/g, '-')
        .replace(/\//g, '_');

      return `${unsignedToken}.${encodedSignature}`;
    } catch (err) {
      console.warn('[CustomToken Local Signer Warning] Local RSA signing failed, falling back to Admin SDK:', err);
    }
  }

  return getAuth(adminApp).createCustomToken(targetUid);
}

export const adminAuth = getAuth(adminApp);

export const admin = {
  auth: (app?: App) => getAuth(app || adminApp),
  storage: (app?: App) => getStorage(app || adminApp),
  app: () => adminApp,
};

import { getStorage } from 'firebase-admin/storage';

/**
 * Firebase Storage URL'sinden nesne yolunu (storage path) ayıklar.
 */
export function extractFirebaseStoragePath(url: string): string | null {
  if (!url || typeof url !== 'string') return null;

  if (url.includes('firebasestorage.googleapis.com')) {
    try {
      const match = url.match(/\/o\/([^?]+)/);
      if (match && match[1]) {
        return decodeURIComponent(match[1]);
      }
    } catch (e) {
      console.error('[Firebase Storage Path Parser Error]:', e);
    }
  } else if (
    !url.startsWith('http://') &&
    !url.startsWith('https://') &&
    !url.startsWith('blob:') &&
    !url.startsWith('data:')
  ) {
    return url;
  }

  return null;
}

/**
 * Firebase Storage üzerindeki bir dosyayı verilen URL veya yol ile siler.
 */
export async function deleteFirebaseStorageFile(urlOrPath: string): Promise<boolean> {
  const path = extractFirebaseStoragePath(urlOrPath);
  if (!path) return false;

  try {
    const bucketName = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || process.env.FIREBASE_STORAGE_BUCKET;
    const bucket = bucketName ? getStorage(adminApp).bucket(bucketName) : getStorage(adminApp).bucket();
    await bucket.file(path).delete();
    console.log(`[Firebase Admin Storage] Deleted file at ${path}`);
    return true;
  } catch (err: unknown) {
    console.warn(`[Firebase Admin Storage] Delete warning for ${path}:`, (err as Error)?.message || err);
    return false;
  }
}

export { adminApp };

