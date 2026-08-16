import { Metadata } from 'next';
import NasilUyeOlunurClient from './NasilUyeOlunurClient';
import { safeJsonLd } from '@/lib/json-ld';

export const metadata: Metadata = {
  title: "ideora'e Nasıl Üye Olunur? Adım Adım Kayıt Rehberi",
  description: "ideora'e üye olmak için okul e-postası şart değil — herhangi bir e-postayla, birkaç adımda ücretsiz kayıt olabilirsin. Adım adım anlatıyoruz.",
};

export default function NasilUyeOlunurPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": [
      {
        "@type": "Question",
        "name": "Kayıt olmak için okul e-postası şart mı?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Hayır. Herhangi bir e-posta adresiyle kayıt olabilirsin, okul e-postası zorunlu değildir."
        }
      },
      {
        "@type": "Question",
        "name": "Kayıt için bölüm veya fakülte bilgisi giriyor muyum?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Kayıt sırasında sadece ad-soyad, e-posta ve şifre isteniyor."
        }
      },
      {
        "@type": "Question",
        "name": "ideora'e kayıt olmak ücretsiz mi?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Evet, ideora'e kayıt olmak ve platformu kullanmak tamamen ücretsizdir."
        }
      }
    ]
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      <NasilUyeOlunurClient />
    </>
  );
}
