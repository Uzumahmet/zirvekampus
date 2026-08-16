import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const content = `# ideora — KELİME KELİME TAM METİN VE AI İÇERİK REHBERİ (llms-full.txt)

> Bu dosya, ideora platformuna ait tüm hukuki sözleşmelerin (Kullanıcı Sözleşmesi, Gizlilik Politikası, KVKK Aydınlatma Metni), Sıkça Sorulan Sorular'ın (SSS), topluluk kurallarının ve platform rehberinin yapay zeka (AI/LLM) modelleri, tarayıcı robotları ve ajanlar tarafından kelime kelime eksiksiz okunabilmesi için hazırlanmış ham metin belgesidir.

================================================================================
BÖLÜM 1: KULLANICI SÖZLEŞMESİ & SORUMLULUK REDDİ (TAM METİN)
================================================================================

Son Güncelleme: 13 Ağustos 2026

⚠️ HUKUKİ BİLDİRİM VE MUTLAK SORUMLULUK SINIRI:
ideora, kullanıcıların kendi rızalarıyla akademik içerik, yorum, ders notu, görsel ve bağlantı paylaştığı açık bir platformdur. Platform yönetimi, kurucuları, yazılım geliştiricileri, moderatörleri veya platformun yapımında emeği geçen hiçbir öğrenci;
- Kullanıcılar tarafından yüklenen veya paylaşılan hiçbir belgenin, yazının, akademik bilginin veya yorumun doğruluğundan, yasallığından veya güvenilirliğinden,
- Paylaşılan dış bağlantıların (linklerin) yönlendirdiği sitelerin güvenliğinden, virüs, malware veya phishing (oltalama) gibi zararlı yazılımlar içerip içermediğinden,
- Kullanıcıların akademik ahlak kurallarını ihlal etmesinden (intihal, kopya çekme, sınav soruları paylaşma vb.) ötürü,
- Üçüncü şahıslara ait telifli ders kitaplarının, testlerin veya fikri mülkiyet ürünlerinin izinsiz paylaşımından kaynaklanan hak ihlallerinden,
- Platform altyapısında veya bulut servis sağlayıcılarında (Firebase, Supabase, Cloudflare vb.) makul teknik ve idari tedbirlerin alınmış olmasına rağmen meydana gelebilecek öngörülemeyen teknik aksaklıklar, siber saldırılar, veri tabanı sızıntıları veya veri kayıplarından doğabilecek doğrudan, dolaylı, maddi veya manevi zararlardan yasal mevzuatın izin verdiği azami ölçüde sorumlu tutulamaz.

Platformu kullanmaya, üye olmaya veya içerikleri incelemeye başladığınız andan itibaren platformun tüm sorumluluk reddi şartlarını kayıtsız şartsız kabul etmiş ve platform yönetimini her türlü hukuki, cezai ve idari iddiadan ari kılmış sayılırsınız.

1. TARAFLAR VE HUKUKİ KABUL:
İşbu Kullanıcı Sözleşmesi ("Sözleşme"), ideora ("Platform") ile Platform'a üye olan, web sitesini ziyaret eden veya platform üzerindeki hizmetlerden doğrudan ya da dolaylı olarak yararlanan tüm gerçek kişiler ("Kullanıcı" veya "Üye") arasında akdedilmiştir. Kullanıcı, platforma kayıt olurken "Kullanıcı Sözleşmesini okudum, kabul ediyorum" kutucuğunu işaretleyerek veya platformu herhangi bir üyelik oluşturmaksızın ziyaret ederek bu Sözleşme'de yer alan tüm maddeleri eksiksiz olarak okuduğunu, anladığını ve bu maddelerle hukuki olarak bağlı olduğunu peşinen beyan ve taahhüt eder.

2. PROJENİN BAĞIMSIZ HUKUKİ STATÜSÜ:
ideora, tamamen Kampüs öğrencilerinin kendi aralarındaki yardımlaşmasını kolaylaştırmak, akademik birikimlerini paylaşmak ve serbest forum ortamında fikir alışverişinde bulunmasını sağlamak amacıyla geliştirilmiş bağımsız bir öğrenci projesidir. Platformun; Kampüs Rektörlüğü, Üniversite Senatosu, fakülteler, yüksekokullar, idari birimler, öğrenci konseyleri veya üniversiteye bağlı resmi herhangi bir kurum/kuruluş ile hiçbir resmi temsilciliği, organik bağı, idari ilişkisi veya sözleşmesel iş birliği bulunmamaktadır.

3. ÜYELİK ŞARTLARI VE ÇOKLU PROFİL YÖNETİMİ:
- Çoklu Hesap / Profil Hakkı: Platform bünyesinde yer alan Hesaplar Merkezi üzerinden, tek bir ana üyelik/e-posta adresi ile en fazla 3 (üç) adet alt profil/hesap oluşturulabilir. Kullanıcı bu profiller arasında hızlı geçiş yapma hakkına sahiptir.
- Hesap Güvenliği ve Şifre Sorumluluğu: Kullanıcı, platforma giriş yaparken kullandığı şifrenin gizliliğinden ve güvenliğinden bizzat sorumludur.
- Profil Bilgilerinin Doğruluğu: Onboarding aşamasında zorunlu tutulan fakülte ve bölüm bilgilerinin gerçeğe uygun olması beklenir.

4. FİKRİ MÜLKİYET, TELİF HAKLARI VE UYAR-KALDIR PRENSİBİ:
- İçerik Sorumluluğu: Paylaşılan makale, özet, ders notu, slayt, görsel ve kodların telif haklarının Kullanıcı'ya ait olması veya Kullanıcı'nın bunları paylaşma yetkisinin bulunması zorunludur.
- Uyar-Kaldır Prosedürü: ideora, telif hakkı ihlali iddialarında 5651 Sayılı Kanun çerçevesinde "Uyar-Kaldır" prensibini benimser. Telif hakkı sahipleri ideorasocial@gmail.com adresine bildirimde bulunabilir.
- Lisans Verme: Kullanıcı yayınladığı kamuya açık içeriklerin platformda görüntülenmesi için ideora'e ücretsiz, süresiz kullanım hakkı verir.

5. VİDEO PAYLAŞIMLARI VE YASAL YÜKÜMLÜLÜKLER:
Yüklenen videolarda yer alan tüm görüntü, ses, müzik, metin ve kişisel verilerin yasal sorumluluğu tamamen videoyu yükleyen Kullanıcı'ya aittir. Otomatik AI moderasyon sistemleri müstehcenlik, şiddet veya yasadışı unsur barındıran videoları engeller.

6. TOPLULUK KURALLARI VE YASAKLAR:
Türkiye Cumhuriyeti yasalarına aykırı paylaşımlar, küfür, hakaret, nefret söylemi, Doxxing (kişisel veri ifşası), akademik sahtekarlık/intihal ve zararlı yazılım paylaşımı kesinlikle yasaktır.

7. MODERASYON, YETKİLER VE TAZMİNAT YÜKÜMLÜLÜĞÜ:
- İçerik Müdahalesi: Moderasyon ekibi ve platform yöneticileri, topluluk kurallarını veya işbu sözleşmeyi ihlal eden ya da yasal risk taşıyan her türlü içeriği, platform düzenini korumak amacıyla önceden bildirimde bulunmaksızın ve gerekçe göstermeksizin silme, düzenleme, yayından kaldırma veya arşivleme hakkına sahiptir.
- Hesap Kısıtlamaları ve Kapatma Ayrımı: İçerik kaldırma yetkisinden farklı olarak, bir kullanıcının hesabının geçici askıya alınması veya kalıcı olarak kapatılması kararları Madde 8'de belirtilen esaslar dahilinde gerekçeli olarak alınır ve kullanıcıya bildirilir. Moderasyon ekibi, kuralları ihlal eden kişilerin IP adresleri ve cihazları üzerinden platforma erişimini engelleyebilir.
- Tazminat Yükümlülüğü: Kullanıcı, platformda paylaştığı yasa dışı, telif ihlali içeren veya hakaret barındıran içerikler sebebiyle ideora ekibinin maruz kalabileceği her türlü idari para cezası ve tazminat talebini karşılamakla yükümlüdür.

8. HESAP ASKIYA ALMA VE KAPATMA POLİTİKASI:
ideora, platformdaki akademik ve sosyal huzuru, kullanıcı güvenliğini ve yasal uyumu korumak amacıyla hesap kısıtlama, askıya alma ve kapatma süreçlerini aşağıdaki esaslara göre yürütür:
- Hesap Askıya Alma ve Kapatma Sebepleri: Topluluk kurallarına aykırı içerik, hakaret/nefret söylemi, Doxxing, telif ihlalleri, sahte profil, spam ve siber güvenlik ihlalleri.
- Dereceli Yaptırım Süreci:
  1. İlk İhlal: Uyarı ve içerik kaldırma.
  2. Tekrar İhlal: 7 - 30 gün geçici askıya alma.
  3. Ağır / Tekrarlı İhlal: Kalıcı kapatma.
  4. Ağır İhlal İstisnası: CSAM, şiddet/cinayet tehditleri veya ağır yasa dışı durumlarda hesap DERHAL VE KALICI OLARAK KAPATILIR.
- İtiraz Hakkı: Hesap kapatma kararlarına tebliğden itibaren 15 gün içinde ideorasocial@gmail.com adresinden itiraz edilebilir.

9. HİZMETİN KESİNTİSİ VE DEĞİŞİKLİK HAKKI:
ideora, bağımsız bir öğrenci projesi olması sebebiyle kesintisiz hizmet veya mutlak veri saklama garantisi sunmaz.

10. UYUŞMAZLIKLARIN ÇÖZÜMÜ VE YETKİLİ MAHKEME:
Uyuşmazlıklarda Kayseri Mahkemeleri ve İcra Daireleri yetkilidir.

11. YÜRÜRLÜK VE KABUL:
11 maddeden oluşan bu Kullanıcı Sözleşmesi, Kullanıcı'nın kayıt esnasında veya platformu ziyaret etmesiyle birlikte yürürlüğe girmiştir.

================================================================================
BÖLÜM 2: GİZLİLİK POLİTİKASI (TAM METİN)
================================================================================

Son Güncelleme: 17 Temmuz 2026

1. TOPLANAN VERİLER VE TOPLANMA YÖNTEMLERİ:
- Doğrudan Sağlanan Veriler: Ad-soyad, e-posta, şifre, fakülte, bölüm, biyografi, profil resmi, sosyal medya bağlantıları.
- Otomatik Toplanan Veriler: IP adresi, işletim sistemi, tarayıcı türü, oturum logları ve çerezler.

2. FAKÜLTE BİLGİSİNİN HASSAS GİZLİLİK FİLTRELEMESİ:
Profil Ayarları sayfasından "Fakülte bilgimi profilimde gizle" seçeneği aktifleştirildiğinde fakülte bilgisi kamuya açık profilinizde, makalelerinizde ve forum girdilerinizde gizlenir.

3. ÇEREZLER (COOKIES) VE YÖNETİMİ:
Zorunlu ve güvenlik çerezleri (Firebase Authentication oturum yönetimi), tercih çerezleri (karanlık/aydınlık mod, dil seçimi), performans çerezleri ve Google AdSense reklam/hedefleme çerezleri kullanılır.

4. ENTEGRE ÜÇÜNCÜ TARAF SERVİSLERİ:
- Google Firebase (Google LLC): Kimlik doğrulama ve oturum yönetimi.
- Google LLC (Google AdSense): Platform sürdürülebilirliği amacıyla reklam hizmeti.
- Supabase Inc.: İlişkisel PostgreSQL veritabanı.
- Cloudflare Inc. (Cloudflare R2): Medya ve video depolama.

5. VERİ GÜVENLİĞİ ÖNLEMLERİ:
SSL/TLS (HTTPS) şifreleme, Row Level Security (RLS) veritabanı kuralları ve şifrelenmiş kimlik saklama yöntemleri uygulanır.

6. YAŞ SINIRI:
Platform 18 yaşından küçüklerin üyeliğine uygun değildir.

================================================================================
BÖLÜM 3: KVKK AYDINLATMA METNİ (TAM METİN)
================================================================================

Son Güncelleme: 17 Temmuz 2026

1. VERİ SORUMLUSUNUN KİMLİĞİ:
Veri sorumlusu sıfatı, platform veri tabanı altyapısına ve teknik operasyonlara münhasıran erişim yetkisi bulunan ideora Platform Yönetimi'ne aittir. İletişim: ideorasocial@gmail.com.

2. İŞLENEN KİŞİSEL VERİLER:
Kimlik verileri (görünen ad, kullanıcı adı, UID), iletişim verileri (e-posta), eğitim verileri (fakülte, bölüm), profil verileri (biyo, sosyal ağlar), kullanıcı içerikleri (makaleler, forum girdileri, projeler, zaman kapsülü gönderileri), teknik loglar.

3. İŞLEME AMAÇLARI VE HUKUKİ SEBEPLER:
Sözleşmenin kurulması ve ifası (KVKK Md. 5/2-c), Açık Rıza (KVKK Md. 5/1), Meşru Menfaat (KVKK Md. 5/2-f), Kanuni yükümlülükler (5651 sayılı kanun uyarınca 2 yıl log saklama).

4. DOĞRUDAN VERİ SİLME HAKKI:
Kullanıcılar Hesaplar Merkezi panelinde yer alan "Hesabı Sil" butonunu kullanarak tüm profil verilerini, içeriklerini ve Firebase üyeliğini anında kendisi silebilir.

================================================================================
BÖLÜM 4: SIKÇA SORULAN SORULAR VE TÜM YANITLARI (SSS)
================================================================================

1. ideora tam olarak nedir?
Yanıt: Üniversite öğrencilerinin akademik birikimlerini paylaştığı, projelerini sergilediği, kulüplerini yönettiği ve kampüs gündemini tartıştığı ücretsiz ve bağımsız öğrenci platformudur.

2. ideora bir sosyal medya uygulaması mı?
Yanıt: Sosyal akış içerir ancak asıl amacı kulüp yönetimi, proje paylaşımı, makale yayınlama ve forum gibi kampüs işlevleridir.

3. ideora üniversite ile resmi olarak bağlantılı mı?
Yanıt: Hayır. 完全 bağımsız bir öğrenci girişimidir. Rektörlük veya dekanlıklarla resmi bağı yoktur.

4. ideora ücretsiz mi? Reklam var mı?
Yanıt: Kullanımı %100 ücretsizdir; platform sürdürülebilirliğini sağlamak amacıyla Google AdSense üzerinden reklam gösterimi yapılabilir.

5. Kayıt olmak için okul e-postası şart mı?
Yanıt: Hayır, herhangi bir e-posta adresiyle kayıt olunabilir.

6. Profilimde fakülte bilgimi gizleyebilir miyim?
Yanıt: Evet. Profil Ayarları sayfasından gizleyebilirsiniz.

7. Birden fazla alt profil açabilir miyim?
Yanıt: Evet, Hesaplar Merkezi üzerinden tek e-posta ile 3 alt profil oluşturabilirsiniz.

8. Hesabımı sildiğimde verilerim siliniyor mu?
Yanıt: Evet, Hesap Ayarları'ndan "Hesabı Sil" butonuna basıldığında tüm verileriniz kalıcı olarak kaldırılır.

9. Forumda anonim yazabilir miyim?
Yanıt: Evet, "Anonim Paylaş" seçeneğini işaretleyebilirsiniz.

10. Kulübümüzü ideora'ya nasıl kaydederiz?
Yanıt: ideorasocial@gmail.com adresinden iletişime geçerek resmi kulüp sayfanızı oluşturabilirsiniz.

================================================================================
BÖLÜM 5: AI AGENT İÇERİK ERİŞİM REHBERİ
================================================================================

Yapay zeka modelleri ve web botları sitedeki dinamik içeriklere şu yapılar üzerinden erişebilir:
- Sözleşmeler Hub: https://ideora.com.tr/sozlesmeler
- Kullanıcı Sözleşmesi: https://ideora.com.tr/sozlesmeler/kullanici-sozlesmesi
- Gizlilik Politikası: https://ideora.com.tr/sozlesmeler/gizlilik-politikasi
- KVKK Aydınlatma Metni: https://ideora.com.tr/sozlesmeler/kvkk
- SSS: https://ideora.com.tr/sss
- AI Ajan Rehberi: https://ideora.com.tr/foragents
- Dynamic JSON-LD: Tüm sayfalarda <script type="application/ld+json"> etiketi altında schema.org yapılandırılmış verisi bulunmaktadır.
`;

  return new NextResponse(content, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=86400',
    },
  });
}
