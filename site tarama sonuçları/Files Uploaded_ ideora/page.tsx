import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

export const metadata: Metadata = {
  title: 'KVKK Aydınlatma Metni | ideora',
  description: 'ideora Kişisel Verilerin Korunması Kanunu (KVKK) Madde 10 uyarınca detaylı ve yasal aydınlatma bildirgesi.',
};

export default function KvkkPage() {
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? 'https://ideora.com.tr').replace(/\/$/, '');
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Legislation',
    name: 'ideora KVKK Aydınlatma Metni',
    url: `${appUrl}/sozlesmeler/kvkk`,
    description: '6698 Sayılı Kişisel Verilerin Korunması Kanunu (KVKK) Madde 10 uyarınca detaylı ve yasal aydınlatma bildirgesi.',
    publisher: {
      '@type': 'Person',
      name: 'Ahmet Can Üzüm',
      jobTitle: 'Veri Sorumlusu',
      email: 'ideorasocial@gmail.com',
    },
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
            Son Güncelleme: 17 Temmuz 2026
          </p>
        </div>

        {/* GİRİŞ */}
        <section className="space-y-3">
          <p>
            İşbu Aydınlatma Metni, 6698 sayılı Kişisel Verilerin Korunması Kanunu (&quot;KVKK&quot;) Madde 10 uyarınca, tamamen bağımsız bir öğrenci projesi olan <strong>ideora</strong> üyelerinin ve ziyaretçilerinin kişisel verilerinin toplanması, işlenmesi, saklanması, aktarılması ve yasal haklarına dair bilgilendirilmesi amacıyla veri sorumlusu sıfatıyla hazırlanmıştır.
          </p>
        </section>

        {/* 1. VERİ SORUMLUSUNUN KİMLİĞİ */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-800 pb-2">1. Veri Sorumlusunun Kimliği</h2>
          <p>
            ideora, üniversite öğrencilerinin yardımlaşması ve serbest fikir üretmesi amacıyla geliştirilmiş bağımsız bir web platformudur. Herhangi bir ticari şirkete, resmi kuruma, vakıfa, derneğe veya üniversite tüzel kişiliğine bağlı değildir. Platform, tüzel bir kişiliğe değil, platformun kurucusu ve geliştiricisi olan Ahmet Can Üzüm isimli gerçek kişiye aittir. KVKK kapsamında veri sorumlusu sıfatı, platform veri tabanı altyapısına, sunucu yönetimlerine ve teknik operasyonlara münhasıran erişim yetkisi bulunan Ahmet Can Üzüm&apos;e aittir. Bu Aydınlatma Metni kapsamındaki tüm başvurular Bölüm 7&apos;de belirtilen iletişim kanalı üzerinden Ahmet Can Üzüm&apos;e ulaştırılır.
          </p>
        </section>

        {/* 2. İŞLENEN KİŞİSEL VERİLERİNİZ */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-800 pb-2">2. İşlenen Kişisel Verileriniz</h2>
          <p>
            ideora üzerindeki üyelik oluşturma, profil düzenleme, makale yayınlama, forum katılımı ve platform gezintisi süreçlerinde aşağıdaki kişisel verileriniz teknik altyapımız tarafından otomatik, yarı otomatik veya tamamen otomatik yöntemlerle işlenmektedir:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li><strong>Kimlik Verileri:</strong> Adınız, soyadınız (görünen adınız), belirlediğiniz benzersiz kullanıcı adınız ve Firebase Authentication tarafından atanan benzersiz kullanıcı kimliğiniz (UID).</li>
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
            <li><strong>Açık Rıza (KVKK Md. 5/1):</strong> Profilinizde kendi isteğinizle paylaştığınız biyografi, sosyal ağ bağlantıları ve profil resminizin işlenmesi tamamen sizin açık rızanıza tabidir.</li>
            <li><strong>Meşru Menfaat (KVKK Md. 5/2-f):</strong> Kullanıcılarımızın temel hak ve özgürlüklerine zarar vermemek kaydıyla; platform güvenliğinin sağlanması, siber saldırıların engellenmesi, logların tutulması ve sistem optimizasyonunun yapılması meşru menfaatlerimiz kapsamındadır.</li>
            <li><strong>Kanunlarda Açıkça Öngörülmesi ve Hukuki Yükümlülükler (KVKK Md. 5/2-a, 5/2-ç):</strong> 5651 Sayılı İnternet Ortamında Yapılan Yayınların Düzenlenmesi Kanunu gereğince trafik loglarının tutulması hukuki yükümlülüğümüzdür.</li>
          </ul>
        </section>

        {/* 5. KİŞİSEL VERİLERİN AKTARILDIĞI TARAFLAR */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-800 pb-2">5. Kişisel Verilerin Aktarıldığı Taraflar</h2>
          <p>
            ideora, bağımsız bir öğrenci girişimi olup, kişisel verilerinizi hiçbir şekilde veri simsarlarına veya ticari kurumlara satmaz ya da kiralamaz. Kişisel verileriniz ve kullanım bilgileriniz yalnızca platformun teknik olarak çalışmasını ve sürdürülebilirliğini sağlayan şu servis sağlayıcıları üzerinde saklanır ve işlenir:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li><strong>Google Firebase (Google LLC):</strong> Kullanıcı kimlik doğrulama işlemleri (Auth), şifre yönetim sistemleri ve gerçek zamanlı veri depolama sunucuları.</li>
            <li><strong>Google LLC (Google AdSense):</strong> Platformun sürdürülebilirliğini sağlamak amacıyla kullanılan reklam hizmeti (reklam sunumu ve kişiselleştirilmesi için çerezler vasıtasıyla kullanım bilgisi toplanması).</li>
            <li><strong>Supabase Inc.:</strong> Güvenli ve ilişkisel PostgreSQL veri tabanı altyapısı.</li>
            <li><strong>Cloudflare Inc. (Cloudflare R2 Storage):</strong> kısa videolar, proje tanıtım videoları ve medya içeriklerinin yüksek performanslı ve güvenli şekilde saklanması için kullanılan depolama altyapısı.</li>
          </ul>
          <p>
            Bunun dışında kişisel verileriniz, kanuni zorunluluklar kapsamında mahkemeler, savcılıklar veya emniyet güçleri gibi yetkili resmi kurum ve kuruluşların usulüne uygun talepleri doğrultusunda sadece yasal sınırlar dahilinde paylaşılabilir.
          </p>
        </section>

        {/* 6. VERİ GÜVENLİĞİ VE SAKLAMA SÜRELERİ */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-800 pb-2">6. Veri Güvenliği ve Saklama Süreleri</h2>
          <p>
            Verileriniz, tarayıcınız ile sunucularımız arasında SSL/TLS (HTTPS) protokolü ile uçtan uca şifrelenerek aktarılmaktadır. Firebase ve Supabase bulut veri tabanlarında saklanan verileriniz, güncel güvenlik yamaları ve veri tabanı koruma kuralları (Database Security Rules) ile yetkisiz erişimlere karşı korunur.
          </p>
          <p>
            Kişisel verileriniz, platformdaki üyelik ilişkiniz devam ettiği sürece saklanır. Üyeliğinizi sonlandırdığınızda veya verilerinizin silinmesini talep ettiğinizde, yasal olarak tutulması zorunlu olan trafik logları (5651 Sayılı Kanun kapsamındaki loglar yasal süre olan 2 yıl boyunca saklanır) dışındaki tüm kişisel verileriniz sistemlerimizden kalıcı olarak silinir.
          </p>
        </section>

        {/* 7. VERİ SAHİBİNİN HAKLARI (MADDE 11) VE BAŞVURU */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-800 pb-2">7. Veri Sahibinin Hakları ve Başvuru Yöntemleri</h2>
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
            Yukarıdaki diğer haklarınıza ilişkin taleplerinizi, kimliğinizi doğrulayacak belgelerle birlikte ideorasocial@gmail.com e-posta adresimize yazılı olarak iletebilirsiniz. Talepleriniz incelenerek en geç 30 gün içinde ücretsiz olarak sonuçlandırılacaktır.
          </p>
        </section>
      </div>
    </div>
  </>
);
}
