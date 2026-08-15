import imageCompression from 'browser-image-compression';
import { R2Folder } from '@/lib/storage/r2';

export async function uploadFileToServer(
  file: File,
  idToken?: string | null,
  folder: R2Folder = 'posts',
  onProgress?: (pct: number) => void
): Promise<string> {
  let fileToUpload = file;

  // İstemci tarafında resim sıkıştırma (GIF ve SVG hariç)
  if (file.type.startsWith('image/') && file.type !== 'image/gif' && file.type !== 'image/svg+xml') {
    if (onProgress) onProgress(10);
    try {
      const options = {
        maxSizeMB: 1,
        maxWidthOrHeight: 1920,
        useWebWorker: true,
        fileType: 'image/webp',
      };
      let compressedFile: File;
      try {
        compressedFile = await imageCompression(file, options);
      } catch (workerErr) {
        console.warn('[Upload Helper] Web Worker ile sıkıştırma başarısız, ana izlek üzerinden deneniyor:', workerErr);
        compressedFile = await imageCompression(file, { ...options, useWebWorker: false });
      }

      // Orijinal dosya adının uzantısını webp yap, istemci adı korunsun
      const baseName = file.name.replace(/\.[^/.]+$/, '');
      fileToUpload = new File([compressedFile], `${baseName}.webp`, {
        type: 'image/webp',
      });
    } catch (compressErr) {
      console.warn('[Upload Helper] Resim sıkıştırılamadı, orijinal dosya yüklenecek:', compressErr);
    }
  }

  const formData = new FormData();
  formData.append('file', fileToUpload);
  formData.append('folder', folder);

  const headers: Record<string, string> = {};
  if (idToken) {
    headers['Authorization'] = `Bearer ${idToken}`;
  }

  if (onProgress) onProgress(30);

  const res = await fetch('/api/upload', {
    method: 'POST',
    headers,
    body: formData,
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || 'Dosya Cloudflare R2 depolamasına yüklenemedi.');
  }

  const data = await res.json();
  if (!data.url) {
    throw new Error('Sunucu yükleme adresi dönmedi.');
  }

  if (onProgress) onProgress(100);
  return data.url;
}

