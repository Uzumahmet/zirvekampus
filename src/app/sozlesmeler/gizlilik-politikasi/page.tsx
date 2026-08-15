import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Shield } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Gizlilik Politikası | ideora',
  description: 'ideora detaylı gizlilik politikası, çerez yönetimi, veri güvenliği ve kullanıcı gizliliği bildirgesi.',
};

export default function GizlilikPolitikasiPage() {
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? 'https://ideora.com.tr').replace(/\/$/, '');
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'PrivacyPolicy',
    name: 'ideora Gizlilik Politikası',
    url: `${appUrl}/sozlesmeler/gizlilik-politikasi`,
    description: 'ideora detaylı gizlilik politikası, çerez yönetimi, veri güvenliği ve kullanıcı gizliliği bildirgesi.',
    dateModified: '2026-07-17',
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="max-w-3xl mx-auto px-4 py-16">
      <Link
        href="/giris-yap"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50 mb-8 transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Giriş / Kayıt Ekranına Dön
      </Link>

      <div className="flex items-center gap-3 mb-8">
        <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-600 dark:text-blue-400">
          <Shield className="w-6 h-6" />
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50">
          Gizlilik Politikası
        </h1>
      </div>

      <div className="space-y-8 text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
        <div className="border-b border-zinc-200 dark:border-zinc-800 pb-4">
          <p className="font-semibold text-zinc-800 dark:text-zinc-200">
            Son Güncelleme: 17 Temmuz 2026
          </p>
        </div>

        {/* GİRİŞ */}
        <section className="space-y-3">
          <p>
            ideora (&quot;Platform&quot;), üyelerinin ve ziyaretçilerinin kişisel mahremiyetini korumayı en üst düzey ilke olarak benimsemiştir. Bu Gizlilik Politikası, platformumuzu kullandığınızda verilerinizin hangi yöntemlerle toplandığını, nasıl saklandığını, hangi amaçlarla işlendiğini, veri güvenliğine dair aldığımız önlemleri ve çerez kullanımınızı detaylı şekilde açıklamaktadır.
          </p>
        </section>

        {/* 1. TOPLANAN VERİLER VE YÖNTEMLERİ */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-800 pb-2">1. Toplanan Veriler ve Toplanma Yöntemleri</h2>
          <p>
            ideora, kullanıcı deneyimini iyileştirmek, platformun güvenliğini sağlamak ve akademik yardımlaşma ağını sürdürmek adına iki ana kategoride veri toplamaktadır:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Doğrudan Sizin Sağladığınız Veriler:</strong> Kayıt olma, onboarding, profil düzenleme, makale yayınlama veya forum girdisi oluşturma esnasında kendi isteğinizle formlara girdiğiniz ad-soyad, e-posta adresi, şifre, fakülte, bölüm, biyografi metni, profil resmi ve sosyal ağ bağlantılarınızdır.
            </li>
            <li>
              <strong>Otomatik Olarak Toplanan Teknik Veriler:</strong> Platforma eriştiğiniz cihazın IP adresi, işletim sistemi sürümü, tarayıcı türü, yönlendirici (referrer) URL&apos;leri, sitede geçirilen süreler, tıklanan bağlantılar ve oturum sürekliliğini sağlamak adına tarayıcınızda oluşturulan çerez (cookie) verileridir. Bu veriler Firebase ve Supabase sunucuları tarafından güvenlik loglamaları amacıyla otomatik olarak toplanır.
            </li>
          </ul>
        </section>

        {/* 2. FAKÜLTE BİLGİSİNİN HASSAS GİZLİLİK FİLTRELEMESİ */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-800 pb-2">2. Fakülte Bilgisinin Hassas Gizlilik Filtrelemesi</h2>
          <p>
            Akademik düzeydeki yardımlaşmayı doğru kişilere ulaştırmak ve fakülte bazlı forum tartışmalarını kolaylaştırmak amacıyla üyelik sonrasındaki onboarding adımlarında <strong>fakülte ve bölüm bilgisi girmek zorunludur.</strong>
          </p>
          <div className="bg-blue-500/5 dark:bg-blue-500/10 border border-blue-500/20 rounded-xl p-6 space-y-3">
            <h4 className="font-bold text-blue-600 dark:text-blue-400 text-sm">
              🔒 Fakülte Bilgimi Profilimde Gizle Özelliği
            </h4>
            <p>
              Gizliliğinize verdiğimiz değerin bir göstergesi olarak, platformda gelişmiş bir gizlilik filtresi sunuyoruz. Profil Ayarları sayfasından <strong>&quot;Fakülte bilgimi profilimde gizle&quot;</strong> seçeneğini aktif ettiğiniz takdirde:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-xs">
              <li>Fakülte ve bölüm bilginiz kamuya açık profil sayfanızda tamamen gizlenir.</li>
              <li>Yazmış olduğunuz makalelerde veya forum girdilerinizde yazar künyenizin altında fakülte ibareniz görünmez.</li>
              <li>Keşfet aramalarında fakülteye göre filtreleme yapıldığında profiliniz diğer kullanıcılara listelenmez.</li>
              <li>Bu bilgi sadece sistem altyapısında, sizin fakültenize ait duyurulardan veya kapalı gruplardan arka planda yararlanabilmeniz amacıyla saklanır.</li>
            </ul>
          </div>
        </section>

        {/* 3. ÇEREZLER (COOKIES) VE ÇEREZ YÖNETİMİ */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-800 pb-2">3. Çerezler (Cookies) ve Çerez Yönetimi</h2>
          <p>
            ideora, web sitemizin teknik olarak çalışması ve kullanıcı tercihlerinin hatırlanması amacıyla çerezlerden faydalanır. Çerezler, tarayıcınız aracılığıyla cihazınıza kaydedilen küçük metin dosyalarıdır. Platformda kullanılan çerez türleri şunlardır:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Zorunlu ve Güvenlik Çerezleri:</strong> Firebase Authentication sistemi tarafından yönetilen ve sisteme giriş yaptığınızda oturumunuzun açık kalmasını, bağlı profilleriniz (alt hesaplarınız) arasında güvenli geçiş yapabilmenizi sağlayan zorunlu teknik çerezlerdir. Bu çerezler olmadan platforma üye girişi yapılamaz.
            </li>
            <li>
              <strong>Tercih Çerezleri:</strong> Platformda seçmiş olduğunuz tema (karanlık/aydınlık mod) ve dil gibi kişiselleştirilmiş ayarlarınızı cihazınızda saklayan çerezlerdir.
            </li>
            <li>
              <strong>Performans ve Analiz Çerezleri:</strong> Platformun sunucu yükünü optimize etmek, hata veren sayfaları tespit etmek ve kullanıcıların siteyi nasıl kullandığını anlamak amacıyla anonimleştirilmiş (isim barındırmayan) kullanım istatistikleri toplayan çerezlerdir.
            </li>
            <li>
              <strong>Reklam ve Hedefleme Çerezleri:</strong> Google AdSense ve ortakları tarafından platform genelinde kişiselleştirilmiş veya genel reklamların sunulması, reklam performansının ölçülmesi ve mükerrer gösterimlerin engellenmesi amacıyla kullanılan çerezlerdir.
            </li>
          </ul>
          <p>
            <strong>Çerezlerin Devre Dışı Bırakılması:</strong> Tarayıcınızın ayarlar menüsünü kullanarak çerezleri engelleme, kısıtlama veya tamamen silme hakkına sahipsiniz. Chrome, Firefox, Safari veya Edge gibi yaygın tarayıcıların ayarlarından çerez yönetimini gerçekleştirebilirsiniz. Çerezleri tamamen engellemeniz halinde, ideora üzerindeki üye girişi gerektiren dinamik özelliklerin çalışmayacağını belirtmek isteriz.
          </p>
        </section>

        {/* 4. ENTEGRE ÜÇÜNCÜ TARAF SERVİSLERİ VE VERİ AKTARIMI */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-800 pb-2">4. Entegre Üçüncü Taraf Servisleri ve Veri Aktarımı</h2>
          <p>
            ideora, teknik altyapısını dünya çapında kabul görmüş güvenli bulut sağlayıcıları üzerine kurmuştur. Bu doğrultuda verileriniz şu entegre servis sağlayıcılarında barındırılır:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Google LLC (Google Firebase &amp; Google AdSense):</strong> E-posta ve şifre ile güvenli kimlik doğrulama logları ve oturum yönetiminin yanı sıra platformun sürdürülebilirliğini sağlamak amacıyla kullanılan Google AdSense reklam hizmeti. Google Gizlilik Politikası çerçevesinde korunmaktadır.
            </li>
            <li>
              <strong>Supabase Inc.:</strong> Profil bilgileriniz, yazdığınız makaleler, forum girdileriniz ve yorumlarınız Supabase&apos;in şifreli PostgreSQL bulut veri tabanında saklanır. Supabase Gizlilik Politikası kurallarına tabidir.
            </li>
            <li>
              <strong>Cloudflare Inc. (Cloudflare R2 Storage &amp; CDN):</strong> kısa video ve proje tanıtım videolarının yüksek performansla yayınlanması için kullanılan global bulut depolama servisi. Yüklenen medya içerikleri tarayıcı içi yapay zeka (AI) güvenlik taramasına tabi tutulduktan sonra şifreli R2 bulut alanında depolanır.
            </li>
          </ul>
          <p>
            ideora, platformun sürdürülebilirliğini sağlamak amacıyla Google AdSense reklam hizmetini kullanabilir. Google, reklam kişiselleştirmesi için çerezler aracılığıyla kullanım bilgisi toplayabilir. Kullanıcı verileriniz veri simsarlarına veya üçüncü şahıslara satılmaz; yasal makamlar tarafından usulüne uygun şekilde talep edilen adli loglar veya yasal bilgi istemleri dışında hiçbir kişisel veriniz dışarıya aktarılmaz.
          </p>
        </section>

        {/* 5. VERİ GÜVENLİĞİ ÖNLEMLERİ */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-800 pb-2">5. Veri Güvenliği Önlemleri</h2>
          <p>
            ideora üzerinde işlenen tüm verilerin güvenliği için alınan idari ve teknik tedbirler şunlardır:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>Sitedeki tüm veri trafiği SSL/TLS (HTTPS) protokolü ile şifrelenerek korunur.</li>
            <li>Firebase Authentication şifreleri tek yönlü kriptografik algoritmalar ile şifrelenerek saklanır, şifreniz platform yöneticileri dahil kimse tarafından okunamaz.</li>
            <li>Supabase ve Firebase veri tabanlarında sıkı veri tabanı kuralları (Row Level Security - RLS) uygulanarak, bir kullanıcının diğer bir kullanıcının özel verilerine erişmesi teknik olarak engellenmiştir.</li>
            <li>Sunucu ve veri tabanı erişimleri yalnızca yetkili sistem yöneticileri ile sınırlandırılmıştır.</li>
          </ul>
        </section>

        {/* 6. YAŞ SINIRI VE ÇOCUKLARIN GİZLİLİĞİ */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-800 pb-2">6. Yaş Sınırı ve Çocukların Gizliliği</h2>
          <p>
            ideora, üniversite öğrencilerine yönelik akademik paylaşım ve tartışma platformu olarak tasarlanmıştır ve 18 yaşından küçüklerin üyeliğine uygun değildir. Türk Medeni Kanunu uyarınca tam ehliyete sahip olmayan (18 yaşından küçük) bireylerin platforma üye olabilmesi için kişisel verilerinin işlenmesine yasal temsilcileri (veli/vasi) tarafından rıza gösterilmesi gerekir; platform bu doğrulamayı üyelik aşamasında teknik olarak yapamadığından, 18 yaşından küçüklerin kendi başlarına üye olmamasını beklemekteyiz. Sisteme 18 yaşından küçük bir bireyin kayıt olduğu ve yasal temsilci rızası bulunmadığı fark edildiği takdirde, söz konusu hesap ve tüm verileri sistemlerimizden kalıcı olarak derhal silinmektedir.
          </p>
        </section>

        {/* 7. POLİTİKA GÜNCELLEMELERİ VE İLETİŞİM */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-800 pb-2">7. Politika Güncellemeleri ve İletişim</h2>
          <p>
            Platformumuz geliştikçe ve yasal mevzuatlar güncellendikçe işbu Gizlilik Politikası dilediğimiz zaman güncellenebilir. Politikadaki tüm değişiklikler bu sayfada yayınlandığı andan itibaren yürürlüğe girer.
          </p>
          <p>
            Gizlilik Politikamız, çerez kullanımları veya veri güvenliğinizle ilgili tüm sorularınız için ideorasocial@gmail.com e-posta adresinden bizimle dilediğiniz zaman iletişime geçebilirsiniz.
          </p>
        </section>
      </div>
    </div>
  </>
);
}
