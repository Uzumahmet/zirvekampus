import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Shield } from 'lucide-react';
import { safeJsonLd } from '@/lib/json-ld';

export const metadata: Metadata = {
  title: 'Gizlilik Politikası | ideora',
  description: 'ideora detaylı gizlilik politikası, çerez yönetimi, yurtdışı veri aktarımı (KVKK m. 9), veri güvenliği ve kullanıcı gizliliği bildirgesi.',
};

export default function GizlilikPolitikasiPage() {
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? 'https://ideora.com.tr').replace(/\/$/, '');
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'PrivacyPolicy',
    name: 'ideora Gizlilik Politikası',
    url: `${appUrl}/sozlesmeler/gizlilik-politikasi`,
    description: 'ideora detaylı gizlilik politikası, çerez yönetimi, KVKK m. 9 yurtdışı veri aktarımı, veri güvenliği ve kullanıcı gizliliği bildirgesi.',
    publisher: {
      '@type': 'Organization',
      name: 'ideora Platform Yönetimi',
      email: 'ideorasocial@gmail.com',
    },
    dateModified: '2026-08-16',
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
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
            Son Güncelleme: 16 Ağustos 2026
          </p>
        </div>

        {/* GİRİŞ */}
        <section className="space-y-3">
          <p>
            ideora (&quot;Platform&quot;), üyelerinin ve ziyaretçilerinin kişisel mahremiyetini korumayı en üst düzey ilke olarak benimsemiştir. Bu Gizlilik Politikası, platformumuzu kullandığınızda verilerinizin hangi yöntemlerle toplandığını, nasıl saklandığını, hangi amaçlarla işlendiğini, yurtiçi ve yurtdışına veri aktarım esaslarını (KVKK Madde 9), veri güvenliğine dair aldığımız önlemleri ve çerez kullanımınızı detaylı şekilde açıklamaktadır.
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
              <strong>Otomatik Olarak Toplanan Teknik Veriler:</strong> Platforma eriştiğiniz cihazın IP adresi, işletim sistemi sürümü, tarayıcı türü, yönlendirici (referrer) URL&apos;leri, sitede geçirilen süreler, tıklanan bağlantılar ve oturum sürekliliğini sağlamak adına tarayıcınızda oluşturulan çerez (cookie) verileridir. Bu veriler Google Firebase ve Supabase sunucuları tarafından güvenlik loglamaları amacıyla otomatik olarak toplanır.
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

        {/* 4. ENTEGRE ÜÇÜNCÜ TARAF SERVİSLERİ VE ADSENSE GELİR MODELİ */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-800 pb-2">4. Entegre Üçüncü Taraf Servisleri ve Google AdSense Gelir Modeli</h2>
          <p>
            ideora, teknik altyapısını dünya çapında kabul görmüş güvenli bulut sağlayıcıları üzerine kurmuştur. Bu doğrultuda verileriniz şu entegre servis sağlayıcılarında barındırılır ve işlenir:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Google LLC (Google Firebase):</strong> E-posta ve şifre ile güvenli kimlik doğrulama logları ve oturum yönetim altyapısı.
            </li>
            <li>
              <strong>Supabase Inc.:</strong> Profil bilgileriniz, yazdığınız makaleler, forum girdileriniz ve yorumlarınız Supabase&apos;in şifreli PostgreSQL bulut veri tabanında saklanır.
            </li>
            <li>
              <strong>Cloudflare Inc. (Cloudflare R2 Storage &amp; CDN):</strong> Kısa video ve proje tanıtım videolarının yüksek performansla yayınlanması için kullanılan global bulut depolama servisi. Yüklenen medya içerikleri tarayıcı içi yapay zeka (AI) güvenlik taramasına tabi tutulduktan sonra şifreli R2 bulut alanında depolanır.
            </li>
            <li>
              <strong>Google LLC (Google AdSense):</strong> Platformun sürdürülebilirliğini sağlamak ve altyapı giderlerini karşılamak amacıyla kullanılan reklam hizmeti.
            </li>
          </ul>
          <div className="bg-amber-500/5 dark:bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 space-y-2 text-xs text-amber-800 dark:text-amber-300 font-medium">
            <h4 className="font-bold text-sm text-amber-900 dark:text-amber-200">
              📌 Gelir Modeli ve GVK Mükerrer Madde 20/B İstisnası
            </h4>
            <p>
              Platformumuzda yer alan reklam alanları Google AdSense aracılığıyla sunulmakta olup, bu gösterimlerden elde edilen gelirler platformun alan adı, sunucu, veritabanı, depolama ve siber güvenlik bakım giderlerinin finanse edilmesi amacıyla kullanılmaktadır.
            </p>
            <p>
              Söz konusu reklam gelirleri, 193 sayılı Gelir Vergisi Kanunu&apos;nun <strong>Mükerrer 20/B Maddesi (&quot;Sosyal İçerik Üreticiliği ve Mobil Cihazlar İçin Uygulama Geliştiriciliği Kazanç İstisnası&quot;)</strong> kapsamında resmi banka istisna hesabı üzerinden tahsil edilmekte ve yasal stopaj kesintisine tabi tutularak vergilendirilmektedir.
            </p>
          </div>
          <p>
            Kullanıcı verileriniz hiçbir şekilde veri simsarlarına satılmaz; yasal makamlar tarafından usulüne uygun şekilde talep edilen adli loglar veya yasal bilgi istemleri dışında hiçbir kişisel veriniz üçüncü şahıslara aktarılmaz.
          </p>
        </section>

        {/* 5. KVKK MADDE 9 KAPSAMINDA YURTDIŞINA VERİ AKTARIMI */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-800 pb-2">5. KVKK Madde 9 Kapsamında Yurtdışına Veri Aktarımı</h2>
          <p>
            6698 sayılı Kişisel Verilerin Korunması Kanunu (&quot;KVKK&quot;) Madde 9 ve ilgili yasal düzenlemeler uyarınca; ideora platformunun sunduğu hizmetlerin kesintisiz, küresel standartlarda ve yüksek güvenlikli olarak çalışabilmesi için kullanılan altyapı sağlayıcılarının veri merkezleri yurtdışında bulunmaktadır:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 my-3">
            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-1">
              <h4 className="font-bold text-xs text-zinc-900 dark:text-zinc-100">Google Firebase</h4>
              <p className="text-xs text-zinc-600 dark:text-zinc-400"><strong>Sağlayıcı:</strong> Google LLC</p>
              <p className="text-xs text-zinc-600 dark:text-zinc-400"><strong>İşlev:</strong> Auth, Hosting &amp; Güvenlik</p>
              <p className="text-xs text-zinc-600 dark:text-zinc-400"><strong>Konum:</strong> Amerika Birleşik Devletleri (ABD) / Global</p>
            </div>
            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-1">
              <h4 className="font-bold text-xs text-zinc-900 dark:text-zinc-100">Supabase Inc.</h4>
              <p className="text-xs text-zinc-600 dark:text-zinc-400"><strong>Sağlayıcı:</strong> Supabase Inc.</p>
              <p className="text-xs text-zinc-600 dark:text-zinc-400"><strong>İşlev:</strong> PostgreSQL Veritabanı</p>
              <p className="text-xs text-zinc-600 dark:text-zinc-400"><strong>Konum:</strong> Frankfurt, Almanya (AWS Veri Merkezi)</p>
            </div>
            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-1">
              <h4 className="font-bold text-xs text-zinc-900 dark:text-zinc-100">Cloudflare R2</h4>
              <p className="text-xs text-zinc-600 dark:text-zinc-400"><strong>Sağlayıcı:</strong> Cloudflare Inc.</p>
              <p className="text-xs text-zinc-600 dark:text-zinc-400"><strong>İşlev:</strong> Video / Medya Depolama &amp; CDN</p>
              <p className="text-xs text-zinc-600 dark:text-zinc-400"><strong>Konum:</strong> ABD / Global Dağıtım Ağı</p>
            </div>
          </div>
          <p>
            Yurtdışına veri aktarımı; ilgili sağlayıcılarla yapılan <strong>Standart Sözleşme Hükümleri (Standard Contractual Clauses - SCCs)</strong>, gelişmiş şifreleme ve teknik güvenlik protokolleri ile kullanıcılarımızın üyelik sırasında beyan ettiği <strong>açık rıza</strong> hukuki gerekçelerine dayanılarak KVKK Madde 9&apos;a tam uyumlu olarak gerçekleştirilmektedir.
          </p>
        </section>

        {/* 6. VERİ GÜVENLİĞİ ÖNLEMLERİ */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-800 pb-2">6. Veri Güvenliği Önlemleri</h2>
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

        {/* 7. YAŞ SINIRI VE ÇOCUKLARIN GİZLİLİĞİ */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-800 pb-2">7. Yaş Sınırı ve Çocukların Gizliliği</h2>
          <p>
            ideora, üniversite öğrencilerine yönelik akademik paylaşım ve tartışma platformu olarak tasarlanmıştır ve 18 yaşından küçüklerin üyeliğine uygun değildir. Türk Medeni Kanunu uyarınca tam ehliyete sahip olmayan (18 yaşından küçük) bireylerin platforma üye olabilmesi için kişisel verilerinin işlenmesine yasal temsilcileri (veli/vasi) tarafından rıza gösterilmesi gerekir; platform bu doğrulamayı üyelik aşamasında teknik olarak yapamadığından, 18 yaşından küçüklerin kendi başlarına üye olmamasını beklemekteyiz. Sisteme 18 yaşından küçük bir bireyin kayıt olduğu ve yasal temsilci rızası bulunmadığı fark edildiği takdirde, söz konusu hesap ve tüm verileri sistemlerimizden kalıcı olarak derhal silinmektedir.
          </p>
        </section>

        {/* 8. VERİ SORUMLUSU, POLİTİKA GÜNCELLEMELERİ VE İLETİŞİM */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-800 pb-2">8. Veri Sorumlusu, Politika Güncellemeleri ve İletişim</h2>
          <p>
            Platformumuz geliştikçe ve yasal mevzuatlar güncellendikçe işbu Gizlilik Politikası dilediğimiz zaman güncellenebilir. Politikadaki tüm değişiklikler bu sayfada yayınlandığı andan itibaren yürürlüğe girer.
          </p>
          <div className="bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 space-y-1 text-xs">
            <p><strong>Veri Sorumlusu:</strong> ideora Platform Yönetimi</p>
            <p><strong>Resmi İletişim / Yasal Tebligat E-Postası:</strong> <a href="mailto:ideorasocial@gmail.com" className="text-brand-primary font-semibold underline">ideorasocial@gmail.com</a></p>
            <p><strong>Konum / Yargı Yetkisi:</strong> Kayseri / Türkiye</p>
          </div>
          <p>
            Gizlilik Politikamız, çerez kullanımları, yurtdışı veri aktarımları veya veri güvenliğinizle ilgili tüm sorularınız için <a href="mailto:ideorasocial@gmail.com" className="text-brand-primary font-semibold underline">ideorasocial@gmail.com</a> e-posta adresinden Veri Sorumlusu ile dilediğiniz zaman iletişime geçebilirsiniz.
          </p>
        </section>
      </div>
    </div>
  </>
);
}
