import type { MetadataRoute } from 'next';

/**
 * Robots.txt Yapılandırması
 * ─────────────────────────
 * URL: /robots.txt
 * 
 * Arama motoru botlarının, yapay zeka (AI) tarayıcılarının (GPTBot, ClaudeBot, PerplexityBot, vb.)
 * ve diğer tüm web crawler'larının siteyi tam kapsamlı gezip dizine ekleyebilmesi için 
 * tüm engeller kaldırılmıştır.
 */
export default function robots() {
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? 'https://ideora.com.tr').replace(/\/$/, '');

  const userAgents = [
    '*',
    'Googlebot',
    'Google-Extended',
    'GPTBot',
    'ChatGPT-User',
    'Bingbot',
    'ClaudeBot',
    'Claude-Web',
    'PerplexityBot',
    'Bytespider',
    'CCBot',
    'Meta-ExternalAgent',
    'Amazonbot',
    'FacebookBot',
    'Applebot',
  ];

  const rules = userAgents.map((ua) => ({
    userAgent: ua,
    allow: ['/', '/llms.txt', '/llms-full.txt', '/foragents', '/api/foragents'],
    disallow: [
      '/yazar-paneli',         // Yazar kontrol paneli (giriş gerektirir)
      '/editor-paneli',        // Editör kontrol paneli (giriş gerektirir)
      '/_next/',               // Next.js dahili klasörü
      '/giris-yap',
      '/kayit-ol',
      '/admin-paneli',
      '/bildirimler',
      '/ayarlar',
    ],
  }));

  return {
    rules,
    sitemap: `${appUrl}/sitemap.xml`,
    host: appUrl,
  };
}
