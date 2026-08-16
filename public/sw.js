/**
 * Ideora Progressive Web App & Offline Feed Service Worker
 * Workbox + Cache Storage tabanlı Akış ve Medya Önbellekleme
 */

importScripts('https://storage.googleapis.com/workbox-cdn/releases/6.5.4/workbox-sw.js');

if (workbox) {
  workbox.core.skipWaiting();
  workbox.core.clientsClaim();
  console.log('Ideora Service Worker v2 yüklendi.');

  // 1. Statik Dosyalar & Görseller (Cache First Stratejisi)
  workbox.routing.registerRoute(
    ({ request }) => request.destination === 'image' || request.destination === 'style' || request.destination === 'font',
    new workbox.strategies.CacheFirst({
      cacheName: 'ideora-media-cache-v2',
      plugins: [
        new workbox.cacheableResponse.CacheableResponsePlugin({
          statuses: [0, 200],
        }),
        new workbox.expiration.ExpirationPlugin({
          maxEntries: 120, // En fazla 120 medya dosyası
          maxAgeSeconds: 7 * 24 * 60 * 60, // 7 gün sakla
        }),
      ],
    })
  );

  // 2. HLS Video Parçaları (.ts ve .m3u8 dosyaları)
  workbox.routing.registerRoute(
    ({ url }) => url.pathname.endsWith('.ts') || url.pathname.endsWith('.m3u8'),
    new workbox.strategies.CacheFirst({
      cacheName: 'ideora-hls-video-cache-v2',
      plugins: [
        new workbox.cacheableResponse.CacheableResponsePlugin({
          statuses: [0, 200],
        }),
        new workbox.expiration.ExpirationPlugin({
          maxEntries: 60, // 60 video parçası
          maxAgeSeconds: 3 * 24 * 60 * 60, // 3 gün
        }),
      ],
    })
  );

  // 3. Feed & Anasayfa API Yanıtları (Network First Stratejisi - Güncel Veri Öncelikli, Çevrimdışı Yedekli)
  workbox.routing.registerRoute(
    ({ url }) => url.pathname.startsWith('/api/init-home') || url.pathname.startsWith('/api/projects') || url.pathname.startsWith('/api/video'),
    new workbox.strategies.NetworkFirst({
      cacheName: 'ideora-feed-api-cache-v2',
      networkTimeoutSeconds: 3,
      plugins: [
        new workbox.cacheableResponse.CacheableResponsePlugin({
          statuses: [200],
        }),
        new workbox.expiration.ExpirationPlugin({
          maxEntries: 30,
          maxAgeSeconds: 24 * 60 * 60, // Çevrimdışıyken 24 saate kadar yedek önbellek
        }),
      ],
    })
  );
} else {
  // Standart Cache Fallback
  self.addEventListener('fetch', (event) => {
    // Pass through
  });
}
