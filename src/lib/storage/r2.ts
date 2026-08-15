import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const accountId = process.env.CLOUDFLARE_R2_ACCOUNT_ID || '';
const accessKeyId = process.env.CLOUDFLARE_R2_ACCESS_KEY_ID || '';
const secretAccessKey = process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY || '';
const bucketName = process.env.CLOUDFLARE_R2_BUCKET_NAME || 'ideora';
const publicUrlBase = process.env.CLOUDFLARE_R2_PUBLIC_URL || 'https://pub-r2.ideora.com.tr';

export type R2Folder =
  | 'videos'
  | 'posts'
  | 'thumbnails'
  | 'spot'
  | 'avatars'
  | 'covers'
  | 'article'
  | 'clubs'
  | 'projects';

const s3 = new S3Client({
  region: 'auto',
  endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId,
    secretAccessKey,
  },
});

/**
 * Extracts object key from a full Cloudflare R2 URL or relative key path.
 */
export function extractR2Key(urlOrKey: string): string | null {
  if (!urlOrKey || typeof urlOrKey !== 'string') return null;

  const trimmed = urlOrKey.trim();

  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    try {
      const parsedUrl = new URL(trimmed);
      // Strip leading slash
      const key = parsedUrl.pathname.replace(/^\//, '');
      return key || null;
    } catch {
      return null;
    }
  }

  return trimmed;
}

/**
 * Generates a pre-signed URL for direct browser uploads to Cloudflare R2.
 */
export async function generateR2UploadUrl(
  fileName: string,
  contentType: string,
  folder: R2Folder = 'spot'
) {
  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error('Cloudflare R2 erişim bilgileri tanımlanmamış. apphosting.yaml secret ayarlarını kontrol edin.');
  }

  const extension = fileName.split('.').pop() || (contentType.startsWith('video/') ? 'mp4' : 'png');
  const fileKey = `${folder}/${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${extension}`;

  const command = new PutObjectCommand({
    Bucket: bucketName,
    Key: fileKey,
    ContentType: contentType,
  });

  // Pre-signed URL valid for 15 minutes
  const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 900 });
  const publicVideoUrl = `${publicUrlBase.replace(/\/$/, '')}/${fileKey}`;

  return {
    uploadUrl,
    fileKey,
    publicVideoUrl,
  };
}

/**
 * Uploads a buffer directly to Cloudflare R2 bucket.
 */
export async function uploadBufferToR2(
  buffer: Buffer,
  fileName: string,
  contentType: string,
  folder: R2Folder = 'videos'
) {
  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error('Cloudflare R2 erişim bilgileri tanımlanmamış.');
  }

  const extension = fileName.split('.').pop() || (contentType.startsWith('video/') ? 'mp4' : 'png');
  const fileKey = `${folder}/${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${extension}`;

  const command = new PutObjectCommand({
    Bucket: bucketName,
    Key: fileKey,
    Body: buffer,
    ContentType: contentType,
  });

  await s3.send(command);
  const publicVideoUrl = `${publicUrlBase.replace(/\/$/, '')}/${fileKey}`;

  return {
    publicVideoUrl,
    fileKey,
  };
}

/**
 * Deletes an object from Cloudflare R2 using its Key or full URL.
 */
export async function deleteObjectFromR2(urlOrKey: string): Promise<boolean> {
  const fileKey = extractR2Key(urlOrKey);
  if (!fileKey) return false;

  if (!accountId || !accessKeyId || !secretAccessKey) {
    console.warn('[R2 Delete Warning] Cloudflare R2 credentials missing, skipping deletion:', fileKey);
    return false;
  }

  try {
    const command = new DeleteObjectCommand({
      Bucket: bucketName,
      Key: fileKey,
    });
    await s3.send(command);
    console.log(`[Cloudflare R2] Successfully deleted object: ${fileKey}`);
    return true;
  } catch (err) {
    console.warn(`[Cloudflare R2 Delete Error] Failed to delete ${fileKey}:`, err);
    return false;
  }
}

/**
 * Extracts a Set of all Cloudflare R2 media URLs / keys from any input structure.
 */
export function extractR2MediaUrls(input: unknown): Set<string> {
  const found = new Set<string>();
  if (!input) return found;

  const processString = (str: string) => {
    if (!str || typeof str !== 'string') return;
    const trimmed = str.trim();
    if (!trimmed) return;

    if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || /^(videos|posts|thumbnails|spot|avatars|covers|article|clubs|projects)\//.test(trimmed)) {
      const key = extractR2Key(trimmed);
      if (key && (trimmed.includes('r2.dev') || trimmed.includes('ideora.com') || /^(videos|posts|thumbnails|spot|avatars|covers|article|clubs|projects)\//.test(key))) {
        found.add(trimmed);
      }
    }

    const urlRegex = /https?:\/\/[^\s"'<>]+\.(?:png|jpe?g|webp|gif|svg|mp4|webm|mov|m4v|mkv|pdf)(\?[^\s"'<>]*)?/gi;
    let match;
    while ((match = urlRegex.exec(str)) !== null) {
      const url = match[0];
      const key = extractR2Key(url);
      if (key && (url.includes('r2.dev') || url.includes('ideora.com') || /^(videos|posts|thumbnails|spot|avatars|covers|article|clubs|projects)\//.test(key))) {
        found.add(url);
      }
    }
  };

  const traverse = (item: unknown) => {
    if (!item) return;
    if (typeof item === 'string') {
      processString(item);
    } else if (Array.isArray(item)) {
      item.forEach(traverse);
    } else if (typeof item === 'object') {
      Object.values(item as Record<string, unknown>).forEach(traverse);
    }
  };

  traverse(input);
  return found;
}

/**
 * Extracts and deletes all Cloudflare R2 media files (images, videos, documents) found in the input.
 * Input can be a URL string, HTML/JSON content string, array of URLs, or an object structure.
 */
export async function extractAndDeleteR2Media(input: unknown): Promise<number> {
  const foundKeysOrUrls = extractR2MediaUrls(input);
  if (foundKeysOrUrls.size === 0) return 0;

  let deletedCount = 0;
  await Promise.allSettled(
    Array.from(foundKeysOrUrls).map(async (target) => {
      const ok = await deleteObjectFromR2(target);
      if (ok) deletedCount++;
    })
  );

  return deletedCount;
}

/**
 * Compares old content/object with new content/object and deletes any Cloudflare R2 media files
 * that were present in old input but are missing in new input (i.e. removed by user during edit).
 */
export async function deleteRemovedR2Media(oldInput: unknown, newInput: unknown): Promise<number> {
  const oldUrls = extractR2MediaUrls(oldInput);
  if (oldUrls.size === 0) return 0;

  const newUrls = extractR2MediaUrls(newInput);
  const removedUrls: string[] = [];

  for (const url of Array.from(oldUrls)) {
    const oldKey = extractR2Key(url);
    let stillExists = false;

    for (const newUrl of Array.from(newUrls)) {
      if (newUrl === url || (oldKey && extractR2Key(newUrl) === oldKey)) {
        stillExists = true;
        break;
      }
    }

    if (!stillExists) {
      removedUrls.push(url);
    }
  }

  if (removedUrls.length === 0) return 0;

  let deletedCount = 0;
  await Promise.allSettled(
    removedUrls.map(async (target) => {
      const ok = await deleteObjectFromR2(target);
      if (ok) deletedCount++;
    })
  );

  return deletedCount;
}



