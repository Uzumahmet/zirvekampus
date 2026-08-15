'use client';

import { uploadFileToServer } from '@/lib/upload-helper';
import { R2Folder } from '@/lib/storage/r2';
import { auth } from './clientApp';

export interface UploadProgressCallback {
  (progress: number): void;
}

export interface UploadResult {
  url: string;
  storagePath: string;
}

/**
 * Uploads an image file to Cloudflare R2 with progress tracking.
 * Default folder is set to 'article' for article/editor images.
 */
export async function uploadEditorImage(
  file: File,
  folder: string = 'article',
  onProgress?: UploadProgressCallback
): Promise<UploadResult> {
  let targetFolder: R2Folder = 'article';
  if (folder === 'cover-images' || folder === 'covers') {
    targetFolder = 'covers';
  } else if (folder === 'editor-images' || folder === 'editor' || folder === 'article') {
    targetFolder = 'article';
  }

  try {
    if (onProgress) onProgress(15);
    const idToken = await auth.currentUser?.getIdToken().catch(() => null);
    const url = await uploadFileToServer(file, idToken, targetFolder, onProgress);
    return {
      url,
      storagePath: url,
    };
  } catch (error) {

    console.error('[Cloudflare R2 Upload Error]:', error);
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Görsel yükleme şu anda kullanılamıyor, lütfen daha sonra tekrar deneyin.');
    }
    return {
      url: URL.createObjectURL(file),
      storagePath: `local://${file.name}`,
    };
  }
}

/**
 * Extracts storage path from URL if needed.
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
      console.error('[Storage Path Parser Error]:', e);
    }
  }

  return url;
}

/**
 * Deletes an image from Cloudflare R2 or legacy Firebase Storage.
 */
export async function deleteEditorImage(urlOrPath: string): Promise<boolean> {
  if (!urlOrPath) return true;

  if (
    urlOrPath.startsWith('local://') ||
    urlOrPath.startsWith('blob:') ||
    urlOrPath.startsWith('data:')
  ) {
    return true;
  }

  try {
    const res = await fetch('/api/upload/delete', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ url: urlOrPath }),
    });

    if (res.ok) {
      const data = await res.json();
      return !!data.success;
    }
    return false;
  } catch (error) {
    console.error(`[R2 Delete Error] ${urlOrPath}:`, error);
    return false;
  }
}

/**
 * Helper to convert Data URL (Base64) or Blob URL to a File object
 */
export async function dataUrlToFile(dataUrl: string, fileName: string = 'image.png'): Promise<File> {
  if (dataUrl.startsWith('blob:')) {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    return new File([blob], fileName, { type: blob.type || 'image/png' });
  }

  const arr = dataUrl.split(',');
  const mimeMatch = arr[0].match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/png';
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new File([u8arr], fileName, { type: mime });
}

/**
 * Scans cover image and article content for local Base64/Blob image URLs,
 * uploads them to Cloudflare R2 ('article' folder) upon publishing, and returns the updated URLs/content.
 */
export async function uploadArticleImagesToFirebase(
  coverImage: string,
  content: string,
  onProgressMessage?: (msg: string) => void
): Promise<{ coverImage: string; content: string }> {
  let updatedCoverImage = coverImage;
  let updatedContent = content;

  // 1. Upload Cover Image if it's a local Data/Blob URL
  if (coverImage && (coverImage.startsWith('data:image') || coverImage.startsWith('blob:'))) {
    try {
      if (onProgressMessage) onProgressMessage('Kapak görseli yükleniyor...');
      const file = await dataUrlToFile(coverImage, `cover_${Date.now()}.png`);
      const uploadRes = await uploadEditorImage(file, 'covers');
      updatedCoverImage = uploadRes.url;
    } catch (e) {
      console.error('[Publish Image Upload Error - Cover]:', e);
    }
  }

  // 2. Upload inline content images if they are local Data/Blob URLs
  if (content && (content.includes('data:image') || content.includes('src="blob:'))) {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(content, 'text/html');
      const imgElements = Array.from(doc.querySelectorAll('img'));

      for (let i = 0; i < imgElements.length; i++) {
        const img = imgElements[i];
        const src = img.getAttribute('src') || '';

        if (src.startsWith('data:image') || src.startsWith('blob:')) {
          if (onProgressMessage) onProgressMessage(`Makale görseli ${i + 1}/${imgElements.length} yükleniyor...`);
          try {
            const file = await dataUrlToFile(src, `article_img_${Date.now()}_${i}.png`);
            const uploadRes = await uploadEditorImage(file, 'article');
            img.setAttribute('src', uploadRes.url);
          } catch (imgErr) {
            console.error(`[Publish Image Upload Error - Image ${i}]:`, imgErr);
          }
        }
      }

      updatedContent = doc.body.innerHTML;
    } catch (e) {
      console.error('[Publish Image Upload Error - Content]:', e);
    }
  }

  return {
    coverImage: updatedCoverImage,
    content: updatedContent,
  };
}


