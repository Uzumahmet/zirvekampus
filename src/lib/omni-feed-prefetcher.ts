/**
 * OmniFeedPrefetcher
 * 
 * Anasayfada (Feed) aşağı kaydırıldıkça ekrana yaklaşan sonraki 2-3 gönderinin
 * görsellerini, avatarlarını ve video playlist/segment kaynaklarını arka planda
 * önceden indirip belleğe ve Service Worker önbelleğine alır.
 */

import { formatVideoUrl } from '@/lib/utils';

export interface FeedMediaItem {
  id: string;
  type: 'article' | 'project' | 'post' | 'video';
  imageUrls?: string[];
  avatarUrl?: string | null;
  videoUrl?: string;
}

class OmniFeedPrefetcher {
  private prefetchedUrls: Set<string> = new Set();

  /**
   * Belirtilen URL'leri arka planda sessizce prefetch eder.
   */
  public prefetchUrl(rawUrl: string, type: 'image' | 'video' | 'fetch' = 'image') {
    if (!rawUrl || typeof window === 'undefined') return;
    const url = formatVideoUrl(rawUrl);
    if (!url || this.prefetchedUrls.has(url)) return;

    this.prefetchedUrls.add(url);

    if (type === 'image') {
      const img = new Image();
      img.src = url;
    } else if (type === 'video' || type === 'fetch') {
      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.as = type === 'video' ? 'fetch' : 'fetch';
      link.href = url;
      link.crossOrigin = 'anonymous';
      document.head.appendChild(link);

      // Ayrıca low-priority fetch ile Service Worker cache'e düşmesini sağla
      fetch(url, { priority: 'low', mode: 'cors' }).catch(() => {});
    }
  }

  /**
   * Aktif görünür gönderi indeksine göre sonraki PREFETCH_COUNT kadar gönderiyi önceden yükler.
   */
  public prefetchUpcomingItems(currentIndex: number, items: FeedMediaItem[], prefetchCount: number = 3) {
    const upcoming = items.slice(currentIndex + 1, currentIndex + 1 + prefetchCount);

    upcoming.forEach((item) => {
      // 1. Profil avatarını önceden yükle
      if (item.avatarUrl) {
        this.prefetchUrl(item.avatarUrl, 'image');
      }

      // 2. Gönderi/Proje görsellerini önceden yükle
      if (item.imageUrls && item.imageUrls.length > 0) {
        item.imageUrls.forEach((imgUrl) => this.prefetchUrl(imgUrl, 'image'));
      }

      // 3. Video kaynaklarını (HLS .m3u8 veya .mp4) önceden yükle
      if (item.videoUrl) {
        this.prefetchUrl(item.videoUrl, 'video');
      }
    });
  }
}

export const omniFeedPrefetcher = new OmniFeedPrefetcher();
