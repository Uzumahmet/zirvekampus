import type { Metadata, Viewport } from 'next';

export const viewport: Viewport = {
  themeColor: '#2563EB',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};
import { Inter, Playfair_Display, Merriweather } from 'next/font/google';
import '@/styles/globals.css';
import Providers from './providers';
import NavbarWrapper from '@/components/layout/navbar-wrapper';
import Footer from '@/components/layout/footer';
import LenisProvider from '@/components/layout/lenis-provider';
import CookieConsent, { CookieConsentScripts } from '@/components/ui/CookieConsent';
import MediaProtection from '@/components/shared/media-protection';
import { safeJsonLd } from '@/lib/json-ld';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-ui',
});

const playfairDisplay = Playfair_Display({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-display',
});

const merriweather = Merriweather({
  subsets: ['latin'],
  weight: ['400', '700'],
  style: ['normal', 'italic'],
  display: 'swap',
  variable: '--font-reading',
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? 'https://ideora.com.tr'),
  title: {
    default: 'ideora — Kampüsün Dijital Buluşma Noktası',
    template: '%s | ideora',
  },
  description:
    'ideora\'yı keşfedin! Kampüsünüzdeki insanların paylaşımlarına göz atın; makaleleri, kulüpleri ve projeleri takip edin. Hesabınızı oluşturarak bu ağa katılın.',
  keywords: [
    'ideora', 'kampüs sosyal platform', 'öğrenci platformu',
    'kampüs gönderi', 'kampüs spot', 'kısa video', 'öğrenci projesi', 'üniversite kulüpleri',
    'kampüs forum', 'öğrenci makalesi', 'kampüs topluluğu', 'üniversite sosyal ağ',
    'kampüs yazarları', 'öğrenci bağlantı',
  ],
  authors: [{ name: 'ideora Ekibi', url: 'https://ideora.com.tr' }],
  creator: 'ideora',
  publisher: 'ideora',
  manifest: '/manifest.json',
  icons: {
    icon: '/logo.png',
    shortcut: '/logo.png',
    apple: '/logo.png',
  },
  openGraph: {
    type: 'website',
    locale: 'tr_TR',
    url: process.env.NEXT_PUBLIC_APP_URL ?? 'https://ideora.com.tr',
    siteName: 'ideora',
    title: 'ideora — Kampüsün Dijital Buluşma Noktası',
    description: 'ideora\'yı keşfedin! Kampüsünüzdeki insanların paylaşımlarına göz atın; makaleleri, kulüpleri ve projeleri takip edin. Hesabınızı oluşturarak bu ağa katılın.',
    images: [
      {
        url: `${process.env.NEXT_PUBLIC_APP_URL ?? 'https://ideora.com.tr'}/og-image.png`,
        width: 1200,
        height: 630,
        alt: 'ideora — Kampüsün Dijital Buluşma Noktası',
        type: 'image/png',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@ideora',
    title: 'ideora — Kampüsün Dijital Buluşma Noktası',
    description: 'ideora\'yı keşfedin! Kampüsünüzdeki insanların paylaşımlarına göz atın; makaleleri, kulüpleri ve projeleri takip edin. Hesabınızı oluşturarak bu ağa katılın.',
    images: [
      {
        url: `${process.env.NEXT_PUBLIC_APP_URL ?? 'https://ideora.com.tr'}/og-image.png`,
        alt: 'ideora — Kampüsün Dijital Buluşma Noktası',
      },
    ],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

import ServiceWorkerRegister from '@/components/shared/sw-register';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? 'https://ideora.com.tr').replace(/\/$/, '');
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "name": "ideora",
      "url": appUrl,
      "logo": `${appUrl}/logo.png`,
      "sameAs": [
        "https://twitter.com/ideora"
      ]
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "name": "ideora",
      "alternateName": "ideora",
      "url": appUrl,
      "logo": `${appUrl}/logo.png`
    }
  ];

  return (
    <html lang="tr" className={`${inter.variable} ${playfairDisplay.variable} ${merriweather.variable}`} suppressHydrationWarning>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
        />
      </head>
      <body className="min-h-screen bg-background text-foreground antialiased">
        <CookieConsentScripts />
        <Providers>
          <ServiceWorkerRegister />
          <MediaProtection />
          <LenisProvider>
            <div className="flex flex-col min-h-screen">
              <NavbarWrapper />
              <main className="flex-1">
                {children}
              </main>
              <Footer />
            </div>
          </LenisProvider>
          <CookieConsent />
        </Providers>
      </body>
    </html>
  );
}
