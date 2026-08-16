import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { safeJsonLd } from '@/lib/json-ld';

export const metadata: Metadata = {
  title: 'KVKK Aydınlatma Metni | ideora',
  description: 'ideora Kişisel Verilerin Korunması Kanunu (KVKK) Madde 10 ve Madde 9 uyarınca detaylı ve yasal aydınlatma bildirgesi.',
};

export default function KvkkPage() {
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? 'https://ideora.com.tr').replace(/\/$/, '');
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Legislation',
    name: 'ideora KVKK Aydınlatma Metni',
    url: `${appUrl}/sozlesmeler/kvkk`,
    description: '6698 Sayılı Kişisel Verilerin Korunması Kanunu (KVKK) Madde 10 ve Madde 9 uyarınca detaylı ve yasal aydınlatma bildirgesi.',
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
        <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50">
          KVKK Aydınlatma Metni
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
            İşbu Aydınlatma Metni, 6698 sayılı Kişisel Verilerin Korunması Kanunu (&quot;KVKK&quot;) Madde 10 ve Madde 9 başta olmak üzere ilgili mevzuat uyarınca, <strong>ideora</strong> platformunun üyelerinin ve ziyaretçilerinin kişisel verilerinin toplanması, işlenmesi, saklanması, yurtiçi ve yurtdışına aktarılması ile veri sahiplerinin yasal haklarına dair bilgilendirilmesi amacıyla veri sorumlusu sıfatıyla hazırlanmıştır.
          </p>
        </section>

        {/* 1. VERİ SORUMLUSUNUN KİMLİĞİ */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-800 pb-2">1. Veri Sorumlusunun Kimliği</h2>
          <p>
            ideora, üniversite öğrencilerinin akademik yardımlaşmasını ve serbest fikir üretimini desteklemek amacıyla geliştirilmiş bağımsız bir web platformudur. Platformun veri işleme faaliyetleri, teknik altyapı yönetimi ve operasyonları <strong>ideora Platform Yönetimi</strong> (&quot;Veri Sorumlusu&quot;) tarafından yürütülmektedir.
          </p>
          <div className="bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 space-y-1 text-xs">
            <p><strong>Veri Sorumlusu:</strong> ideora Platform Yönetimi</p>
            <p><strong>Resmi İletişim / Yasal Tebligat E-Postası:</strong> <a href="mailto:ideorasocial@gmail.com" className="text-brand-primary font-semibold underline">ideorasocial@gmail.com</a></p>
            <p><strong>Konum / Yargı Yetkisi:</strong> Kayseri / Türkiye</p>
          </div>
        </section>

        {/* 2. İŞLENEN KİŞİSEL VERİLERİNİZ */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-800 pb-2">2. İşlenen Kişisel Verileriniz</h2>
          <p>
            ideora üzerindeki üyelik oluşturma, profil düzenleme, makale yayınlama, forum katılımı ve platform gezintisi süreçlerinde aşağıdaki kişisel verileriniz teknik altyapımız tarafından otomatik, yarı otomatik veya tamamen otomatik yöntemlerle işlenmektedir:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li><strong>Kimlik Verileri:</strong> Adınız, soyadınız (görünen adınız), belirlediğiniz benzersiz kullanıcı adınız ve Google Firebase Authentication tarafından atanan benzersiz kullanıcı kimliğiniz (UID).</li>
            <li><strong>İletişim Verileri:</strong> E-posta adresiniz.</li>
            <li><strong>Eğitim ve Mesleki Veriler:</strong> Onboarding aşamasında zorunlu olarak girdiğiniz kayıtlı olduğunuz fakülte ve bölüm bilgileriniz.</li>
            <li><strong>Kullanıcı Profili ve Sosyal Veriler:</strong> Profil resmi URL&apos;niz, profilinizde kendi rızanızla yazdığınız biyografi metni, sosyal medya bağlantılarınız (Twitter, GitHub, Instagram vb.).</li>
            <li><strong>Video ve Görsel Verileri:</strong> Yüklediğiniz kısa videolar, proje tanıtım videoları, videolarda yer alan ses, yüz ve görsel kişisel verileriniz ile tarayıcı içi yapay zeka (AI) güvenlik taramasına tabi tutulan medya dosyalarınız.</li>
            <li><strong>Kullanıcı Tarafından Oluşturulan İçerikler:</strong> Platformda yayınladığınız makaleler, hazırladığınız ders notu özetleri, açtığınız forum başlıkları, yazdığınız forum yorumları, beğendiğiniz (like) içerikler, kaydettiğiniz yayınlar ve takip ettiğiniz/sizi takip eden yazar ilişkileri.</li>
            <li><strong>Teknik ve İşlem Güvenliği Verileri:</strong> Platforma giriş yaptığınız IP adresiniz, oturum loglarınız, cihaz ve tarayıcı bilgileriniz, işletim sisteminiz, Firebase Authentication ve Supabase Database işlem logları, oturum durumunun sürdürülebilmesi için tarayıcıda tutulan teknik çerez (cookie) verileri.</li>
          </ul>
        </section>

        {/* 3. KİŞİSEL VERİLERİN İŞLENME AMAÇLARI */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-800 pb-2">3. Kişisel Verilerin İşlenme Amaçları</h2>
          <p>
            Toplanan kişisel verileriniz, KVKK&apos;nın 5. ve 6. maddelerinde belirtilen kişisel veri işleme şartları dahilinde aşağıdaki yasal ve teknik amaçlarla işlenmektedir:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>Platform üyelik kaydının yapılması, hesap doğrulama kodlarının gönderilmesi ve üyeliğin aktif edilmesi,</li>
            <li>Hesaplar Merkezi modülü aracılığıyla tek bir e-posta adresiyle bağlı en fazla 3 ayrı alt profil/hesap arasındaki geçişlerin güvenli şekilde sağlanması ve yetkilendirilmesi,</li>
            <li>Akademik yardımlaşmayı doğru hedeflere yönlendirmek adına fakülte/bölüm filtrelemelerinin yapılması ve akademik içeriklerin eşleştirilmesi,</li>
            <li>Yayınlanan makalelerin ve forum yorumlarının yazar profiliyle ilişkilendirilerek kamuya açık şekilde sergilenmesi,</li>
            <li>Platform içi bildirim sisteminin çalıştırılması (beğeni, takipçi ve yorum bildirimleri),</li>
            <li>Platform kurallarına ve yasal mevzuata aykırı içeriklerin denetlenmesi, moderasyon faaliyetlerinin yürütülmesi,</li>
            <li>Sunucu performansının izlenmesi, teknik hataların tespiti, siber güvenlik altyapısının sürdürülmesi ve veri güvenliğinin korunması,</li>
            <li>Yetkili adli veya idari makamlarca yürütülen soruşturma, kovuşturma veya bilgi taleplerine yasal sınırlar çerçevesinde cevap verilmesi.</li>
          </ul>
        </section>

        {/* 4. KİŞİSEL VERİ İŞLEMENİN HUKUKİ SEBEPLERİ */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-800 pb-2">4. Kişisel Veri İşlemenin Hukuki Sebepleri</h2>
          <p>
            Kişisel verileriniz, ideora tarafından aşağıdaki hukuki gerekçelere dayanılarak işlenmektedir:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li><strong>Sözleşmenin Kurulması ve İfası (KVKK Md. 5/2-c):</strong> Platforma üye olmanızla birlikte kurulan Kullanıcı Sözleşmesi kapsamında size sunulan hizmetlerin (makale yazma, forum katılımı, profil yönetimi vb.) ifa edilebilmesi için verilerinizin işlenmesi zorunludur.</li>
            <li><strong>Açık Rıza (KVKK Md. 5/1 ve Md. 9/1):</strong> Profilinizde kendi isteğinizle paylaştığınız biyografi, sosyal ağ bağlantıları ve profil resminizin işlenmesi ile yurtdışı bulut altyapılarına veri aktarımı açık rızanıza tabidir.</li>
            <li><strong>Meşru Menfaat (KVKK Md. 5/2-f):</strong> Kullanıcılarımızın temel hak ve özgürlüklerine zarar vermemek kaydıyla; platform güvenliğinin sağlanması, siber saldırıların engellenmesi, logların tutulması ve sistem optimizasyonunun yapılması meşru menfaatlerimiz kapsamındadır.</li>
            <li><strong>Kanunlarda Açıkça Öngörülmesi ve Hukuki Yükümlülükler (KVKK Md. 5/2-a, 5/2-ç):</strong> 5651 Sayılı İnternet Ortamında Yapılan Yayınların Düzenlenmesi Kanunu gereğince trafik loglarının tutulması hukuki yükümlülüğümüzdür.</li>
          </ul>
        </section>

        {/* 5. KİŞİSEL VERİLERİN AKTARILDIĞI TARAFLAR VE GELİR MODELİ */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-800 pb-2">5. Kişisel Verilerin Aktarıldığı Taraflar ve Gelir Modeli</h2>
          <p>
            ideora, bağımsız bir öğrenci girişimi olup, kişisel verilerinizi hiçbir şekilde veri simsarlarına veya üçüncü şahıslara ticari amaçla satmaz ya da kiralamaz. Kişisel verileriniz yalnızca platformun teknik olarak çalışmasını, barındırılmasını ve sürdürülebilirliğini sağlayan entegre servis sağlayıcılarına aktarılmaktadır:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li><strong>Google Firebase (Google LLC):</strong> Kimlik doğrulama işlemleri (Auth), şifre yönetim sistemleri ve gerçek zamanlı veri depolama sunucuları.</li>
            <li><strong>Supabase Inc.:</strong> Güvenli ve ilişkisel PostgreSQL veri tabanı altyapısı.</li>
            <li><strong>Cloudflare Inc. (Cloudflare R2 Storage &amp; CDN):</strong> Kısa videolar, proje tanıtım videoları ve medya içeriklerinin yüksek performanslı ve güvenli şekilde saklanması için kullanılan global depolama ve dağıtım ağı.</li>
            <li><strong>Google LLC (Google AdSense):</strong> Platformun barındırma, sunucu, alan adı ve bakım maliyetlerini karşılamak amacıyla kullanılan reklam gösterim servisi.</li>
          </ul>
          <div className="bg-amber-500/5 dark:bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 space-y-2 text-xs text-amber-800 dark:text-amber-300 font-medium">
            <h4 className="font-bold text-sm text-amber-900 dark:text-amber-200">
              📌 Gelir Modeli ve GVK Mükerrer Madde 20/B İstisnası Bildirimi
            </h4>
            <p>
              ideora platformunun sunucu, veritabanı, depolama ve bakım giderlerinin karşılanması ve platformun kesintisiz sürdürülebilirliğinin temini amacıyla Google AdSense vasıtasıyla reklam gösterimleri yapılmakta ve gelir elde edilmektedir.
            </p>
            <p>
              Elde edilen söz konusu gelirler, 193 sayılı Gelir Vergisi Kanunu&apos;nun <strong>Mükerrer 20/B Maddesi (&quot;Sosyal İçerik Üreticiliği ve Mobil Cihazlar İçin Uygulama Geliştiriciliği Kazanç İstisnası&quot;)</strong> kapsamında yasal banka istisna hesabı üzerinden tahsil edilmekte, banka tarafından yasal mevzuat gereği stopaj/tevkifat kesintisi yapılmakta ve tüm mali yükümlülükler Türkiye Cumhuriyeti vergi mevzuatına tam uyumlu biçimde yerine getirilmektedir.
            </p>
          </div>
          <p>
            Bunun dışında kişisel verileriniz, kanuni zorunluluklar kapsamında mahkemeler, savcılıklar veya emniyet güçleri gibi yetkili resmi kurum ve kuruluşların usulüne uygun talepleri doğrultusunda sadece yasal sınırlar dahilinde paylaşılabilir.
          </p>
        </section>

        {/* 6. KVKK MADDE 9 KAPSAMINDA YURTDIŞINA VERİ AKTARIMI */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-800 pb-2">6. KVKK Madde 9 Kapsamında Yurtdışına Veri Aktarımı</h2>
          <p>
            6698 sayılı KVKK&apos;nın 9. maddesi uyarınca, kişisel veriler kural olarak ilgili kişinin açık rızası olmaksızın veya kanunda öngörülen güvenceler sağlanmaksızın yurtdışına aktarılamaz. ideora, modern web mimarisi ve yüksek güvenlik standartları gereği teknik altyapısını global bulut bilişim sağlayıcıları üzerinde çalıştırmaktadır:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 my-3">
            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-1">
              <h4 className="font-bold text-xs text-zinc-900 dark:text-zinc-100">Google Firebase (Google LLC)</h4>
              <p className="text-xs text-zinc-600 dark:text-zinc-400"><strong>Hizmet:</strong> Kimlik Doğrulama (Auth) &amp; Hosting</p>
              <p className="text-xs text-zinc-600 dark:text-zinc-400"><strong>Sunucu Konumu:</strong> ABD / Global</p>
            </div>
            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-1">
              <h4 className="font-bold text-xs text-zinc-900 dark:text-zinc-100">Supabase Inc.</h4>
              <p className="text-xs text-zinc-600 dark:text-zinc-400"><strong>Hizmet:</strong> PostgreSQL Veritabanı</p>
              <p className="text-xs text-zinc-600 dark:text-zinc-400"><strong>Sunucu Konumu:</strong> Frankfurt, Almanya (AWS Veri Merkezi)</p>
            </div>
            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-1">
              <h4 className="font-bold text-xs text-zinc-900 dark:text-zinc-100">Cloudflare Inc.</h4>
              <p className="text-xs text-zinc-600 dark:text-zinc-400"><strong>Hizmet:</strong> R2 Storage &amp; Global CDN</p>
              <p className="text-xs text-zinc-600 dark:text-zinc-400"><strong>Sunucu Konumu:</strong> ABD / Global Dağıtım Ağı</p>
            </div>
          </div>
          <p>
            Söz konusu bulut sağlayıcılarının sunucu ve veri merkezi altyapılarının yurtdışında bulunması nedeniyle, platforma kayıt olduğunuzda veya platformu kullandığınızda kişisel verileriniz yukarıda anılan altyapılara aktarılmaktadır. Bu aktarımlar;
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>İlgili servis sağlayıcıları ile akdedilen ve uluslararası veri koruma standartlarını içeren <strong>Standart Sözleşme Hükümleri (Standard Contractual Clauses - SCCs)</strong> ile veri işleyen taahhütnameleri,</li>
            <li>Endüstri standardı uçtan uca şifreleme (SSL/TLS, at-rest &amp; in-transit AES-256 şifreleme) ve RLS (Row Level Security) erişim kısıtlamaları,</li>
            <li>Platforma üye olurken Kullanıcı Sözleşmesi ve Gizlilik Politikası kapsamında verdiğiniz <strong>açık rıza</strong> hukuki sebebi doğrultusunda,</li>
          </ul>
          <p>
            KVKK Madde 9&apos;a ve Kişisel Verileri Koruma Kurulu&apos;nun belirlediği ilke ve kararlara tam uyum içerisinde güvenli şekilde gerçekleştirilmektedir.
          </p>
        </section>

        {/* 7. VERİ GÜVENLİĞİ VE SAKLAMA SÜRELERİ */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-800 pb-2">7. Veri Güvenliği ve Saklama Süreleri</h2>
          <p>
            Verileriniz, tarayıcınız ile sunucularımız arasında SSL/TLS (HTTPS) protokolü ile uçtan uca şifrelenerek aktarılmaktadır. Firebase ve Supabase bulut veri tabanlarında saklanan verileriniz, güncel güvenlik yamaları ve veri tabanı koruma kuralları (Database Security Rules &amp; RLS) ile yetkisiz erişimlere karşı korunur.
          </p>
          <p>
            Kişisel verileriniz, platformdaki üyelik ilişkiniz devam ettiği sürece saklanır. Üyeliğinizi sonlandırdığınızda veya verilerinizin silinmesini talep ettiğinizde, yasal olarak tutulması zorunlu olan trafik logları (5651 Sayılı Kanun kapsamındaki loglar yasal süre olan 2 yıl boyunca saklanır) dışındaki tüm kişisel verileriniz sistemlerimizden kalıcı olarak silinir.
          </p>
        </section>

        {/* 8. VERİ SAHİBİNİN HAKLARI (MADDE 11) VE BAŞVURU */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-800 pb-2">8. Veri Sahibinin Hakları ve Başvuru Yöntemleri</h2>
          <p>
            KVKK&apos;nın 11. maddesi uyarınca ideora&apos;ya başvurarak kişisel verilerinizin;
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>İşlenip işlenmediğini öğrenme, işlenmişse buna ilişkin bilgi talep etme,</li>
            <li>İşlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme,</li>
            <li>Yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilme,</li>
            <li>Eksik veya yanlış işlenmiş olması hâlinde bunların düzeltilmesini isteme,</li>
            <li>KVKK Madde 7 çerçevesinde şartların oluşması halinde silinmesini veya yok edilmesini isteme,</li>
            <li>Düzeltme, silme veya yok etme işlemlerinin verilerin aktarıldığı üçüncü kişilere bildirilmesini isteme,</li>
            <li>İşlenen verilerin münhasıran otomatik sistemler vasıtasıyla analiz edilmesi suretiyle aleyhinize bir sonucun ortaya çıkmasına itiraz etme haklarına sahipsiniz.</li>
          </ul>
          <p className="bg-emerald-500/5 dark:bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4 text-emerald-800 dark:text-emerald-300 font-medium">
            <strong>Doğrudan Veri Silme Hakkı:</strong> Haklarınızı kullanabilmeniz için platform bünyesinde pratik bir çözüm sunduk. Hesaplar Merkezi panelinde yer alan <strong>&quot;Hesabı Sil&quot;</strong> butonunu kullanarak, hiçbir ek başvuruya gerek kalmaksızın tüm profil verilerinizi, yazılarınızı, forum girdilerinizi ve Firebase üyelik bilgilerinizi sistemlerimizden kalıcı ve geri alınamaz şekilde anında kendiniz silebilirsiniz.
          </p>
          <p>
            Yukarıdaki diğer haklarınıza ilişkin taleplerinizi, kimliğinizi doğrulayacak belgelerle birlikte <a href="mailto:ideorasocial@gmail.com" className="text-brand-primary font-semibold underline">ideorasocial@gmail.com</a> resmi e-posta adresimize yazılı olarak iletebilirsiniz. Talepleriniz Veri Sorumlusu ve Yasal Temsilci tarafından incelenerek en geç 30 gün içinde ücretsiz olarak sonuçlandırılacaktır.
          </p>
        </section>
      </div>
    </div>
  </>
);
}
