/**
 * Yardımcı Fonksiyonlar (Utilities)
 * -----------------------------------
 * Uygulama genelinde kullanılan genel amaçlı araç fonksiyonları.
 */

import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import slugifyLib from 'slugify';

// ─── Tailwind Sınıf Birleştirici ────────────────────────────────────────────

/**
 * shadcn/ui bileşenlerinde standart kullanım.
 * clsx ile koşullu sınıfları birleştirir, tailwind-merge ile
 * çakışan Tailwind sınıflarını akıllıca çözer.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ─── Türkçe Slug Üreteci ────────────────────────────────────────────────────

/**
 * Türkçe karakter destekli slug üretici.
 * ğ→g, ü→u, ş→s, ı→i, ö→o, ç→c dönüşümlerini yapar.
 */
export function createSlug(text: string): string {
  return slugifyLib(text, {
    lower: true,
    strict: true,
    locale: 'tr',
    trim: true,
  });
}

// ─── Tarih Formatlayıcıları ─────────────────────────────────────────────────

/**
 * Tarih/saat string'ini Türkçe görece zaman formatına dönüştürür.
 */
export function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSecs < 60) return 'Az önce';
  if (diffMins < 60) return `${diffMins} dakika önce`;
  if (diffHours < 24) return `${diffHours} saat önce`;
  if (diffDays < 7) return `${diffDays} gün önce`;

  return new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

/**
 * Tarih/saat string'ini tam Türkçe tarih formatına dönüştürür.
 */
export function formatDate(dateString: string): string {
  return new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(dateString));
}

// ─── Okuma Süresi Hesaplayıcı ───────────────────────────────────────────────

/**
 * Makale içeriğinden tahmini okuma süresini hesaplar.
 * Ortalama okuma hızı: 200 kelime/dakika.
 */
export function calculateReadingTime(content: string): string {
  if (!content) return '1 dk okuma';
  let plainText = content;
  if (typeof content === 'string' && content.trim().startsWith('{') && content.includes('"type"')) {
    try {
      const parsed = JSON.parse(content);
      const extractText = (node: any): string => {
        if (node.text) return node.text;
        if (node.content && Array.isArray(node.content)) {
          return node.content.map(extractText).join(' ');
        }
        return '';
      };
      plainText = extractText(parsed);
    } catch {
      plainText = content.replace(/<[^>]*>/g, '');
    }
  } else {
    plainText = content.replace(/<[^>]*>/g, '');
  }

  const wordCount = plainText.trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.ceil(wordCount / 200));
  return `${minutes} dk okuma`;
}

// ─── Metin Kısaltıcı ────────────────────────────────────────────────────────

export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trimEnd() + '...';
}

// ─── API Güvenlik Yardımcısı ─────────────────────────────────────────────────

/**
 * HTTP isteğinden Bearer token'ı çıkarır.
 */
export function extractBearerToken(authHeader: string | null): string | null {
  if (!authHeader?.startsWith('Bearer ')) return null;
  const token = authHeader.split('Bearer ')[1];
  return token?.trim() || null;
}

// ─── Video URL Algılayıcı ───────────────────────────────────────────────────

/**
 * URL'nin bir video dosyasına (MP4, WebM, MOV, M3U8, R2/Firebase video yolları)
 * ait olup olmadığını kontrol eder.
 */
export function isVideoUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  const lowerUrl = url.toLowerCase();
  const cleanUrl = lowerUrl.split('?')[0];

  const videoExtensions = ['.mp4', '.webm', '.mov', '.m3u8', '.m4v', '.mkv', '.avi', '.ogv', '.3gp'];
  if (videoExtensions.some((ext) => cleanUrl.endsWith(ext) || lowerUrl.includes(ext + '?') || lowerUrl.includes(ext + '&'))) {
    return true;
  }

  if (
    lowerUrl.includes('videos_') ||
    lowerUrl.includes('/videos/') ||
    lowerUrl.includes('%2fvideos%2f') ||
    lowerUrl.includes('video/mp4') ||
    lowerUrl.includes('video/webm') ||
    lowerUrl.includes('video/quicktime') ||
    lowerUrl.startsWith('blob:')
  ) {
    return true;
  }

  return false;
}

// ─── Video URL Formatlayıcı & Düzeltici ─────────────────────────────────────

/**
 * Parses raw media/image URL inputs from DB (handles Array, Postgres array string '{url}', JSON array string '["url"]', or raw URL string).
 */
export function parseMediaUrls(rawInput: unknown): string[] {
  if (!rawInput) return [];

  if (Array.isArray(rawInput)) {
    return rawInput.map(item => parseMediaUrls(item)).flat().filter(Boolean);
  }

  if (typeof rawInput === 'string') {
    let str = rawInput.trim();
    if (!str) return [];

    // Postgres array format e.g. "{https://url1,https://url2}"
    if (str.startsWith('{') && str.endsWith('}')) {
      str = str.slice(1, -1);
      return str.split(',').map(s => s.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
    }

    // JSON array format e.g. '["https://url"]'
    if (str.startsWith('[') && str.endsWith(']')) {
      try {
        const parsed = JSON.parse(str);
        if (Array.isArray(parsed)) {
          return parsed.map(s => String(s).trim()).filter(Boolean);
        }
      } catch (_) {}
    }

    // Strip surrounding quotes
    str = str.replace(/^["']|["']$/g, '');
    return [str];
  }

  return [];
}

// ─── Video & Görsel URL Formatlayıcı & Düzeltici ─────────────────────────────

/**
 * Medya/Video URL'sini tam ve geçerli bir HTTPS adresine dönüştürür.
 * Tırnak, parantez veya Postgres süslü parantezlerini temizler.
 * Protokol (https://) veya domain adı eksikse Cloudflare R2 URL'si ile tamamlar.
 */
export function formatVideoUrl(rawUrl?: string | null): string {
  if (!rawUrl) return '';

  // Baştaki ve sondaki tırnak, süslü parantez, koseli parantez artıklarını temizle
  let url = rawUrl.trim().replace(/^[\{"'\[]+|[\}"'\]]+$/g, '');
  if (!url) return '';

  // Eğer zaten tam http/https adresi ise (Firebase, Supabase, Google, R2 vb.)
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url.replace('://video.ideora.com.tr', '://videos.ideora.com.tr');
  }

  // Protokolsüz //video.ideora.com.tr
  if (url.startsWith('//')) {
    url = 'https:' + url;
    return url.replace('://video.ideora.com.tr', '://videos.ideora.com.tr');
  }

  // Protokolsüz domain (video.ideora.com.tr/... veya videos.ideora.com.tr/...)
  if (url.startsWith('video.ideora.com.tr') || url.startsWith('videos.ideora.com.tr')) {
    url = 'https://' + url.replace('video.ideora.com.tr', 'videos.ideora.com.tr');
    return url;
  }

  // Eksik bağıl dosya adı ise (Örn: "1786020480355-id7ef6t.mp4" veya "videos/1786020480355-id7ef6t.mp4")
  const baseUrl = (process.env.CLOUDFLARE_R2_PUBLIC_URL || 'https://videos.ideora.com.tr').replace(/\/$/, '');
  const cleanPath = url.startsWith('/') ? url : `/${url}`;

  if (!cleanPath.startsWith('/videos/') && !cleanPath.startsWith('/spot/') && !cleanPath.startsWith('/projects/')) {
    return `${baseUrl}/videos${cleanPath}`;
  }

  return `${baseUrl}${cleanPath}`;
}
