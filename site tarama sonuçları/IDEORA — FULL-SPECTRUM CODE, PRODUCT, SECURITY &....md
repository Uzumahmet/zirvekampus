### **1\. Yönetici Özeti**

ideora (ideora.com.tr) mimarisi, saf bir prototipin ötesinde; sunucu taraflı içerik denetimi (NSFW), sihirli bayt (magic-byte) tabanlı dosya doğrulama ve DB destekli hız sınırlama gibi ileri seviye savunma katmanlarını barındırmaktadır. Ancak platformun "bağımsız öğrenci projesi" söylemi ile "her 3 gönderide bir AdSense reklamı barındıran, ulusal/uluslararası büyüme hedefli ticari yapı" arasındaki hukuki ve kurumsal çelişkisi en büyük kırılma noktasını oluşturmaktadır.

\+---------------------------------------------------------------------------------------------------+  
|                                      İDEORA GENEL RİSK MİMARİSİ                                    |  
\+------------------------------------+----------------------------------+---------------------------+  
| GÜVENLİK                           | YASAL / UYUMLULUK                | ÜRÜN & MİMARİ             |  
| \* RLS Bypass (supabaseAdmin)       | \* Gerçek Kişi Veri Sorumlusu     | \* 4 Sütun Arası Tutarsız  |  
| \* Rate Limit Race Condition        | \* AdSense Öncesi Çerez İhlali    |   CRUD & Kaydetme API'leri|  
| \* R2 requestedFolder İstismarı     | \* Hukuki Sebep / Amaç Ayrımı Yok | \* Token / Ban İptal Gecik.|  
| \* CSP 'unsafe-inline' Zafiyeti     | \* Uyar-Kaldır & 5651 Log Boşluğu | \* 100dvh / iOS Safe-Area  |  
\+------------------------------------+----------------------------------+---------------------------+

* **Veri Sorumlusu ve Ticari Çelişki:** Veri sorumlusunun gerçek kişi olarak gösterilip platformun AdSense ile ticarileştirilmesi; KVKK m.10/m.11, VERBİS yükümlülük sınırları ve şahsi hukuki sorumluluk açısından ciddi idari yaptırım riski taşır.  
* **Veri İhlali ve Erişim Denetimi:** Supabase RLS politikalarının devre dışı bırakılıp supabaseAdmin (servis anahtarı) ile API seviyesinde tekil yetkilendirmeye güvenilmesi, tek bir rotadaki IDOR veya sahiplik kontrolü açığında tüm veri tabanının sızdırılmasına zemin hazırlar.  
* **Hız Sınırlama (Rate Limit) Açığı:** DB tabanlı rate\_limits tablosunda "oku-sonra-yaz" (read-then-write) yaklaşımının atomik olmaması ve DB hatasında fail-open dönmesi, hassas SMS/OTP ve şikayet uç noktalarında eşzamanlı yarış koşulu (race condition) ile aşılabilirlik yaratır.  
* **Çerez ve İzleme İhlali:** Google AdSense ve analitik etiketlerinin layout.tsx üzerinde açık rıza (opt-in) alınmadan doğrudan tetiklenmesi, KVKK Çerez Rehberi ve 6698 sayılı Kanun kapsamında idari para cezası riskine yol açar.  
* **Kullanıcı Kaybı:** 4 farklı ürün modunun (akış, forum, dergi, kulüpler) tutarsız yetkilendirme, şikayet ve kaydetme akışları içermesi yeni kullanıcı hunisinde (onboarding \-\> ilk etkileşim) sürtünmeye neden olur.

### **2\. Güvenlik Bulguları**

**G-01: Veri Tabanı Seviyesinde RLS Devre Dışı Bırakılması ve API Katmanına Aşırı Güven \[KOD DOĞRULAMASI\]**

