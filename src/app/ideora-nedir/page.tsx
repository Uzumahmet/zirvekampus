import type { Metadata } from 'next';
import IdeoraNedirClient from './IdeoraNedirClient';
import { safeJsonLd } from '@/lib/json-ld';

export const metadata: Metadata = {
  title: 'ideora Nedir? — Öğrenci ve Kampüs Platformu Rehberi',
  description:
    'ideora nedir, neler yapabilirsin? Kulüp yönetimi, öğrenci projeleri, makale yayınlama ve anonim forum imkanları sunan öğrenci platformu hakkında tüm detaylar.',
  openGraph: {
    title: 'ideora Nedir? — Öğrenci ve Kampüs Platformu Rehberi',
    description:
      'ideora nedir, neler yapabilirsin? Kulüp yönetimi, öğrenci projeleri, makale yayınlama ve anonim forum imkanları sunan öğrenci platformu hakkında tüm detaylar.',
    url: `${process.env.NEXT_PUBLIC_APP_URL ?? 'https://ideora.com.tr'}/ideora-nedir`,
    siteName: 'ideora',
    locale: 'tr_TR',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ideora Nedir? — Öğrenci ve Kampüs Platformu Rehberi',
    description:
      'ideora nedir, neler yapabilirsin? Kulüp yönetimi, öğrenci projeleri, makale yayınlama ve anonim forum hakkında tüm detaylar.',
  },
  alternates: {
    canonical: `${process.env.NEXT_PUBLIC_APP_URL ?? 'https://ideora.com.tr'}/ideora-nedir`,
  },
};

export default function IdeoraNedirPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeJsonLd({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: [
              {
                '@type': 'Question',
                name: 'ideora Nedir?',
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: 'ideora, kulüp yönetimi, öğrenci projeleri, makale yayınlama ve forum tartışmalarını tek platformda birleştiren ücretsiz bir öğrenci platformudur.',
                },
              },
              {
                '@type': 'Question',
                name: 'ideora ücretsiz mi?',
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: 'Evet, ideora üzerindeki tüm temel özellikler öğrenciler için tamamen ücretsizdir.',
                },
              },
              {
                '@type': 'Question',
                name: 'ideora forumunda anonim paylaşım yapılabilir mi?',
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: 'Evet, ideora forumunda anonim olarak soru sorabilir ve tartışmalara katılabilirsiniz.',
                },
              },
            ],
          }),
        }}
      />
      <IdeoraNedirClient />
    </>
  );
}
