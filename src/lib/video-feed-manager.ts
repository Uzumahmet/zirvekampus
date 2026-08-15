export interface VideoFeedItem {
  id: string;
  element: HTMLElement;
  ratio: number;
  play: () => void;
  pause: () => void;
  load?: () => void;
  unload?: () => void;
  isLoaded: boolean;
}

class VideoFeedManager {
  private items: Map<string, VideoFeedItem> = new Map();
  private observer: IntersectionObserver | null = null;
  private currentPlayingId: string | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      // 100 eşik değeri ile hassas yüzde takibi (0.00'dan 1.00'a kadar)
      const thresholds = Array.from({ length: 101 }, (_, i) => i / 100);

      this.observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            const id = (entry.target as HTMLElement).dataset.feedVideoId;
            if (!id) return;
            const item = this.items.get(id);
            if (item) {
              item.ratio = entry.isIntersecting ? entry.intersectionRatio : 0;
            }
          });
          this.evaluate();
        },
        { threshold: thresholds }
      );

      // Sekme değiştirildiğinde veya arka plana alındığında tüm videoları durdur
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          this.pauseAll();
        } else {
          this.evaluate();
        }
      });
    }
  }

  register(id: string, element: HTMLElement, play: () => void, pause: () => void, load?: () => void, unload?: () => void) {
    if (!this.observer) return;
    element.dataset.feedVideoId = id;
    this.items.set(id, { id, element, ratio: 0, play, pause, load, unload, isLoaded: false });
    this.observer.observe(element);

    // Sayfa F5 ile yenilendiğinde videonun ekrandaki durumunu anında ölçüp oynat
    if (typeof window !== 'undefined') {
      setTimeout(() => {
        if (!this.items.has(id)) return;
        const rect = element.getBoundingClientRect();
        const windowHeight = window.innerHeight || document.documentElement.clientHeight;
        if (windowHeight > 0 && rect.height > 0) {
          const visibleHeight = Math.max(0, Math.min(rect.bottom, windowHeight) - Math.max(rect.top, 0));
          const ratio = visibleHeight / rect.height;
          const item = this.items.get(id);
          if (item) {
            item.ratio = ratio;
            this.evaluate();
          }
        }
      }, 50);
    }
  }

  unregister(id: string) {
    const item = this.items.get(id);
    if (item && this.observer) {
      if (item.isLoaded && item.unload) {
        item.unload();
      }
      this.observer.unobserve(item.element);
      this.items.delete(id);
      if (this.currentPlayingId === id) {
        this.currentPlayingId = null;
        this.evaluate();
      }
    }
  }

  pauseAll() {
    this.items.forEach((item) => item.pause());
    this.currentPlayingId = null;
  }

  evaluate() {
    let bestId: string | null = null;
    let maxRatio = 0;

    // Videonun ekranda görünür kabul edilip otomatik başlaması için minimum oran (%15)
    const MIN_REQUIRED_RATIO = 0.15;
    
    // Videonun bellekte yüklü kalması için gerekli görünürlük sınırı (daha geniş marj)
    // ratio > 0 ise viewport'ta demektir.
    const LOAD_RATIO_THRESHOLD = 0.05;

    this.items.forEach((item) => {
      // Memory cleanup: Load or Unload based on visibility
      if (item.ratio >= LOAD_RATIO_THRESHOLD) {
        if (!item.isLoaded) {
          item.isLoaded = true;
          if (item.load) item.load();
        }
      } else if (item.ratio === 0) {
        if (item.isLoaded) {
          item.isLoaded = false;
          item.pause();
          if (item.unload) item.unload();
        }
      }
    });

    this.items.forEach((item) => {
      if (item.ratio >= MIN_REQUIRED_RATIO) {
        if (item.ratio > maxRatio) {
          maxRatio = item.ratio;
          bestId = item.id;
        }
      }
    });

    if (bestId !== this.currentPlayingId) {
      // Önceki oynatılan videoyu durdur
      if (this.currentPlayingId) {
        const prevItem = this.items.get(this.currentPlayingId);
        if (prevItem && prevItem.id !== bestId) {
          prevItem.pause();
        }
      }

      // Ekranda en fazla yüzdeyle görünen videoyu oynat
      if (bestId) {
        const bestItem = this.items.get(bestId);
        if (bestItem) {
          bestItem.play();
        }
      }

      this.currentPlayingId = bestId;
    } else if (bestId && this.currentPlayingId === bestId) {
      const bestItem = this.items.get(bestId);
      if (bestItem) {
        bestItem.play();
      }
    } else if (!bestId && this.currentPlayingId) {
      const prevItem = this.items.get(this.currentPlayingId);
      if (prevItem) {
        prevItem.pause();
      }
      this.currentPlayingId = null;
    }
  }
}

export const videoFeedManager = new VideoFeedManager();
