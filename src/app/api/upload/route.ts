import { NextRequest, NextResponse } from 'next/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { extractBearerToken } from '@/lib/utils';
import { uploadBufferToR2, type R2Folder } from '@/lib/storage/r2';
import { rateLimit } from '@/lib/rate-limit';
import { fileTypeFromBuffer } from 'file-type';
import { classifyImageServer, classifyVideoServer } from '@/lib/moderation/nsfw-checker-server';
import DOMPurify from 'isomorphic-dompurify';

export const runtime = 'nodejs';

const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10MB
const MAX_VIDEO_SIZE = 200 * 1024 * 1024; // 200MB
const ALLOWED_FOLDERS = ['posts', 'avatars', 'covers', 'article', 'projects', 'clubs', 'thumbnails', 'spot', 'videos'] as const;

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
    const token = extractBearerToken(req.headers.get('Authorization'));
    if (!token) {
      return NextResponse.json({ error: 'Giriş yapmanız gerekmektedir.' }, { status: 401 });
    }

    let decodedToken;
    try {
      decodedToken = await verifyFirebaseToken(token);
    } catch {
      return NextResponse.json({ error: 'Geçersiz kimlik doğrulaması.' }, { status: 401 });
    }

    // Rate limiting: 20 requests per 15 minutes per user/IP
    const limitResult = await rateLimit(decodedToken.uid || ip, 'api:upload', 20, 15 * 60 * 1000);
    if (!limitResult.success) {
      return NextResponse.json(
        { error: 'Çok fazla yükleme isteği gönderdiniz. Lütfen daha sonra tekrar deneyin.' },
        { status: 429 }
      );
    }

    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const requestedFolder = formData.get('folder') as string | null;

    if (!file) {
      return NextResponse.json({ error: 'Yüklenecek dosya bulunamadı.' }, { status: 400 });
    }

    const isVideo = file.type.startsWith('video/');

    // Sabit MAX_FILE_SIZE kontrolü
    const maxFileSize = isVideo ? MAX_VIDEO_SIZE : MAX_IMAGE_SIZE;
    if (file.size > maxFileSize) {
      return NextResponse.json(
        { error: `Dosya boyutu sınırı aşıldı. Maksimum ${isVideo ? '200MB' : '10MB'} yükleyebilirsiniz.` },
        { status: 400 }
      );
    }

    let buffer = Buffer.from(await file.arrayBuffer());

    // SVG Sanitization:
    if (file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg')) {
      const rawSvg = buffer.toString('utf-8');
      const cleanSvg = DOMPurify.sanitize(rawSvg, {
        USE_PROFILES: { svg: true, svgFilters: true },
        FORBID_TAGS: ['script', 'foreignObject', 'iframe', 'object', 'embed'],
        FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'xlink:href'],
      });
      buffer = Buffer.from(cleanSvg, 'utf-8');
    }

    // file-type ile dosya içeriğinden gerçek MIME tipini doğrula
    const detectedType = await fileTypeFromBuffer(buffer);
    if (detectedType) {
      const clientType = file.type.toLowerCase();
      const detectedMime = detectedType.mime.toLowerCase();

      const isClientImage = clientType.startsWith('image/');
      const isDetectedImage = detectedMime.startsWith('image/');
      const isClientVideo = clientType.startsWith('video/');
      const isDetectedVideo = detectedMime.startsWith('video/');
      const isClientPdf = clientType === 'application/pdf';
      const isDetectedPdf = detectedMime === 'application/pdf';

      const isTypeMatch =
        clientType === detectedMime ||
        (isClientImage && isDetectedImage) ||
        (isClientVideo && isDetectedVideo) ||
        (isClientPdf && isDetectedPdf);

      if (!isTypeMatch) {
        return NextResponse.json(
          { error: 'Dosya içeriği ile iddia edilen dosya tipi uyuşmuyor.' },
          { status: 400 }
        );
      }
    } else if (file.type.toLowerCase() === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg')) {
      // SVG dosyaları düz metin/XML olduğu için file-type binary imzası bulamayabilir
      const svgHead = buffer.toString('utf-8', 0, 500);
      if (!svgHead.includes('<svg') && !svgHead.includes('<?xml')) {
        return NextResponse.json(
          { error: 'Geçersiz veya bozuk SVG dosya içeriği.' },
          { status: 400 }
        );
      }
    } else {
      // file-type tanımadıysa ve bilinen bir metin formatı değilse reddet
      return NextResponse.json(
        { error: 'Geçersiz veya desteklenmeyen dosya içeriği.' },
        { status: 400 }
      );
    }

    // Sunucu Tarafı Güvenlik ve Yapay Zeka Moderasyon Taraması (Müstehcenlik, Şiddet, Silah)
    if (file.type.startsWith('image/')) {
      const moderation = await classifyImageServer(buffer);
      if (!moderation.isSafe) {
        return NextResponse.json(
          {
            error: moderation.unsafeReason || 'Görselinizde uygunsuz içerik tespit edildi.',
            flaggedCategory: moderation.flaggedCategory,
            feedbackPrompt: 'Bunun hatalı bir tespit olduğunu düşünüyorsanız lütfen bizimle iletişime geçin veya geri bildirimde bulunun.',
          },
          { status: 422 }
        );
      }
    } else if (file.type.startsWith('video/')) {
      const moderation = await classifyVideoServer(buffer);
      if (!moderation.isSafe) {
        return NextResponse.json(
          {
            error: moderation.unsafeReason || 'Videonuzda uygunsuz içerik tespit edildi.',
            flaggedCategory: moderation.flaggedCategory,
            feedbackPrompt: 'Bunun hatalı bir tespit olduğunu düşünüyorsanız lütfen bizimle iletişime geçin veya geri bildirimde bulunun.',
          },
          { status: 422 }
        );
      }
    }

    // Determine target folder
    let targetFolder: R2Folder = isVideo ? 'videos' : 'posts';
    if (requestedFolder && (ALLOWED_FOLDERS as readonly string[]).includes(requestedFolder)) {
      targetFolder = requestedFolder as R2Folder;
    } else if (requestedFolder === 'editor' || requestedFolder === 'editor-images') {
      targetFolder = 'article';
    }

    const cleanFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
    const fileName = `${Date.now()}_${Math.random().toString(36).substring(2, 8)}_${cleanFileName}`;

    // 1. Primary: Upload directly to Cloudflare R2
    try {
      const { publicVideoUrl, fileKey } = await uploadBufferToR2(buffer, fileName, file.type, targetFolder);
      if (publicVideoUrl) {
        return NextResponse.json({
          success: true,
          url: publicVideoUrl,
          fileKey,
          provider: 'cloudflare-r2',
        });
      }
    } catch (r2Err: unknown) {
      console.error('[API Upload Error - Cloudflare R2]:', (r2Err as Error)?.message || r2Err);

      // Development fallback only if R2 credentials missing in local dev
      if (process.env.NODE_ENV !== 'production') {
        const base64 = buffer.toString('base64');
        const dataUrl = `data:${file.type};base64,${base64}`;
        return NextResponse.json({
          success: true,
          url: dataUrl,
          warning: 'R2 erişim bilgileri bulunamadığı için dosya yerel dev ortamında Base64 olarak saklandı.',
          provider: 'base64-dev',
        });
      }

      throw r2Err;
    }

    return NextResponse.json({ error: 'Dosya yüklenemedi.' }, { status: 500 });
  } catch (err: unknown) {
    console.error('[API Upload Error]', err);
    return NextResponse.json({ error: (err as Error)?.message || 'Dosya yüklenirken sunucu hatası oluştu.' }, { status: 500 });
  }
}


