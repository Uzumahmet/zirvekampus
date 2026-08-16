import type { Metadata } from 'next';
import Link from 'next/link';
import { Shield, ShieldAlert, ShieldCheck, ArrowLeft, FileText } from 'lucide-react';
import { safeJsonLd } from '@/lib/json-ld';

export const metadata: Metadata = {
  title: 'Hukuki Sözleşmeler & Kullanım Şartları | ideora',
  description: 'ideora Kullanıcı Sözleşmesi, Gizlilik Politikası ve KVKK Aydınlatma Metni. Tüm yasal haklarınız ve platform kullanım kuralları.',
  alternates: {
    canonical: 'https://ideora.com.tr/sozlesmeler',
  },
};

export default function SozlesmelerHubPage() {
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? 'https://ideora.com.tr').replace(/\/$/, '');

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: 'ideora Hukuki Sözleşmeler ve Kullanım Şartları',
    url: `${appUrl}/sozlesmeler`,
    description: 'ideora platformuna ait Kullanıcı Sözleşmesi, Gizlilik Politikası ve KVKK Aydınlatma Metni.',
    publisher: {
      '@type': 'Organization',
      name: 'ideora',
      url: appUrl,
    },
    hasPart: [
      {
        '@type': 'WebPage',
        name: 'Kullanıcı Sözleşmesi ve Sorumluluk Reddi',
        url: `${appUrl}/sozlesmeler/kullanici-sozlesmesi`,
      },
      {
        '@type': 'WebPage',
        name: 'Gizlilik Politikası',
        url: `${appUrl}/sozlesmeler/gizlilik-politikasi`,
      },
      {
        '@type': 'WebPage',
        name: 'KVKK Aydınlatma Metni',
        url: `${appUrl}/sozlesmeler/kvkk`,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      <div className="max-w-4xl mx-auto px-4 py-12 space-y-12">
        {/* Üst Bilgi ve Navigasyon */}
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50 mb-6 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Ana Sayfaya Dön
          </Link>
          
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 rounded-2xl bg-brand-primary/10 text-brand-primary border border-brand-primary/20">
              <FileText className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50">
                Hukuki Sözleşmeler & Kullanım Şartları
              </h1>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
                ideora platformundaki yasal haklarınız, gizlilik esasları ve topluluk kurallarının tamamı.
              </p>
            </div>
          </div>
        </div>

        {/* Hızlı Erişim Kartları */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link
            href="/sozlesmeler/kullanici-sozlesmesi"
            className="p-6 rounded-2xl border border-red-500/20 bg-red-500/5 hover:bg-red-500/10 transition-all space-y-3 group"
          >
            <div className="p-2.5 rounded-xl bg-red-500/10 w-fit text-red-600 dark:text-red-400">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-50 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors">
              Kullanıcı Sözleşmesi
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Üyelik şartları, çoklu profil yönetimi, telif hakları ve sorumluluk reddi beyanı.
            </p>
          </Link>

          <Link
            href="/sozlesmeler/gizlilik-politikasi"
            className="p-6 rounded-2xl border border-blue-500/20 bg-blue-500/5 hover:bg-blue-500/10 transition-all space-y-3 group"
          >
            <div className="p-2.5 rounded-xl bg-blue-500/10 w-fit text-blue-600 dark:text-blue-400">
              <Shield className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-50 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
              Gizlilik Politikası
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Toplanan veriler, çerez kullanımı, bulut altyapı sağlayıcıları ve veri güvenliği ilkeleri.
            </p>
          </Link>

          <Link
            href="/sozlesmeler/kvkk"
            className="p-6 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 hover:bg-emerald-500/10 transition-all space-y-3 group"
          >
            <div className="p-2.5 rounded-xl bg-emerald-500/10 w-fit text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-50 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
              KVKK Aydınlatma Metni
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              6698 sayılı Kanun uyarınca veri sorumlusu bilgilendirmesi, işleme amaçları ve doğrudan veri silme hakkı.
            </p>
          </Link>
        </div>

        {/* Tüm Sözleşmelerin Tam Kelime Kelime Metni — AI ve Okuyucular İçin Taramaya Açık */}
        <div className="space-y-16 pt-8 border-t border-zinc-200 dark:border-zinc-800">
          <section id="kullanici-sozlesmesi" className="space-y-6">
            <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-4">
              <h2 className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-50">
                1. Kullanıcı Sözleşmesi & Sorumluluk Reddi (Özet Metin)
              </h2>
              <Link
                href="/sozlesmeler/kullanici-sozlesmesi"
                className="text-xs font-semibold text-brand-primary hover:underline"
              >
                Tam Sayfaya Git &rarr;
              </Link>
            </div>
            <div className="prose dark:prose-invert text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed space-y-3">
              <p>
                ideora, kullanıcıların akademik içerik, yorum, ders notu, görsel ve bağlantı paylaştığı açık ve bağımsız bir öğrenci platformudur. Kullanıcılar platformu kullanmaya başladıkları andan itibaren Kullanıcı Sözleşmesi ve Sorumluluk Reddi şartlarını kayıtsız şartsız kabul etmiş sayılırlar.
              </p>
              <ul className="list-disc pl-5 space-y-1">
                <li><strong>Bağımsız Statü:</strong> ideora bağımsız bir öğrenci projesidir; üniversite rektörlükleri veya resmi kurumlarla organik bağı yoktur.</li>
                <li><strong>Çoklu Profil Hakkı:</strong> Tek bir üyelik e-postası ile Hesaplar Merkezi üzerinden en fazla 3 adet alt profil oluşturulabilir.</li>
                <li><strong>Uyar-Kaldır Prensibi:</strong> Telif hakkı ihlallerinde 5651 sayılı kanun çerçevesinde Uyar-Kaldır prosedürü uygulanır (ideorasocial@gmail.com).</li>
                <li><strong>Sorumluluk Sınırı:</strong> Kullanıcıların yüklediği içeriklerin doğruluğu, telif yetkisi ve görsellerdeki kişisel rızalardan tamamen içeriği yükleyen kullanıcı sorumludur.</li>
              </ul>
            </div>
          </section>

          <section id="gizlilik-politikasi" className="space-y-6">
            <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-4">
              <h2 className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-50">
                2. Gizlilik Politikası (Özet Metin)
              </h2>
              <Link
                href="/sozlesmeler/gizlilik-politikasi"
                className="text-xs font-semibold text-brand-primary hover:underline"
              >
                Tam Sayfaya Git &rarr;
              </Link>
            </div>
            <div className="prose dark:prose-invert text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed space-y-3">
              <p>
                ideora, kullanıcı verilerini kişisel veri simsarlarına satmaz. Platformun sürdürülebilirliğini sağlamak ve altyapı giderlerini finanse etmek amacıyla GVK Mükerrer Madde 20/B istisnası kapsamında Google AdSense reklam hizmetini kullanır.
              </p>
              <ul className="list-disc pl-5 space-y-1">
                <li><strong>Fakülte Bilgisi Gizleme:</strong> Profil ayarlarından fakülte bilginizi kamuya açık profilinizde gizleyebilirsiniz.</li>
                <li><strong>Çerez Kullanımı:</strong> Oturum sürekliliği için zorunlu çerezler ile reklam sunumu ve istatistikler için çerezler kullanılır.</li>
                <li><strong>Yurtdışı Bulut Altyapısı (KVKK m. 9):</strong> Kimlik doğrulama Google Firebase (ABD), veritabanı Supabase (Frankfurt/AWS), medya depolama Cloudflare R2 (ABD) üzerinde standart sözleşme hükümleri ve açık rıza ile barındırılır.</li>
              </ul>
            </div>
          </section>

          <section id="kvkk" className="space-y-6">
            <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-4">
              <h2 className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-50">
                3. KVKK Aydınlatma Metni (Özet Metin)
              </h2>
              <Link
                href="/sozlesmeler/kvkk"
                className="text-xs font-semibold text-brand-primary hover:underline"
              >
                Tam Sayfaya Git &rarr;
              </Link>
            </div>
            <div className="prose dark:prose-invert text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed space-y-3">
              <p>
                6698 sayılı KVKK Madde 10 ve Madde 9 uyarınca Veri Sorumlusu olarak ideora Platform Yönetimi tarafından üyelerin ve ziyaretçilerin bilgilendirilmesi amacıyla hazırlanmıştır.
              </p>
              <ul className="list-disc pl-5 space-y-1">
                <li><strong>İşlenen Veriler:</strong> Kimlik (ad, soyad, kullanıcı adı, UID), iletişim (e-posta), fakülte/bölüm, kullanıcı içerikleri ve işlem güvenliği logları.</li>
                <li><strong>Yurtdışına Veri Aktarımı (KVKK m. 9):</strong> Firebase, Supabase ve Cloudflare R2 altyapıları üzerinden standart sözleşme hükümleri ve açık rıza kapsamında gerçekleştirilir.</li>
                <li><strong>Gelir Modeli:</strong> Google AdSense reklam gelirleri 193 Sayılı GVK Mükerrer Madde 20/B istisnası kapsamında vergilendirilmektedir.</li>
                <li><strong>Doğrudan Veri Silme &amp; Başvuru:</strong> Hesaplar Merkezi&apos;nden tek tıkla &quot;Hesabı Sil&quot; imkanı sunulur; diğer talepler için resmi iletişim adresi ideorasocial@gmail.com&apos;dur.</li>
              </ul>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