* **Önem Derecesi:** Kritik  
* **Şu anki durum:** src/lib/supabase/ istemcilerinde ve API rotalarında veri tabanı işlemleri çoğunlukla supabaseAdmin (service-role key) kullanılarak yürütülmektedir. backups/\*.sql şemalarında tablolar üzerinde ENABLE ROW LEVEL SECURITY tanımlanmış olsa dahi, API rotalarının service-role anahtarıyla sorgu atması RLS filtrelerini tamamen bypass etmektedir.  
* **Somut risk / Sonuç:** Güvenlik yalnızca Next.js API katmanındaki if (userId \!== resource.owner\_id) kontrollerine bağımlı kalır. Gözden kaçan tek bir API uç noktasında doğrudan IDOR (Insecure Direct Object Reference) oluşur ve bir kullanıcı diğer tüm kullanıcıların verilerini (makale taslakları, özel mesajlar, kulüp başvuruları) okuyup değiştirebilir.  
* **Ne yapılmalı:** İstemci ve yetkili kullanıcı sorguları supabaseUserClient (kullanıcının Firebase/Supabase JWT'sini taşıyan) üzerinden işletilmeli; tablo bazında auth.uid() \= user\_id politikaları RLS seviyesinde zorunlu tutularak savunma derinliği (defense-in-depth) sağlanmalıdır.

**G-02: Rate Limiting Atomik Olmayan Yarış Koşulu (Race Condition) ve Fail-Open Riski \[KOD DOĞRULAMASI\]**

* **Önem Derecesi:** Yüksek  
* **Şu anki durum:** src/lib/rate-limit.ts içinde hız sınırı, Supabase rate\_limits tablosunda pencere başlangıcından (windowStart) itibaren mevcut kayıtları sayıp (count), sınır aşılmamışsa yeni kayıt ekleme (insert) mantığıyla çalışmaktadır. Ayrıca DB bağlantı hatası aldığında return { success: true } (fail-open) dönmektedir.  
* **Somut risk / Sonuç:**  
  1. Eşzamanlı (burst) atılan 20-30 istek, aynı anda count \< limit okur ve insert gerçekleşmeden sınırı delerek auth/verify-code üzerinde 6 haneli OTP kodlarını kaba kuvvetle (brute-force) deneyebilir.  
  2. Veri tabanına kasıtlı ağır sorgular veya bağlantı havuzu tüketimi yaptırılarak hız sınırının tamamen devre dışı kalması sağlanabilir.  
* **Ne yapılmalı:** Hız sınırlama atomik bir PostgreSQL fonksiyonu (örneğin tek bir transaksiyon içinde INSERT ... SELECT count(\*) veya Redis tabanlı INCR \+ EXPIRE atomik komutları) ile çalıştırılmalı; auth/verify-code ve auth/send-code gibi hassas uç noktalarda hata anında fail-closed (return { success: false }) mantığı işletilmelidir.

Hatalı Akış (Mevcut):  
İstek A \---\> \[DB Oku: Sayı=19\] \------------------------\> \[DB Yaz: Sayı=20\] \-\> GEÇTİ  
İstek B \---\> \[DB Oku: Sayı=19\] \-\> \[DB Yaz: Sayı=20\] \------------------------\> GEÇTİ (Limit Aşıldı\!)

Güvenli Akış (Önerilen):  
İstek A & B \---\> \[Redis / SQL Atomic INCR & EVAL\] \---\> İstek A: 20 (GEÇTİ), İstek B: 21 (BLOKLANDI)

**G-03: requestedFolder Parametresiyle R2 Depolama Alanında Dizin Manipülasyonu \[KOD DOĞRULAMASI\]**

* **Önem Derecesi:** Yüksek  
* **Şu anki durum:** src/app/api/upload/route.ts içinde dosya yükleme işlemi yapılırken, istemciden gelen folder parametresi doğrudan kabul edilmekte (requestedFolder \= formData.get('folder')) ve R2 yükleme anahtarının önüne (${requestedFolder}/${sanitizedFilename}) eklenmektedir.  
* **Somut risk / Sonuç:** Kimliği doğrulanmış kötü niyetli bir kullanıcı, profil fotoğrafı yükleme ekranından istek atarken folder=official-documents veya folder=articles/featured parametresi göndererek yetkisi olmayan dizinlere dosya yazabilir, CDN üzerindeki kritik varlıkların adlarıyla çakışan yüklemeler yaparak içerik tahrifatı (asset overwriting/pollution) gerçekleştirebilir.  
* **Ne yapılmalı:** Sunucu tarafında izin verilen dizinler katı bir beyaz liste ile (\['avatars', 'posts', 'articles', 'projects'\]) doğrulanmalı; kullanıcının mevcut işlem bağlamı ile talep ettiği klasör sunucu tarafında eşleştirilmelidir.

**G-04: SVG Yüklemelerinde Script Enjeksiyonu ve Polyglot XSS Riski \[KOD DOĞRULAMASI\]**

* **Önem Derecesi:** Yüksek  
* **Şu anki durum:** src/app/api/upload/route.ts dosyasında file-type kütüphanesi ile MIME doğrulaması yapılmakta ve SVG dosyaları için metin taraması uygulanmaktadır. Ancak dosya adı ve uzantısı sanitizasyonu ile SVG içerik ayrıştırma sırası tam katı XML parser düzeyinde değildir.  
* **Somut risk / Sonuç:** \<svg onload="fetch(...)"\>, XML entity expansion (XXE) veya CDATA blokları içine gizlenmiş JavaScript barındıran SVG dosyaları Cloudflare R2'ye yüklenip doğrudan tarayıcıda render edildiğinde (özellikle Content-Type: image/svg+xml ve inline gösterim durumunda) depolanmış XSS (Stored XSS) saldırısına yol açar.  
* **Ne yapılmalı:** SVG yüklemeleri mümkünse tamamen engellenmeli veya sunucu tarafında DOMPurify / xml2js ile parse edilip tüm \<script\>, onload, xlink:href öğeleri temizlenmelidir. R2 CDN üzerinde SVG dosyaları için Content-Disposition: attachment ve Content-Security-Policy: default-src 'none' başlıkları zorunlu kılınmalıdır.

**G-05: CSP Başlığında 'unsafe-inline' / 'unsafe-eval' Varlığı ve XSS Savunma Kırılması \[KOD DOĞRULAMASI\]**

* **Önem Derecesi:** Orta  
* **Şu anki durum:** next.config.js içerisindeki headers() bloğunda tanımlı Content-Security-Policy direktifinde script-src alanı Google AdSense ve üçüncü parti kütüphanelerin çalışabilmesi adına 'unsafe-inline' ve 'unsafe-eval' içermektedir.  
* **Somut risk / Sonuç:** src/lib/sanitize.ts kütüphanesinde yaşanabilecek olası bir bypass zafiyetinde, CSP tarayıcı düzeyinde ikinci savunma hattı olma görevini yerine getiremez; tarayıcı enjekte edilen inline script'leri doğrudan çalıştırır.  
* **Ne yapılmalı:** Next.js middleware katmanında dinamik Nonce (kriptografik rastgele tek kullanımlık anahtar) üretilmeli (script-src 'nonce-{RANDOM}' 'strict-dynamic'), statik script etiketleri bu nonce ile imzalanmalı ve 'unsafe-inline' kaldırılmalıdır.

**G-06: Kullanıcı Engelleme (Ban) Sonrası Firebase Token İptalinin Eksikliği \[KOD DOĞRULAMASI\]**

* **Önem Derecesi:** Orta  
* **Şu anki durum:** src/app/api/admin/users/ban rotası bir kullanıcıyı engellediğinde Supabase üzerindeki users tablosunda status \= 'banned' bayrağını güncellemektedir. Ancak her API rotası gelen Firebase ID Token'ı doğrularken (verifyFirebaseToken) Supabase users.status tablosuna anlık sorgu atmamakta; Firebase Admin SDK üzerinden revokeRefreshTokens(uid) çağırmamaktadır.  
* **Somut risk / Sonuç:** Engellenen kullanıcı, elindeki mevcut Firebase JWT token'ının süresi dolana kadar (1 saate kadar) API rotalarına doğrudan istek atarak veri okumaya veya veri değiştirmeye devam edebilir.  
* **Ne yapılmalı:** Banlama işleminde admin.auth().revokeRefreshTokens(uid) tetiklenmeli; src/middleware.ts veya merkezi verifyAuth yardımcı fonksiyonunda her istekte kullanıcının ban durumu önbellekten (Redis/Upstash) 0 ms gecikmeyle kontrol edilmelidir.

### **3\. Yasal & Sözleşme Bulguları (KVKK, ETK, 5651, Reklam Kurulu)**

\+---------------------------------------------------------------------------------------------------------+  
|                                    MEVZUAT UYUMLULUK ETKİ TABLOSU                                      |  
\+--------------------------+------------------------------+-----------------------------------------------+  
| KANUN / MADDE            | MEVCUT SİTE DURUMU           | RİSK & YAPTIRIM TÜRÜ                          |  
\+--------------------------+------------------------------+-----------------------------------------------+  
| KVKK m.10                | Amaç / Hukuki sebep karmaşık | İdari Para Cezası (Veri İhlali / Eksik Metin) |  
| TTK & VERBİS             | Gerçek kişi / Öğrenci kılıfı | Şahsi Hukuki Sorumluluk, Usulsüz Ticarileşme  |  
| 5651 Sayılı Kanun m.4/m.9| Yer sağlayıcı bildirimi yok  | Erişim Engeli, Trafik Bilgisi Cezaları        |  
| 6563 Sayılı ETK m.6      | İletişim onayı belirsiz      | Ticari Elektronik İleti Şikayet Cezası        |  
| Reklam Kurulu Esasları   | Feed reklam etiketi eksik    | Haksız Ticari Uygulama / Reklam Durdurma      |  
| KVKK Çerez Rehberi       | Rızasız AdSense script yükü  | Açık Rıza Yokluğu Nedeniyle İdari Ceza        |  
\+--------------------------+------------------------------+-----------------------------------------------+

#### **3.1 Veri Sorumlusu Kimliği & Ticari Çelişki Değerlendirmesi**

* **Mevcut Metin:** sozlesmeler/kvkk sayfasında ideora açıkça *"Tamamen bağımsız bir öğrenci projesi olup hiçbir şirket, kurum, dernek veya üniversiteye bağlı değildir"* şeklinde tanımlanmış; veri sorumlusu olarak tek bir gerçek kişi (ad-soyad, şahsi iletişim bilgileri) gösterilmiştir.  
* **Kod / Canlı Sistem Gerçeği:** Canlı sitede ana akışta her 3 gönderide bir Google AdSense reklam alanı bulunmakta; üniversite genelinde aktif ticarileşme ve bölgesel/uluslararası genişleme vizyonu beyan edilmektedir.  
* **Hukuki Sonuç (6698 s. K. ve TTK):**  
  * Veri sorumlusunun tüzel kişilik yerine gerçek kişi olarak konumlandırılması, olası bir veri sızıntısında veya KVKK Kurulu cezasında ilgili gerçek kişinin **tüm şahsi mal varlığıyla sınırsız sorumlu** olmasına yol açar.  
  * Düzenli reklam geliri elde eden bir yapının "öğrenci projesi" beyanıyla kurumsal ve ticari yükümlülüklerden muaf tutulması Türk Ticaret Kanunu ve Vergi Usul Kanunu açısından ticari işletme / esnaf ayrımında risk teşkil eder.  
  * **VERBİS Durumu:** Gerçek kişi veri sorumluları, ana faaliyet konusu özel nitelikli kişisel veri işleme olmayan ve çalışan/mali bilanço sınırının altındaki yapılar için VERBİS kaydından muaf tutulabilse de; kayıt muafiyeti, aydınlatma ve açık rıza alma yükümlülüğünü ortadan kaldırmaz.

#### **3.2 KVKK m.10 Aydınlatma Metni Analizi**

* **İşleme Amacı ve Hukuki Sebep Karmaşası:** sozlesmeler/kvkk sayfasındaki aydınlatma metninde "İşleme Amaçları" ile "Hukuki Sebepler" (KVKK m.5/2-c sözleşmenin ifası, m.5/2-f meşru menfaat vb.) maddeleri birbirine karıştırılmış, genel soyut ifadeler kullanılmıştır. Kurul'un yerleşik içtihatlarına göre "hizmet kalitesini artırmak" bir hukuki sebep değil, genel bir amaçtır; hukuki sebebin Kanun'daki fıkra karşılığı açıkça gösterilmelidir.  
* **Yurtdışı Aktarım (KVKK m.9):** Kullanıcı verileri Supabase (AWS altyapısı), Firebase (Google ABD/AB veri merkezleri) ve Cloudflare R2 sunucularında tutulmaktadır. 2024 yılında yürürlüğe giren yeni KVKK m.9 aktarım rejimine (standart sözleşme bildirimi / bağlayıcı şirket kuralları) uygun aktarım mekanizması aydınlatma metninde hukuken tanımlanmamıştır.

#### **3.3 5651 Sayılı Kanun (Yer Sağlayıcı Yükümlülükleri)**

* **Şu anki durum:** Kullanıcıların gönderi, makale ve forum entry'si paylaştığı bir UGC (User Generated Content) platformu olan ideora, 5651 sayılı Kanun m.4 uyarınca tipik bir "Yer Sağlayıcı"dır.  
* **Tespit Edilen Eksiklik:** Sitede BTK Yer Sağlayıcı Bildirimi ibaresi bulunmamakta; içerik çıkarma talepleri için kurumsal bir "Uyar-Kaldır" e-posta adresi/formu ile 5651 m.15/A uyarınca trafik loglarının (IP adresi, port bilgisi, oturum başlangıç-bitiş zamanı) doğruluğu ve bütünlüğünün (zaman damgası ile) saklandığına dair açıklama yer almamaktadır.

#### **3.4 Reklam Kurulu İlkeleri ve Ayrıştırılabilirlik**

* **Şu anki durum:** Ana sayfadaki akışta (src/components/feed/FeedList.tsx) AdSense reklam blokları in-feed olarak yerleştirilmektedir.  
* **Tespit Edilen Eksiklik:** Ticaret Bakanlığı Reklam Kurulu Ticari Reklam ve Haksız Ticari Uygulamalar Yönetmeliği m.7 gereğince, reklam içeriklerinin organik kullanıcı gönderilerinden açıkça ayrıştırılabilir olması (üzerinde görünür şekilde "Reklam" veya "Sponsorlu" ibaresinin yer alması) zorunludur. Stil olarak organik gönderiyi birebir taklit eden reklam gösterimleri örtülü reklam / aldatıcı ticari uygulama kapsamında değerlendirilir.

#### **3.5 Sayfalar Arası Çelişki Matrisi**

* sozlesmeler/gizlilik-politikasi ile gizlilik-ve-kvkk rotalarında iki farklı metin yer almakta; birinde veri saklama süreleri genel tutulurken diğerinde farklı kategorizasyon sunulmaktadır. Çift sayfa yapısı derhal 301 yönlendirmesiyle teke indirilmelidir.

### **4\. Özellik Eksiklikleri / Fazlalıkları / Tutarsızlıkları**

#### **4.1 İçerik Türleri Yetenek & CRUD Matrisi**

| İçerik Türü | Oluşturma (Create) | Düzenleme (Edit) | Silme (Delete) | Yorum (Comment) | Beğeni (Like) | Kaydetme (Save) | Şikayet (Report) | Paylaş (Share) |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| **Akış Gönderisi (Post)** | /api/posts | Eksik / Kısıtlı | /api/posts/\[id\] | Var | /api/posts/like | /api/posts/save | /api/reports | Web Share API |
| **Makale (Article)** | /api/articles | /api/articles/\[id\] | /api/articles/\[id\] | Var | /api/articles/like | /api/articles/save | Eksik | Web Share API |
| **Forum Başlık/Entry** | /api/forum/entry | Eksik | /api/forum/\[id\] | Var (Yanıt) | /api/forum/vote | /api/forum/save | /api/reports | Kısmi Link Kopyala |
| **Video İçerik** | /api/upload | Eksik | Kısmi | Var | Var | Eksik | Eksik | Kısmi |
| **Proje Güncellemesi** | /api/projects/.. | Var | Var | Var | Var | Eksik | Eksik | Eksik |
| **Kulüp İlanı/Duyuru** | /api/clubs/.. | Var | Var | Var | Kısıtlı | Eksik | Eksik | Eksik |

#### **4.2 Mimarideki Çoklu Kaydetme (Bookmark) Çift Başlılığı**

* **Şu anki durum:** Sistemde src/app/api/posts/save, src/app/api/articles/save ve src/app/api/forum/save şeklinde 3 ayrı kaydetme uç noktası bulunurken, ayrıca genel bir src/app/api/collections/route.ts klasör yapısı inşa edilmiştir.  
* **Bu neye yol açıyor:** Veri tabanında saved\_posts, saved\_articles ve collection\_items tabloları arasında veri ayrışması (data divergence) oluşmakta; kullanıcının profilindeki "Kaydedilenler" sekmesinde bazı içerik türleri senkronize görüntülenememektedir.  
* **Ne yapılmalı:** Tüm kaydetme ve yer imi işlevleri, polymorphic bir bookmarks veya collections tablosu (entity\_type: 'post' | 'article' | 'forum\_entry', entity\_id) üzerinden tek bir /api/collections/items uç noktasında birleştirilmelidir.

### **5\. Kullanılabilirlik (UX) ve Arayüz Bulguları**

**K-01: Onboarding Sonrası 4 Temel Sütun Arasında Mod / Rol Belirsizliği \[CANLI SİTE DOĞRULAMASI\]**

* **Şu anki durum:** Yeni kayıt olan bir kullanıcı /onboarding tamamlanıp /kesfet sayfasına indiğinde; sosyal medya akışı, akademik makale platformu (DergiPark tarzı), Ekşi Sözlük formatlı forum ve kulüp yönetim paneli tek bir dikey hiyerarşide belirgin bir bağlam ayrımı olmadan sunulmaktadır.  
* **Bu neye yol açıyor:** Kullanıcı akışta gezinirken aniden katı editoryal süreç gerektiren makale yazarlığı veya sözlük formatlı başlık açma kuralıyla karşılaştığında kafa karışıklığı yaşamakta, platformun ana değer önerisini (value proposition) kavrayamadan siteden ayrılmaktadır.  
* **Ne yapılmalı:** Üst gezinme çubuğunda (Navbar) veya sol yan menüde 4 mod (Sosyal Kampüs, Akademi/Dergi, Forum/Sözlük, Kulüpler) net görsel ikonlar, etiketler ve renk kodlarıyla birbirinden bağımsız "çalışma alanları" (workspaces) olarak gruplanmalıdır.

**K-02: Makale Yazarlık Başvurusu ve Hata Bildirimi Sürecindeki Sessiz Çıkmazlar \[CANLI SİTE DOĞRULAMASI\]**

* **Şu anki durum:** Normal bir kullanıcı /yazi-editoru veya /yazar-paneli rotasına gittiğinde yetkisi yoksa doğrudan yönlendirilmekte veya boş bir yükleme ekranında (loading skeleton) takılı kalmaktadır.  
* **Bu neye yol açıyor:** Kullanıcı bir sistem hatası olduğunu zanneder; yazar olmak için ne yapması gerektiğine (başvuru adımları, kriterler) dair açıklayıcı bir "Yetki Gerekli / Yazar Ol" karşılama ekranı göremez.  
* **Ne yapılmalı:** Yetkisiz erişimlerde boş ekran yerine 403 Forbidden durumunu yakalayan şık bir bilgilendirme kartı gösterilmeli: "Makale yayınlayabilmek için Yazar Başvurusu yapmalısınız" CTA (Call-to-Action) butonu ile kullanıcı doğrudan başvuru formuna yönlendirilmelidir.

### **6\. Cihaz / Görünüm & Responsive Matrisi**

\+-------------------------------------------------------------------------------------------------------------+  
|                                    CİHAZ VE EKRAN UYUMLULUK MATRİSİ                                         |  
\+--------------------------+-----------------------+--------------------------+-------------------------------+  
| EKRAN / SAYFA            | DESKTOP (1440/1280px) | IPAD / TABLET (768/1024) | MOBİL (iOS Safari / Android)  |  
\+--------------------------+-----------------------+--------------------------+-------------------------------+  
| /kesfet (Ana Akış)       | Kusursuz 3 kolon      | Sağ yan panel gizlenir   | Alt nav bar safe-area taşması |  
| /forum/\[slug\] (Başlık)   | Yan yana başlık/entry | Kolon sıkışması (overflow| Entry yanıt kutusu klavye altı|  
| /makale/\[slug\] (Detay)   | Okuma modu dengeli    | Tipografi geniş kalıyor  | Resim taşması (max-w eksik)   |  
| Modal / Gönderi Oluştur  | Merkezlenmiş dialog   | Boyut orantılı           | Android geri tuşu sayfayı kap.|  
| /sozlesmeler/kvkk        | Okunabilir metin      | Standart akış            | Tablo yatayda ekrandan taşıyor|  
\+--------------------------+-----------------------+--------------------------+-------------------------------+

* **iOS Safari (iPhone) 100vh ve Safe-Area-Inset Sorunu:** Alt gezinme barı (BottomNav), iPhone'un altındaki dinamik home barı ile çakışmaktadır. pb-safe ve CSS env(safe-area-inset-bottom) tanımlamaları eksik olduğu için en alttaki butonlara dokunmak güçleşmektedir. Ayrıca height: 100vh kullanımı adres çubuğu daralıp genişlediğinde ekranın zıplamasına yol açtığından height: 100dvh ile güncellenmelidir.  
* **Android Chrome Modal & Geri Tuşu Etkileşimi:** Modal pencereler (gönderi oluşturma, yorum modalı) açıldığında history.pushState ile geçmişe sanal bir durum eklenmediği için kullanıcı telefonun fiziksel/jestsel "Geri" tuşuna bastığında modal kapanmak yerine bir önceki web sayfasına dönmekte ve yazdığı içerik kaybolmaktadır.  
* **Service Worker (public/sw.js) Önbellek Bayatlaması:** Dağıtımdaki yeni JavaScript derlemelerinden sonra Service Worker'ın bayat önbelleği (stale cache) agresif tutması sebebiyle kullanıcılara güncel API kontratları yerine eski arayüz bileşenleri servis edilmekte, bu da istemci tarafı çalışma zamanı (runtime) hatalarına yol açmaktadır.

### **7\. Öncelikli Yol Haritası**

\+----------------------------------------------------------------------------------------------------+  
|                                    4 AŞAMALI GELİŞTİRME PLANI                                      |  
\+--------------------------+------------------------------------+------------------------------------+  
| FAZ                      | ODAK NOKTALARI                     | TAHMİNİ EFOR & ETKİ                |  
\+--------------------------+------------------------------------+------------------------------------+  
| FAZ 1 (0-2 Hafta)        | \* RLS Aktifleştirme & IDOR Kapatma | 3 Gün Geliştirme                   |  
| ACİL GÜVENLİK & YASAL    | \* Rate Limit Fail-Closed & Atomic  | Yüksek Güvenlik / Sıfır Ceza       |  
|                          | \* AdSense Öncesi Çerez İzni        |                                    |  
|                          | \* KVKK / Metin Düzenleme (Veri Sor)|                                    |  
\+--------------------------+------------------------------------+------------------------------------+  
| FAZ 2 (2-4 Hafta)        | \* requestedFolder Beyaz Liste      | 4 Gün Geliştirme                   |  
| YETKİ & SAHİPLİK         | \* Firebase Token Ban İptali        | Yüksek Stabilite                   |  
|                          | \* Dinamik CSP Nonce Entegrasyonu   |                                    |  
\+--------------------------+------------------------------------+------------------------------------+  
| FAZ 3 (4-8 Hafta)        | \* 4 Sütun CRUD Eşitleme Matrisi    | 1.5 Hafta Geliştirme               |  
| MİMARİ & TUTARLILIK      | \* Tekil /api/collections Mimarisi  | Orta Efor / Yüksek UX Memnuniyeti  |  
|                          | \* 5651 Uyar-Kaldır & Loglama       |                                    |  
\+--------------------------+------------------------------------+------------------------------------+  
| FAZ 4 (8-12 Hafta)       | \* iOS 100dvh / pb-safe Düzeltmesi  | 1 Hafta Geliştirme                 |  
| MOBİL / UX & PERFORMANS  | \* Android Geri Tuşu Modal Desteği  | Yüksek Mobil Dönüşüm               |  
|                          | \* Service Worker Önbellek Yenileme |                                    |  
\+--------------------------+------------------------------------+------------------------------------+

Bu yol haritası uygulandığında ideora, üniversite ölçeğindeki bir öğrenci inisiyatifinden kurumsal, mevzuata tam uyumlu, sızma testlerine dayanıklı ve ulusal ölçekte ölçeklenebilir for-profit bir süper uygulamaya dönüştürülmüş olacaktır.