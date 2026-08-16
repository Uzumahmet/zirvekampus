/** @type {import('next').NextConfig} */
// Force rebuild cache invalidation - timestamp: 2026-07-28T12:20:00
const nextConfig = {
  // Standalone çıktı: Firebase yükleme paketini 493 MB'tan ~30 MB'a düşürür (Derleme & Deploy hızlanır)
  // output: 'standalone',

  // Deneysel Özellikler
  experimental: {
    // Server Actions (Next.js 14'te stable)
    serverActions: {
      bodySizeLimit: '4mb',
    },
    // Firebase Admin SDK & nsfwjs client bundle'a girmesin
    serverComponentsExternalPackages: ['firebase-admin', 'nsfwjs'],
  },

  // SWC ile daha hızlı derleme (Babel yerine)
  swcMinify: true,

  // Production'da source map üretme → build daha hızlı
  productionBrowserSourceMaps: false,

  // TypeScript hatalarında build durmasın (CI için isteğe bağlı)
  // typescript: { ignoreBuildErrors: false },

  // ESLint'i build sırasında çalıştırma (ayri komutla çalıştır)
  eslint: {
    ignoreDuringBuilds: true,
  },

  // Resim optimizasyonu için izin verilen domainler
  images: {
    remotePatterns: [
      {
        // Google Profile fotoğrafları (Firebase Auth)
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
      },
      {
        // Supabase Storage (kapak görselleri)
        protocol: 'https',
        hostname: '*.supabase.co',
      },
      {
        // Firebase Storage (Klasik domain)
        protocol: 'https',
        hostname: 'firebasestorage.googleapis.com',
      },
      {
        // Firebase Storage (Yeni Firebase App domainleri)
        protocol: 'https',
        hostname: '*.firebasestorage.app',
      },
      {
        protocol: 'https',
        hostname: 'firebasestorage.app',
      },
      {
        protocol: 'https',
        hostname: '*.r2.dev',
      },
      {
        protocol: 'https',
        hostname: 'videos.ideora.com.tr',
      },
      {
        protocol: 'https',
        hostname: 'sport.ideora.com.tr',
      },
      {
        protocol: 'https',
        hostname: 'pub-r2.ideora.com.tr',
      },
      {
        protocol: 'https',
        hostname: '*.ideora.com.tr',
      },
    ],
  },

  // 301 Kalıcı Yönlendirmeler (Permanent Redirects)
  async redirects() {
    return [
      {
        source: '/gizlilik-ve-kvkk',
        destination: '/sozlesmeler/gizlilik-politikasi',
        permanent: true,
      },
    ];
  },

  // Güvenlik Header'ları & Önbellek Politikaları
  async headers() {
    const isProd = process.env.NODE_ENV === 'production';

    const securityHeaders = [
      {
        key: 'X-Content-Type-Options',
        value: 'nosniff',
      },
      {
        key: 'X-Frame-Options',
        value: 'DENY',
      },
      {
        key: 'X-XSS-Protection',
        value: '1; mode=block',
      },
      {
        key: 'Referrer-Policy',
        value: 'strict-origin-when-cross-origin',
      },
      {
        key: 'Permissions-Policy',
        value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
      },
      {
        key: 'Cross-Origin-Opener-Policy',
        value: 'same-origin-allow-popups',
      },
    ];

    // HSTS (Strict-Transport-Security) sadece production'da eklenir
    if (isProd) {
      securityHeaders.push({
        key: 'Strict-Transport-Security',
        value: 'max-age=31536000; includeSubDomains; preload',
      });
    }

    const cspDirectives = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://apis.google.com https://www.googletagmanager.com https://www.google-analytics.com https://static.cloudflareinsights.com https://cdn.jsdelivr.net",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      // blob: required for locally created object URLs (video/image previews)
      "img-src 'self' data: blob: https://*.supabase.co https://firebasestorage.googleapis.com https://*.firebasestorage.app https://firebasestorage.app https://lh3.googleusercontent.com https://www.google-analytics.com https://pub-r2.ideora.com.tr https://*.r2.dev https://*.ideora.com https://*.ideora.com.tr",
      "font-src 'self' https://fonts.gstatic.com",
      // media-src blob: is REQUIRED for <video src={blobUrl}> to work in browser
      "media-src 'self' blob: https://firebasestorage.googleapis.com https://*.firebasestorage.app https://firebasestorage.app https://pub-r2.ideora.com.tr https://*.r2.dev https://*.ideora.com https://*.ideora.com.tr https://*.supabase.co",
      "worker-src 'self' blob: https://cdn.jsdelivr.net",
      "connect-src 'self' https://*.supabase.co https://*.firebaseio.com https://*.googleapis.com https://firebasestorage.googleapis.com https://*.firebasestorage.app https://firebasestorage.app https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://www.google-analytics.com https://generativelanguage.googleapis.com https://pub-r2.ideora.com.tr https://*.r2.dev https://*.ideora.com https://*.ideora.com.tr https://*.r2.cloudflarestorage.com https://cloudflareinsights.com https://static.cloudflareinsights.com",
      "frame-src 'self' https://*.firebaseapp.com https://accounts.google.com",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ];

    // upgrade-insecure-requests sadece production'da eklenir, localhost'ta static chunk'ların (CSS/JS) HTTP 404 almasını önler
    if (isProd) {
      cspDirectives.push("upgrade-insecure-requests");
    }

    securityHeaders.push({
      key: 'Content-Security-Policy',
      value: cspDirectives.join('; '),
    });

    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
      {
        // Logo, görsel ve font gibi statik dosyaları tarayıcıda uzun süreli önbelleğe al
        source: '/:path*(svg|png|jpg|jpeg|webp|ico|woff2)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },
  // Webpack Config (pdfjs-dist için canvas modülünü yoksay)
  webpack: (config) => {
    config.resolve.alias.canvas = false;
    return config;
  },
};

module.exports = nextConfig;
