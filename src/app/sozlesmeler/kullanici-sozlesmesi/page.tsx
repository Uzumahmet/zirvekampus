import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { safeJsonLd } from '@/lib/json-ld';

export const metadata: Metadata = {
  title: 'Kullanıcı Sözleşmesi | ideora',
  description: 'ideora detaylı kullanıcı sözleşmesi, üyelik şartları ve kapsamlı sorumluluk reddi beyanı.',
};

export default function KullaniciSozlesmesiPage() {
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? 'https://ideora.com.tr').replace(/\/$/, '');
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'TermsOfService',
    name: 'ideora Kullanıcı Sözleşmesi ve Sorumluluk Reddi',
    url: `${appUrl}/sozlesmeler/kullanici-sozlesmesi`,
    description: 'ideora detaylı kullanıcı sözleşmesi, üyelik şartları, topluluk kuralları ve kapsamlı sorumluluk reddi beyanı.',
    dateModified: '2026-08-13',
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
        <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50">
          Kullanıcı Sözleşmesi & Sorumluluk Reddi
        </h1>
      </div>

      <div className="space-y-8 text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
        <div className="border-b border-zinc-200 dark:border-zinc-800 pb-4">
          <p className="font-semibold text-zinc-800 dark:text-zinc-200">
            Son Güncelleme: 13 Ağustos 2026
          </p>
        </div>

        {/* ─── KAPSAMLI HUKUKİ SORUMLULUK REDDİ ─── */}
        <div className="bg-red-500/5 dark:bg-red-500/10 border border-red-500/20 rounded-2xl p-6 space-y-4">
          <h3 className="font-bold text-red-600 dark:text-red-400 text-base flex items-center gap-2">
            ⚠️ HUKUKİ BİLDİRİM VE SORUMLULUK SINIRLANDIRMASI
          </h3>
          <p className="text-red-700 dark:text-red-300 font-medium">
            ideora, kullanıcıların kendi rızalarıyla akademik içerik, yorum, ders notu, görsel ve bağlantı paylaştığı açık bir platformdur. Platform yönetimi, kurucuları, yazılım geliştiricileri, moderatörleri veya platformun yapımında emeği geçen hiçbir öğrenci;
          </p>
          <ul className="list-disc pl-5 space-y-2 text-red-700/90 dark:text-red-300/90 text-xs">
            <li>Kullanıcılar tarafından yüklenen veya paylaşılan hiçbir belgenin, yazının, akademik bilginin veya yorumun doğruluğundan, yasallığından veya güvenilirliğinden,</li>
            <li>Paylaşılan dış bağlantıların (linklerin) yönlendirdiği sitelerin güvenliğinden, virüs, malware veya phishing (oltalama) gibi zararlı yazılımlar içerip içermediğinden,</li>
            <li>Kullanıcıların akademik ahlak kurallarını ihlal etmesinden (intihal, kopya çekme, sınav soruları paylaşma vb.) ötürü,</li>
            <li>Üçüncü şahıslara ait telifli ders kitaplarının, testlerin veya fikri mülkiyet ürünlerinin izinsiz paylaşımından kaynaklanan hak ihlallerinden,</li>
            <li>Platform altyapısında veya bulut servis sağlayıcılarında (Firebase, Supabase, Cloudflare vb.) makul teknik ve idari tedbirlerin alınmış olmasına rağmen meydana gelebilecek öngörülemeyen teknik aksaklıklar, siber saldırılar, veri tabanı sızıntıları veya veri kayıplarından doğabilecek doğrudan, dolaylı, maddi veya manevi zararlardan yasal mevzuatın izin verdiği azami ölçüde sorumlu tutulamaz.</li>
          </ul>
          <p className="text-red-600/90 dark:text-red-400/90 text-xs">
            Platformu kullanmaya, üye olmaya veya içerikleri incelemeye başladığınız andan itibaren platformun tüm sorumluluk reddi şartlarını kayıtsız şartsız kabul etmiş ve platform yönetimini her türlü hukuki, cezai ve idari iddiadan ari kılmış sayılırsınız.
          </p>
        </div>

        {/* 1. TARAFLAR VE HUKUKİ KABUL */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-800 pb-2">1. Taraflar ve Hukuki Kabul</h2>
          <p>
            İşbu Kullanıcı Sözleşmesi (&quot;Sözleşme&quot;), ideora (&quot;Platform&quot;) ile Platform&apos;a üye olan, web sitesini ziyaret eden veya platform üzerindeki hizmetlerden doğrudan ya da dolaylı olarak yararlanan tüm gerçek kişiler (&quot;Kullanıcı&quot; veya &quot;Üye&quot;) arasında akdedilmiştir.
          </p>
          <p>
            Kullanıcı, platforma kayıt olurken &quot;Kullanıcı Sözleşmesini okudum, kabul ediyorum&quot; kutucuğunu işaretleyerek veya platformu herhangi bir üyelik oluşturmaksızın ziyaret ederek bu Sözleşme&apos;de yer alan tüm maddeleri eksiksiz olarak okuduğunu, anladığını ve bu maddelerle hukuki olarak bağlı olduğunu peşinen beyan ve taahhüt eder.
          </p>
        </section>

        {/* 2. PROJENİN BAĞIMSIZ HUKUKİ STATÜSÜ */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-800 pb-2">2. Projenin Bağımsız Hukuki Statüsü</h2>
          <p>
            ideora, tamamen Kampüs öğrencilerinin kendi aralarındaki yardımlaşmasını kolaylaştırmak, akademik birikimlerini paylaşmak ve serbest forum ortamında fikir alışverişinde bulunmasını sağlamak amacıyla geliştirilmiş <strong>bağımsız bir öğrenci projesidir.</strong>
          </p>
          <p className="bg-amber-500/5 dark:bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 text-amber-800 dark:text-amber-300 font-medium">
            Platformun; Kampüs Rektörlüğü, Üniversite Senatosu, fakülteler, yüksekokullar, idari birimler, öğrenci konseyleri veya üniversiteye bağlı resmi herhangi bir kurum/kuruluş ile hiçbir resmi temsilciliği, organik bağı, idari ilişkisi veya sözleşmesel iş birliği bulunmamaktadır. Bu nedenle, üniversitenin idari ve akademik süreçleri ile platformun işleyişi birbirinden tamamen bağımsızdır.
          </p>
        </section>

        {/* 3. ÜYELİK ŞARTLARI VE ÇOKLU PROFİL YÖNETİMİ */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-800 pb-2">3. Üyelik Şartları ve Çoklu Profil Yönetimi</h2>
          <p>
            Platforma üye olmak için aktif ve erişilebilir bir e-posta adresi ile şifre oluşturulması gereklidir. Üyelik kullanımına ilişkin hak ve yükümlülükler şunlardır:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Çoklu Hesap / Profil Hakkı:</strong> Platform bünyesinde yer alan Hesaplar Merkezi üzerinden, tek bir ana üyelik/e-posta adresi ile en fazla 3 (üç) adet alt profil/hesap oluşturulabilir. Kullanıcı bu profiller arasında hızlı geçiş yapma hakkına sahiptir.
            </li>
            <li>
              <strong>Hesap Güvenliği ve Şifre Sorumluluğu:</strong> Kullanıcı, platforma giriş yaparken kullandığı şifrenin gizliliğinden ve güvenliğinden bizzat sorumludur. Hesabın veya bağlı profillerin üçüncü şahıslar tarafından kullanılması, şifrenin kaptırılması veya tarayıcı önbelleğindeki açık oturumların başkaları tarafından istismar edilmesi halinde doğabilecek tüm zararlardan Kullanıcı bizzat sorumludur. ideora bu durumlarda hiçbir sorumluluk kabul etmez.
            </li>
            <li>
              <strong>Profil Bilgilerinin Doğruluğu:</strong> Onboarding aşamasında zorunlu tutulan fakülte ve bölüm bilgilerinin gerçeğe uygun olması beklenir. Yanıltıcı bilgi girilerek diğer kullanıcıların akademik olarak yanlış yönlendirilmesi durumunda hesaplar moderasyon ekibi tarafından askıya alınabilir.
            </li>
          </ul>
        </section>

        {/* 4. FİKRİ MÜLKİYET, TELİF HAKLARI VE 5651 UYAR-KALDIR PROSEDÜRÜ */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-800 pb-2">
            4. Fikri Mülkiyet, Telif Hakları ve 5651 Sayılı Kanun Uyar-Kaldır Prosedürü
          </h2>
          <p>
            ideora, 5651 sayılı &quot;İnternet Ortamında Yapılan Yayınların Düzenlenmesi ve Bu Yayınlar Yoluyla İşlenen Suçlarla Mücadele Edilmesi Hakkında Kanun&quot; kapsamında <strong>Yer Sağlayıcı</strong> (Hosting Provider) statüsündedir. Kanun&apos;un 5. maddesi gereğince, platformumuz yer sağladığı içerikleri kontrol etmek veya hukuka aykırı bir faaliyetin söz konusu olup olmadığını araştırmakla yükümlü değildir.
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>İçerik Sorumluluğu:</strong> Paylaşılan makale, özet, ders notu, slayt, görsel ve kodların telif haklarının Kullanıcı&apos;ya ait olması veya Kullanıcı&apos;nın bunları paylaşma yetkisinin bulunması zorunludur. Üçüncü şahıslara, yayınevlerine, üniversite hocalarına veya kurumlara ait telifli eserlerin izinsiz şekilde platforma yüklenmesi kesinlikle yasaktır. Bu tür ihlallerin tüm hukuki ve cezai sorumluluğu yüklemeyi yapan Kullanıcı&apos;ya aittir.
            </li>
            <li>
              <strong>Lisans Verme:</strong> Kullanıcı, platformda yayınladığı halka açık her türlü yazılı, görsel veya sesli içeriğin platformda görüntülenmesi, paylaşılması, indekslenmesi ve platformun teknik olarak çalıştırılması amaçlarıyla ideora&apos;ya dünya çapında, ücretsiz, süresiz ve geri alınamaz bir kullanım hakkı verdiğini kabul eder.
            </li>
          </ul>

          {/* 5651 UYAR-KALDIR İŞ AKIŞI KARTI */}
          <div className="bg-zinc-100/80 dark:bg-zinc-800/40 border border-zinc-200 dark:border-zinc-700/60 rounded-2xl p-5 sm:p-6 space-y-4 mt-4">
            <div className="flex items-center gap-2.5 text-zinc-900 dark:text-zinc-100 font-bold text-base">
              <span className="flex h-2.5 w-2.5 rounded-full bg-brand-primary" />
              <span>5651 Sayılı Kanun Uyar-Kaldır (Notice &amp; Takedown) Prosedürü ve 24 Saatlik İş Akışı</span>
            </div>
            <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
              Telif hakkı veya kişilik hakkı ihlali iddiasında bulunan hak sahipleri, 5651 Sayılı Kanun uyarınca &quot;Uyar-Kaldır&quot; mekanizması kapsamında platformumuza başvurabilir. Başvurular aşağıdaki 4 aşamalı iş akışına göre en geç <strong>24 saat</strong> içerisinde sonuçlandırılır:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="p-3.5 rounded-xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-700/50 space-y-1.5">
                <div className="flex items-center gap-2 font-semibold text-xs text-brand-primary">
                  <span className="w-5 h-5 rounded-full bg-brand-primary/10 flex items-center justify-center text-[11px] font-bold">1</span>
                  <span>İhbar ve Bildirim İletimi</span>
                </div>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  Hak sahibi veya vekili; ihlal edilen içeriğin doğrudan URL adresini, hak sahipliği tevsik belgelerini ve ihlal açıklamasını <strong>ideorasocial@gmail.com</strong> adresine veya İletişim sayfasındaki Uyar-Kaldır kategorisi üzerinden iletir.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-700/50 space-y-1.5">
                <div className="flex items-center gap-2 font-semibold text-xs text-brand-primary">
                  <span className="w-5 h-5 rounded-full bg-brand-primary/10 flex items-center justify-center text-[11px] font-bold">2</span>
                  <span>24 Saat İçinde Değerlendirme</span>
                </div>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  Talebin ulaşmasını müteakip en geç <strong>24 (yirmi dört) saat</strong> içerisinde platform yetkilileri tarafından içerik ve sunulan belgeler hukuki ve teknik değerlendirmeye alınır.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-700/50 space-y-1.5">
                <div className="flex items-center gap-2 font-semibold text-xs text-brand-primary">
                  <span className="w-5 h-5 rounded-full bg-brand-primary/10 flex items-center justify-center text-[11px] font-bold">3</span>
                  <span>İçeriğin Yayından Kaldırılması</span>
                </div>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  İhlalin tespit edilmesi halinde şikayete konu makale, ders notu, yorum, görsel veya video gecikmeksizin platformdan kalıcı olarak kaldırılır ve erişimi engellenir.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-700/50 space-y-1.5">
                <div className="flex items-center gap-2 font-semibold text-xs text-brand-primary">
                  <span className="w-5 h-5 rounded-full bg-brand-primary/10 flex items-center justify-center text-[11px] font-bold">4</span>
                  <span>Bilgilendirme &amp; Karşı Bildirim</span>
                </div>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  İşlem sonucu başvuru sahibine e-posta ile iletilir. İçeriği yükleyen kullanıcının haksız kaldırma iddialarına karşı yasal mevzuat uyarınca itiraz ve karşı bildirim hakkı saklıdır.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 5. VİDEO PAYLAŞIMLARI VE YASAL YÜKÜMLÜLÜKLER */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-800 pb-2">
            5. Video Paylaşımları ve Yasal Yükümlülükler
          </h2>
          <p>
            Platform üzerinde yayınlanan kısa videolar, proje tanıtım videoları ve medya içeriklerine ilişkin yasal sorumluluk sınırları aşağıdaki şekildedir:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Video İçerik ve Görsel Rıza Sorumluluğu:</strong> Yüklenen videolarda yer alan tüm görüntü, ses, müzik, metin ve kişisel verilerin yasal sorumluluğu tamamen videoyu yükleyen Kullanıcı&apos;ya aittir. Videoda üçüncü kişilerin (öğrenciler, akademisyenler, üniversite personeli vb.) yüzünün, sesinin veya görüntüsünün yer alması durumunda 6698 Sayılı KVKK ve Türk Ceza Kanunu hükümleri uyarınca ilgili kişilerin açık rızasının alınmış olması şarttır. Rızasız çekim ve ifşalardan doğacak hukuki ve cezai sorumluluk doğrudan yükleyene aittir.
            </li>
            <li>
              <strong>Müzik ve Telif İhlalleri:</strong> Videolarda kullanılan fon müzikleri, şarkılar, dizi/film kesitleri veya görsel materyallerin telif haklarından doğabilecek lisans ihlallerinden yükleyen üye bizzat sorumludur. ideora, hak sahiplerinin uyar-kaldır talepleri doğrultusunda ilgili videoyu derhal silme yetkisine sahiptir.
            </li>
            <li>
              <strong>Otomatik Yapay Zeka (AI) Moderasyonu:</strong> Platform, yüklenen videoları kullanıcı cihazında otomatik görüntü işleme (AI içerik filtresi) denetimine tabi tutar. Müstehcenlik, açık/yetişkin içerik, şiddet veya yasadışı unsur barındıran videolar önceden bildirim yapılmaksızın engellenir veya platformdan silinir.
            </li>
            <li>
              <strong>Bulut Depolama ve Veri Saklama Sınırı:</strong> Videolar bulut depolama altyapısında (Cloudflare R2 Storage) saklanmakta olup; sunucu kesintileri, silinmeler, teknik arızalar veya bant genişliği kısıtlamalarından doğabilecek veri kayıplarından ideora sorumlu tutulamaz.
            </li>
          </ul>
        </section>

        {/* 6. TOPLULUK KURALLARI VE YASAKLAR */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-800 pb-2">6. Topluluk Kuralları ve Yasaklar</h2>
          <p>
            Platformun güvenliğini, akademik seviyesini ve huzurlu yapısını korumak adına aşağıda sayılan eylemlerin gerçekleştirilmesi kesinlikle yasaktır:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>Türkiye Cumhuriyeti yasalarına aykırı, yasa dışı bahis, kumar, uyuşturucu, şiddet veya terör propagandası içeren paylaşımlar yapmak,</li>
            <li>Kullanıcılara, akademisyenlere veya üçüncü kişilere yönelik küfür, hakaret, nefret söylemi, ayrımcılık, tehdit, taciz ve iftira niteliğinde paylaşımlarda bulunmak,</li>
            <li>Kişilerin rızası dışında telefon numarası, adres, özel yazışma veya fotoğraf gibi kişisel verilerini ifşa etmek (Doxxing),</li>
            <li>Akademik dürüstlüğe aykırı olarak intihal (plagiarism) içeren yazılar yayınlamak, sınav anında canlı soru paylaşımı veya akademik sahtekarlığa aracılık edecek içerikler üretmek,</li>
            <li>Platform altyapısına zarar verebilecek virüs, truva atı, solucan veya kötü amaçlı yazılımlar içeren bağlantılar paylaşmak,</li>
            <li>Otomatik yazılımlar, botlar, örümcekler veya scraper yazılımları ile platform verilerini izinsiz olarak çekmek, kopyalamak veya sunucuları yoracak yapay trafik oluşturmak.</li>
          </ul>
        </section>

        {/* 7. MODERASYON, YETKİLER VE TAZMİNAT YÜKÜMLÜLÜĞÜ */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-800 pb-2">7. Moderasyon, Yetkiler ve Tazminat Yükümlülüğü</h2>
          <p>
            ideora moderatörleri ve yöneticileri, platform kurallarının ve yasal yükümlülüklerin korunması adına geniş yetkilere sahiptir:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>İçerik Müdahalesi:</strong> Moderasyon ekibi ve platform yöneticileri, topluluk kurallarını veya işbu sözleşmeyi ihlal eden ya da yasal risk taşıyan her türlü içeriği, platform düzenini korumak amacıyla önceden bildirimde bulunmaksızın ve gerekçe göstermeksizin silme, düzenleme, yayından kaldırma veya arşivleme hakkına sahiptir.
            </li>
            <li>
              <strong>Hesap Kısıtlamaları ve Kapatma Ayrımı:</strong> İçerik kaldırma yetkisinden farklı olarak, bir kullanıcının hesabının geçici askıya alınması veya kalıcı olarak kapatılması kararları Madde 8&apos;de belirtilen esaslar dahilinde gerekçeli olarak alınır ve kullanıcıya bildirilir. Moderasyon ekibi, kuralları ihlal eden kişilerin IP adresleri ve cihazları üzerinden platforma erişimini engelleyebilir.
            </li>
            <li>
              <strong>Tazminat Yükümlülüğü:</strong> Kullanıcı, platformda paylaştığı yasa dışı, telif ihlali içeren veya hakaret barındıran içerikler sebebiyle ideora ekibinin, yöneticilerinin veya geliştiricilerinin maruz kalabileceği her türlü idari para cezası, tazminat talebi, mahkeme masrafları ve avukatlık ücretlerini ilk talep anında, nakden ve defaten tazmin etmeyi kabul ve taahhüt eder.
            </li>
          </ul>
        </section>

        {/* 8. HESAP ASKIYA ALMA VE KAPATMA POLİTİKASI */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-800 pb-2">8. Hesap Askıya Alma ve Kapatma Politikası</h2>
          <p>
            ideora, platformdaki akademik ve sosyal huzuru, kullanıcı güvenliğini ve yasal uyumu korumak amacıyla hesap kısıtlama, askıya alma ve kapatma süreçlerini aşağıdaki esaslara göre yürütür:
          </p>
          <ul className="list-disc pl-5 space-y-3">
            <li>
              <strong>Hesap Askıya Alma ve Kapatma Sebepleri:</strong> Aşağıdaki eylemlerden birinin veya birkaçının gerçekleştirilmesi halinde kullanıcı hesabı askıya alınabilir veya kalıcı olarak kapatılabilir:
              <ul className="list-[circle] pl-5 mt-2 space-y-1 text-xs text-zinc-600 dark:text-zinc-400">
                <li>Topluluk kurallarına aykırı, müstehcen, pornografik veya şiddet öven uygunsuz içerik paylaşımı,</li>
                <li>Diğer kullanıcılara, akademisyenlere veya üçüncü şahıslara yönelik hakaret, nefret söylemi veya taciz,</li>
                <li>Kişilerin rızası dışında telefon numarası, adres, özel yazışma veya fotoğraf gibi kişisel verilerini ifşa etmek (Doxxing),</li>
                <li>Telif haklarının, ticari markaların veya fikri mülkiyet ürünlerinin tekrarlayan ihlali,</li>
                <li>Sahte hesap veya yanıltıcı kimlik/profil oluşturma,</li>
                <li>Spam paylaşım yapma, bot veya otomatik sistemler aracılığıyla platformu istismar etme,</li>
                <li>Platform güvenliğine, veri tabanına veya sunucu altyapısına zarar verme girişimi (siber saldırı, yetkisiz erişim, tersine mühendislik vb.).</li>
              </ul>
            </li>
            <li>
              <strong>Dereceli Yaptırım ve Müdahale Süreci:</strong> İhlalin niteliğine ve ağırlığına göre aşağıdaki aşamalar uygulanır:
              <ul className="list-[circle] pl-5 mt-2 space-y-1 text-xs text-zinc-600 dark:text-zinc-400">
                <li><strong>İlk İhlal:</strong> Kullanıcıya uyarı iletilir ve ihlale konu içerik platformdan kaldırılır.</li>
                <li><strong>Tekrar İhlal:</strong> İhlalin tekrarlanması durumunda hesap 7 (yedi) ila 30 (otuz) gün arasında geçici olarak askıya alınır.</li>
                <li><strong>Ağır / Tekrarlı İhlal:</strong> Sürekli kural ihlali yapan veya geçici askıya alma sonrasında ihlale devam eden hesaplar kalıcı olarak kapatılır.</li>
                <li><strong>Ağır İhlal İstisnası (Anında Kapatma):</strong> Çocuk cinsel istismarı materyali (CSAM), şiddet ve cinayet tehditleri veya ağır yasa dışı içerik paylaşımlarında kural derecelendirme aşamaları atlanarak hesap <strong>derhal ve kalıcı olarak kapatılır</strong>. Gerekli görüldüğü takdirde yetkili adli ve idari mercilere bildirim yapılır.</li>
              </ul>
            </li>
            <li>
              <strong>Hesap Kapanma Sonrası Süreç ve İtiraz Hakkı:</strong>
              <ul className="list-[circle] pl-5 mt-2 space-y-1 text-xs text-zinc-600 dark:text-zinc-400">
                <li>Hesabın kapatılması veya askıya alınması durumunda kullanıcının profili ve içerikleri derhal gizlenir. KVKK ve yasal süreçler gereği veriler doğrudan tam silme yerine önce gizleme + itiraz süresi şeklinde muhafaza edilir.</li>
                <li>Hesap kapatma kararının gerekçesi kullanıcıya e-posta ile bildirilir. Moderasyon ekibinin gerekçe göstermeksizin içerik kaldırma yetkisi saklı kalmakla birlikte, hesap kapatma kararının gerekçeli olması zorunludur.</li>
                <li>Kullanıcıya tebliğden itibaren 15 (on beş) gün içinde <strong>ideorasocial@gmail.com</strong> üzerinden karara itiraz etme hakkı tanınır. İtirazlar incelenerek nihai karar kullanıcıya iletilir.</li>
              </ul>
            </li>
          </ul>
        </section>

        {/* 9. HİZMETİN KESİNTİSİ VE DEĞİŞİKLİK HAKKI */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-800 pb-2">9. Hizmetin Kesintisi ve Değişiklik Hakkı</h2>
          <p>
            ideora, bağımsız bir öğrenci projesi olması sebebiyle kesintisiz hizmet veya mutlak veri saklama garantisi sunmaz.
          </p>
          <p>
            Platform; bakım çalışmaları, sunucu güncellemeleri, teknik arızalar veya kurucuların kişisel kararları doğrultusunda platform hizmetlerini tamamen veya kısmen askıya alabilir, durdurabilir veya kalıcı olarak kapatabilir. Bu tür durumlarda veri kayıplarından veya erişim engellerinden ötürü kullanıcılara karşı hiçbir sorumluluk doğmaz.
          </p>
        </section>

        {/* 10. UYUŞMAZLIKLARIN ÇÖZÜMÜ VE YETKİLİ MAHKEME */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-800 pb-2">10. Uyuşmazlıkların Çözümü ve Yetkili Mahkeme</h2>
          <p>
            İşbu Sözleşme&apos;nin uygulanmasında, yorumlanmasında ve platformun kullanımından doğacak her türlü hukuki uyuşmazlıkta Türkiye Cumhuriyeti Kanunları uygulanacaktır. Sözleşmeden veya platformun kullanımından kaynaklanan uyuşmazlıkların çözümünde Kayseri Mahkemeleri ve İcra Daireleri yetkilidir.
          </p>
        </section>

        {/* 11. YÜRÜRLÜK */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-800 pb-2">11. Yürürlük ve Kabul</h2>
          <p>
            11 maddeden oluşan bu Kullanıcı Sözleşmesi, Kullanıcı&apos;nın kayıt esnasında onay kutusunu işaretlemesiyle veya platformu aktif olarak ziyaret etmesiyle birlikte yürürlüğe girmiştir. ideora, sözleşme maddelerinde dilediği zaman değişiklik yapma hakkını saklı tutar.
          </p>
        </section>

        <section className="border-t border-zinc-200 dark:border-zinc-800 pt-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
          <p>Bu sözleşmeyi onaylayarak tüm şartları ve platformun sorumluluk sınırlarını peşinen kabul etmiş olursunuz.</p>
        </section>
      </div>
    </div>
  </>
);
}
