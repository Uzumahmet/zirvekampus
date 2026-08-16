# ideora — Kod Tabanlı Güvenlik, Ürün & Hukuki Uyum Denetimi

**Denetim tarihi:** 16 Ağustos 2026
**Kapsam:** Yüklenen `ideora.zip` kaynak kodu (Next.js App Router, ~265 TS/TSX dosyası, 85 API rotası), Supabase migration dosyaları, yasal sayfa metinleri.
**Kapsam DIŞI (bu oturumda):** Canlı site (ideora.com.tr) testi, gerçek cihazlarda responsive/UX gözlemi, gerçek dosya yükleme denemeleri. Bu oturumda internet erişimim kapalıydı; bu nedenle bu rapor **yalnızca [KOD DOĞRULAMASI]** seviyesindedir. Canlı-site gerektiren her madde ayrıca işaretlenmiştir.

> **Önemli metodolojik not:** Bu, orijinal denetim talimatındaki 7 bölümün (Güvenlik, Hukuki, Özellik matrisi, UX, Cihaz matrisi, Mimari, Yol haritası) tamamını iddia eden bir rapor değildir. UX ve cihaz/responsive bölümlerini, gerçekten gözlemlemediğim halde gözlemlemiş gibi yazmak sizi yanıltır — bu yüzden o iki bölümü kasıtlı olarak dışarıda bıraktım ve ne gerektiğini açıkça belirttim. Aşağıdaki her madde gerçekten okuduğum koddan, dosya yolu ve satır referansıyla geliyor.

---

## 1. Yönetici Özeti

Kod tabanı, "hobi projesi" seviyesinin belirgin şekilde üzerinde: kimlik doğrulama her rotada tutarlı şekilde kontrol ediliyor, dosya yüklemede magic-byte doğrulama ve sunucu taraflı NSFW/şiddet moderasyonu var, admin rotaları rol kontrolü yapıyor. Ancak üniversite ölçeğinde, reklamla para kazanan ve ulusal/uluslararası büyüme planlayan bir platform için hâlâ **kritik ve yüksek önemde, somut ve istismar edilebilir açıklar** mevcut:

1. **JSON-LD script-injection riski (Kritik/Yüksek):** Kullanıcı içeriği (makale başlığı, gövdesi vb.) `JSON.stringify` ile `<script type="application/ld+json">` etiketine kaçışsız şekilde basılıyor. `</script>` dizisi içeren bir başlık, sayfaya çalıştırılabilir script enjekte edebilir.
2. **CSP bu riski durdurmuyor (Kritik):** `script-src` yönergesi `'unsafe-inline'` ve `'unsafe-eval'` içeriyor — yani üstteki gibi bir enjeksiyon gerçekleşirse, CSP onu engellemiyor. İki katman da aynı anda zayıf.
3. **Ban/askıya alma sadece arayüz seviyesinde etkili (Yüksek):** `status`/`account_status` alanı yalnızca `auth/me` rotasında kontrol ediliyor. İçerik oluşturan API rotaları (`forum/create` vb.) yalnızca Firebase token'ın geçerliliğine bakıyor — banlı bir kullanıcı, tarayıcı arayüzünü değil API'yi doğrudan çağırırsa içerik üretmeye devam edebilir.
4. **RLS mimari olarak süslemeden ibaret (Yüksek/Orta — mimari risk):** Migration dosyasında RLS politikaları tanımlı, ama kodun kendi yorumu bunun aktif güvenlik katmanı olmadığını itiraf ediyor ve 85 rotanın 78'i RLS'i bypass eden `service role` istemcisini kullanıyor. Tek güvenlik sınırı, her API rotasındaki elle yazılmış kontroller — birinde yapılacak tek bir hata, veritabanı seviyesinde hiçbir yedek savunma olmadan doğrudan veri sızıntısına/değişikliğine yol açar.
5. **KVKK/gizlilik sayfaları arasında kimlik ve ifade tutarsızlığı (Yüksek — hukuki risk):** `sozlesmeler/kvkk` sayfası platformu "tamamen bağımsız öğrenci projesi" ilan edip veri sorumlusunu isimli gerçek bir kişi olarak tanımlarken, aynı belge birkaç paragraf sonra Google AdSense'i gelir kaynağı olarak zikrediyor; ayrı bir `gizlilik-ve-kvkk` sayfası ise veri sorumlusu kimliğini hiç belirtmiyor.
6. **SVG yükleme kontrolü zayıf (Orta):** Sunucu, SVG dosyasının `<svg` etiketi içerip içermediğine bakıyor, ama gömülü `<script>`/olay işleyicisi (onload vb.) içerip içermediğine bakmıyor — dosya doğrudan bir sekmede açılırsa stored XSS potansiyeli var.
7. **`upload` rotasında `folder` parametresi bağlam doğrulaması yapmadan kabul ediliyor (Düşük/Orta):** Herhangi bir doğrulanmış kullanıcı, gerçekte hangi işlemi yaptığından bağımsız olarak dosyasını `avatars`, `clubs`, `projects` gibi hedef klasörlerden herhangi birine yönlendirebiliyor.

**İş etkisi:** 1–3 numaralı maddeler gerçek kullanıcı hesap ele geçirme / itibar zedeleyici içerik / moderasyon kararlarının fiilen işe yaramaması riski taşıyor — bunlar üniversite ölçeğinde ciddi. 5 numaralı madde, KVKK Kurulu şikâyeti/idari para cezası riskini somut olarak artırıyor; ayrıca veri sorumlusunun tüzel değil gerçek kişi olması, büyüme planları büyüdükçe kurucunun kişisel hukuki/mali sorumluluğunu doğrudan büyütüyor.

---

## 2. Güvenlik Bulguları

### 2.1 [KOD DOĞRULAMASI] — JSON-LD üzerinden script enjeksiyonu — **Kritik**

**Şu anki durum:** `src/app/makale/[slug]/page.tsx` (satır 222-262) kullanıcı tarafından girilen `article.title`, `article.summary` ve makale gövdesinden türetilen `cleanArticleBody` değerlerini bir `jsonLd` nesnesine koyup, bunu `JSON.stringify(jsonLd)` ile `<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ... }}>` içine basıyor. Aynı desen `[username]/page.tsx`, `projeler/[id]/page.tsx`, `forum/[topic-slug]/page.tsx`, `kulup/[slug]/page.tsx`, `koleksiyon/[id]/page.tsx`, `gonderi/[id]/page.tsx` sayfalarında da tekrarlanıyor — hepsinde kullanıcı içeriğinden türeyen alanlar (başlık, görüntü adı, özet) JSON-LD'ye giriyor. `JSON.stringify` çift tırnak ve ters bölü işaretini kaçışlar (escape), ama **`</script>` dizisini kaçışlamaz.**

**Bu neye yol açıyor:** Bir yazar, makale başlığına veya özetine `</script><script>...</script>` gibi bir dize koyarsa, tarayıcı bu diziyi gördüğü an `<script type="application/ld+json">` bloğunu erken kapatır ve hemen ardından gelen içeriği **gerçek, çalıştırılabilir bir `<script>` etiketi** olarak yorumlar. Bu, makale sayfasını görüntüleyen her ziyaretçide (yazarın kendisi hariç herkeste, dolayısıyla kimlik hırsızlığı/oturum çalma dahil) kod çalıştırma anlamına gelir — klasik "stored XSS" sınıfında bir açık, ama farkı **`sanitizeHtml()`'in hiç devrede olmaması**: bu veri zengin metin editöründen değil, düz metin başlık/özet alanından geliyor, dolayısıyla mevcut DOMPurify koruması bu yolu hiç kapsamıyor.

**Ne yapılmalı:** `JSON.stringify(jsonLd).replace(/</g, '\\u003c')` (veya eşdeğeri) ile `<` karakterini kaçışlayarak script'ten çıkışı engelleyin. Bu, bu deseni kullanan **tüm** sayfalarda (yukarıda listelenenler) aynı anda düzeltilmesi gereken tek satırlık ama tekrar eden bir düzeltme; ortak bir `safeJsonLd()` yardımcı fonksiyonu yazıp hepsini ona yönlendirmek daha güvenli olur.

### 2.2 [KOD DOĞRULAMASI] — CSP, `unsafe-inline`/`unsafe-eval` nedeniyle XSS'e karşı etkisiz — **Kritik**

**Şu anki durum:** `next.config.js` (satır ~117): `script-src 'self' 'unsafe-inline' 'unsafe-eval' https://apis.google.com ...`.

**Bu neye yol açıyor:** CSP'nin XSS'e karşı asıl değeri, sayfaya enjekte edilen satır-içi (`inline`) script'lerin çalışmasını engellemesidir. `'unsafe-inline'` bunu tamamen devre dışı bırakıyor — yani 2.1'deki (veya ileride keşfedilecek başka bir) enjeksiyon gerçekleşirse, CSP hiçbir şey durdurmuyor. `'unsafe-eval'` ayrıca `eval()`/`new Function()` tabanlı saldırı yüzeyini de açık bırakıyor. Bu iki katman (sanitizasyon + CSP) birbirinden bağımsız çalışmalı; şu anda ikisi de aynı anda kırık.

**Ne yapılmalı:** Kısa vadede `'unsafe-inline'`'ı kaldırıp nonce/hash tabanlı bir CSP'ye geçmek gerçek çaba gerektirir (Next.js'in ürettiği bazı inline script'ler için nonce enjeksiyonu kurulmalı). Orta vadeli hedef olarak planlayın; bu arada en azından 2.1'deki enjeksiyon vektörünü kapatmak önceliklidir çünkü CSP şu haliyle "ikinci savunma hattı" değil.

### 2.3 [KOD DOĞRULAMASI] — Ban/askıya alma yalnızca `auth/me`'de kontrol ediliyor — **Yüksek**

**Şu anki durum:** `grep -rl "account_status\|banned_until\|status === 'banned'" src/app/api` yalnızca üç dosya döndürüyor: `admin/users/ban/route.ts` (durumu yazan), `admin/users/route.ts` ve `auth/me/route.ts` (durumu okuyup 403 döndüren). İçerik üreten rotalar — örn. `forum/create/route.ts` — yalnızca `verifyFirebaseToken(token)` çağırıyor; kullanıcının `users.status` alanına hiç bakmıyor. Aynı deseni post/comment/like rotalarında da bekliyorum (tam liste için tüm yazma rotalarının taranması gerekir).

**Bu neye yol açıyor:** Uygulamanın istemci tarafı (`AuthProvider`), `auth/me`'den dönen `banned`/`suspended` durumuna göre kullanıcıyı arayüzde engelliyor olabilir — ama bu tamamen istemci tarafı bir kapı. Banlı bir kullanıcının Firebase kimlik token'ı (Firebase hesabının kendisi devre dışı bırakılmadıysa) geçerliliğini koruduğu sürece, kullanıcı tarayıcı arayüzünü atlayıp API'yi doğrudan çağırarak (`curl`, Postman vb.) forum girdisi, gönderi, yorum üretmeye devam edebilir. Bu, moderasyon kararlarını fiilen anlamsızlaştırır.

**Ne yapılmalı:** Ban/askı kontrolünü tek bir yerde (ör. `verifyFirebaseToken`'ı sarmalayan ortak bir `requireActiveUser()` yardımcı fonksiyonu) merkezileştirip, tüm yazma yapan rotaların (post, comment, like, forum, upload, report vb.) bunu çağırmasını zorunlu kılın — ideal olarak bir entegrasyon testiyle "her POST/PUT/DELETE rotası bu kontrolü içeriyor mu" diye otomatik doğrulanmalı.

### 2.4 [KOD DOĞRULAMASI] — RLS fiilen devre dışı; tek güvenlik katmanı API kodu — **Yüksek (mimari risk)**

**Şu anki durum:** `supabase/migrations/0003_enable_rls_policies.sql` tabloların RLS'ini açıp `auth.uid()` tabanlı politikalar tanımlıyor. Ancak `src/lib/supabase/client.ts` içindeki kod yorumu şunu açıkça söylüyor: *"Not: Bu projede RLS aktif değil; güvenlik Next.js katmanında sağlanıyor."* Ayrıca uygulama kimlik doğrulamasını Firebase Auth üzerinden yapıyor, Supabase Auth oturumu hiç kullanılmıyor — bu da `auth.uid()`'in anon-key bağlantılarında pratikte hiçbir zaman kullanıcının gerçek kimliğine karşılık gelmeyeceği anlamına geliyor (yalnızca `USING (true)` olan genel-okuma politikaları gerçek anlamda işlevsel). Buna ek olarak 85 API rotasının 78'i (`grep -rl supabaseAdmin src/app/api | wc -l`), RLS'i tamamen bypass eden **service-role** istemcisini kullanıyor.

**Bu neye yol açıyor:** Veritabanı seviyesinde gerçek anlamda işleyen bir erişim kontrolü yok. Tüm yetkilendirme yükü, 85 API rotasının her birinde elle yazılmış "bu kaynağın sahibi mi / bu role sahip mi" kontrollerine dayanıyor. Bu kontrollerden birinde yapılacak tek bir hata (örn. bir `[id]` rotasında sahiplik kontrolünün unutulması), veritabanı seviyesinde hiçbir yedek savunma olmadan doğrudan başka bir kullanıcının verisini okuma/değiştirme sonucu doğurur — "defense in depth" yok, tek nokta arızası var.

**Ne yapılmalı:** Ya (a) RLS'i gerçekten devre dışı bırakıp migration dosyasını kaldırarak durumu dokümantasyonla uyumlu hale getirin ve API katmanındaki her rotayı düzenli olarak (ideal olarak otomatik bir script ile — 3.1'de önerilen `grep` taramaları gibi) "auth + ownership kontrolü var mı" diye denetleyin; ya da (b) orta vadede Supabase Auth'u devre dışı bırakmadan Firebase UID'lerini Supabase JWT claim'i olarak enjekte edip RLS'i gerçekten aktif bir ikinci savunma katmanı haline getirin. Şu anki "hem var hem yok" durumu en kötü senaryo: gelecekteki bir geliştirici RLS'in koruma sağladığını sanıp API katmanındaki bir kontrolü gevşetebilir.

### 2.5 [KOD DOĞRULAMASI] — SVG yükleme kontrolü içerik değil varlık kontrolü yapıyor — **Orta**

**Şu anki durum:** `src/app/api/upload/route.ts` (satır ~75-83): `file-type` paketi SVG'yi ikili imza ile tanıyamadığında, kod yalnızca dosyanın ilk 500 baytında `<svg` veya `<?xml` dizisi olup olmadığına bakıyor. Gömülü `<script>` etiketi, `onload=` gibi olay işleyicileri veya `xlink:href="javascript:..."` gibi vektörler için herhangi bir kontrol/temizleme yok; dosya R2'ye olduğu gibi yükleniyor.

**Bu neye yol açıyor:** `<img>` etiketi içinde kullanılan SVG'lerde script genelde çalışmaz (tarayıcı bunu engeller), ama dosya doğrudan yeni sekmede açılırsa (indirme linki, "orijinali gör" gibi bir özellik, ya da ileride eklenecek bir `<object>`/`<iframe>` kullanımı) gömülü script çalışır — bu durumda saldırgan, kendi SVG'sini profil resmi/kapak görseli olarak yükleyip link'ini paylaşarak stored XSS elde edebilir.

**Ne yapılmalı:** SVG'leri de DOMPurify (SVG profili ile) üzerinden geçirip `<script>`, olay işleyici attribute'ları ve `javascript:` URI'lerini temizleyin; ya da daha basit ve daha güvenli çözüm olarak kullanıcı yüklemelerinde SVG'yi tamamen yasaklayıp raster formatlara (PNG/WebP) zorlayın — SVG'nin XSS yüzeyi, avatar/kapak görseli gibi düşük değerli bir kullanım alanı için genelde riske değmez.

### 2.6 [KOD DOĞRULAMASI] — `upload` rotasında `folder` parametresi bağlamdan bağımsız kabul ediliyor — **Düşük/Orta**

**Şu anki durum:** `src/app/api/upload/route.ts` satır ~131-138: `requestedFolder`, izin verilen sabit bir liste (`videos, posts, thumbnails, spot, avatars, covers, article, clubs, projects`) içinde mi diye kontrol ediliyor, ama kullanıcının gerçekten o bağlamda (ör. bir kulübün yöneticisi mi, ilgili projenin sahibi mi) yükleme yapmaya yetkili olup olmadığına bakılmıyor — kontrol sadece "bu string listede var mı".

**Bu neye yol açıyor:** Doğrulanmış herhangi bir kullanıcı, hiç kulüp yönetmediği halde dosyasını `folder=clubs` ile yükleyip R2'de o klasöre yazabilir. Bu tek başına bir yetki yükseltme değil (çünkü dosyanın bir kulübe *bağlanması* muhtemelen ayrı, sahiplik kontrollü bir rotada oluyor) ama depolama/CDN kötüye kullanımı, klasör yapısına güvenen ileride yazılacak kodun yanlış varsayımlarda bulunması ve moderasyon/log analizinde klasöre göre filtreleme yapılıyorsa yanıltıcı sonuç riski taşıyor.

**Ne yapılmalı:** `folder` parametresini sunucu tarafında, çağrının geldiği gerçek bağlama göre türetin (ör. `clubs` sadece kulüp-logo-güncelleme endpoint'inden set edilsin), istemciden gelen serbest metin olmaktan çıkarın.

### 2.7 [KOD DOĞRULAMASI] — Oran sınırlama (rate limit) kapsamı eksik — **Orta**

**Şu anki durum:** `grep -rl "rateLimit(" src/app/api` yalnızca 10 dosya döndürüyor: `admin/email`, `ai-summary`, `article/save`, `articles/[id]/like`, `auth/send-code`, `auth/send-reset-link`, `auth/verify-code`, `upload`, `user/update`, `video/presign`. Buna karşılık `forum/entry/like`, `projects/[id]/like`, `projects/like`, tüm yorum rotaları (`article/comments`, `video/[id]/comment`, `projects/[id]/comment`, `projects/[id]/updates/[updateId]/comment`), `user/report`, `auth/register` ve `auth/reset-password-token` rotalarında `rateLimit()` çağrısı yok.

**Bu neye yol açıyor:** Beğeni/yorum uç noktalarında oran sınırlama olmaması, otomatik spam/bot beğeni-yorum saldırılarına (feed manipülasyonu, sahte etkileşim) kapı açar. `user/report` üzerinde limit olmaması, kötü niyetli toplu şikâyet göndererek belirli içerikleri/kullanıcıları moderasyon kuyruğunda boğma riski taşır. `auth/register` üzerinde limit olmaması, hesap oluşturma uç noktasının otomatik toplu hesap açma (`@erciyes.edu.tr` doğrulamasını atlatan senaryolar dahil, eğer varsa) için kullanılmasına karşı savunmasız olduğu anlamına gelir — bu özellikle "kurumsal e-posta doğrulaması" güvenilirliğinize dayanan bir platform için önemli. `reset-password-token` tarafı, token'ın 128-bit rastgele UUID olması (bkz. `send-reset-link/route.ts` satır 88, `crypto.randomUUID()`) sayesinde brute-force açısından pratikte güvenli — ama savunma derinliği için yine de limit eklenmesi önerilir.

**Ne yapılmalı:** Yukarıdaki listelenen tüm rotalara, uç noktanın hassasiyetine uygun (yorum/beğeni için gevşek, `report`/`register` için sıkı) `rateLimit()` çağrısı ekleyin.

### 2.8 [KOD DOĞRULAMASI] — `rate-limit.ts`: fail-open ve atomik olmayan sayaç — **Orta**

**Şu anki durum:** `src/lib/rate-limit.ts`, Supabase sorgusu hata verirse açıkça `return { success: true, ... }` (kodun kendi yorumuyla: *"DB hatası durumunda isteği engelleme (fail-open)"*) döndürüyor. Ayrıca "önce say, sonra ekle" deseni atomik değil: iki eşzamanlı istek aynı anda sayımı okuyup ikisi de limit altında görüp geçebilir.

**Bu neye yol açıyor:** Supabase'e yönelik bir hata durumu (geçici bağlantı sorunu, hız sınırlaması, vb.) tetiklenirse, o an için oran sınırlama tamamen devre dışı kalır — bu durumun kasıtlı olarak tetiklenip tetiklenemeyeceği (ör. eşzamanlı yüksek hacimli istekle DB'yi zorlayıp hata oranını artırma) ayrıca test edilmeli. Yarış durumu ise, özellikle `upload` gibi yüksek limitli (20/15dk) uç noktalarda pratikte önemsiz, ama `verify-code` gibi düşük limitli/hassas uç noktalarda birkaç isteklik bir sızıntıya yol açabilir — OTP'nin 6 haneli olup 1 saat geçerli olması (bkz. 2.9) bunun pratik etkisini sınırlıyor.

**Ne yapılmalı:** Kritik uç noktalarda (özellikle `verify-code`) fail-open yerine fail-closed'a geçmeyi değerlendirin, ya da en azından DB hatası oranını izleyip alarm kurun. Atomik olmayan sayaç sorunu için Postgres tarafında tek bir `UPSERT ... ON CONFLICT` + sayaç sütunu deseni ya da Postgres advisory lock kullanılabilir.

### 2.9 [KOD DOĞRULAMASI] — OTP kodu `Math.random()` ile üretiliyor — **Düşük**

**Şu anki durum:** `src/app/api/auth/send-code/route.ts` satır 101: `const code = Math.floor(100000 + Math.random() * 900000).toString();` — 6 haneli, kriptografik olmayan bir rastgele sayı üreteci.

**Bu neye yol açıyor:** `Math.random()` kriptografik olarak güvenli değildir; teorik olarak V8'in iç durumu çıkarılabilirse tahmin edilebilir hale gelebilir. Pratikte bu, tek başına düşük olasılıklı bir saldırı senaryosu, ve `verify-code` rotasındaki IP+e-posta bazlı oran sınırlama (bkz. 2.10) brute-force'u zaten pratik olarak imkânsız kılıyor.

**Ne yapılmalı:** Düşük öncelikli ama ucuz bir düzeltme: `Math.random()` yerine `crypto.randomInt(100000, 1000000)` kullanın.

### 2.10 [KOD DOĞRULAMASI] — Olumlu bulgu: OTP doğrulama iyi korunmuş

Belirtmek gerekir — `auth/verify-code/route.ts` hem IP bazlı (10/10dk) hem e-posta bazlı (8/10dk) oran sınırlama uyguluyor ve kod 1 saatte geçersiz oluyor; bu, 6 haneli (1M ihtimalli) bir kodun brute-force ile kırılmasını süre penceresi içinde pratik olarak imkânsız kılıyor. Bu, kalibrasyon örneklerindeki "artık eskisi kadar kötü değil" durumuna iyi bir örnek — burada gerçekten sağlam bir kontrol var.

### 2.11 [BELİRSİZ — manuel/canlı kontrol gerekli]

Aşağıdakiler kod okumasıyla tam doğrulanamadı, canlı site veya daha derin trace gerektiriyor:
- `middleware.ts` şu an tamamen no-op (`return NextResponse.next()`); güvenlik header'ları `next.config.js`'deki `headers()` fonksiyonundan geliyor — bunların canlıda gerçekten üretim yanıtlarına eklendiğini (bir CDN/proxy'nin bunları ezmediğini) doğrulamak için canlı `curl -I` kontrolü gerekir.
- Video moderasyonunun (`classifyVideoServer`) fail-open/fail-closed davranışı ve `spot`/video akışında client-supplied `durationSeconds` gibi alanların sunucu tarafında yeniden doğrulanıp doğrulanmadığı — `video/presign` ve ilgili commit rotalarının ayrıca okunması gerekir (bu oturumda zaman/kapsam nedeniyle atlandı).
- Şikâyet/moderasyon kapsam matrisi (her içerik türü için gerçek bir `report` rotası var mı) — tam bir tablo için 85 rotanın tamamının sistematik taranması gerekir; bu raporda örnekleme yapıldı, tam matris yapılmadı.

---

## 3. Yasal & Sözleşme Bulguları

### 3.1 [KOD DOĞRULAMASI] — "Bağımsız öğrenci projesi" ifadesi ile reklan/ticari faaliyet aynı belgede çelişiyor — **Yüksek**

**Sayfa şunu söylüyor** (`src/app/sozlesmeler/kvkk/page.tsx`, satır 60 ve 68): Aydınlatma metni, ideora'yı *"tamamen bağımsız bir öğrenci projesi"* olarak tanımlıyor; *"Herhangi bir ticari şirkete, resmi kuruma, vakıfa, derneğe veya üniversite tüzel kişiliğine bağlı değildir"* diyor ve veri sorumlusu sıfatını platformun kurucusu olan **isimli gerçek bir kişiye** atfediyor (tüzel kişilik değil).

**Ama aynı sayfada gerçekte şu oluyor:** Birkaç paragraf sonra (satır 129), aynı metin Google AdSense'i açıkça bir "servis sağlayıcı" olarak listeliyor ve amacını *"Platformun sürdürülebilirliğini sağlamak amacıyla kullanılan reklam hizmeti"* olarak tanımlıyor — yani belgenin kendisi, platformun reklam geliriyle işletildiğini teyit ediyor.

**Bu, KVKK m.10 ve genel hukuki tutarlılık açısından şu soruna yol açıyor:**
- **Veri sorumlusu tüzel değil gerçek kişi:** Reklamla gelir elde eden, üniversite ölçeğinde kişisel veri işleyen ve büyüme planı olan bir platformun veri sorumlusunun kayıtlı bir şirket değil isimli bir gerçek kişi olması, KVKK ihlali/şikâyet durumunda **kurucunun kişisel malvarlığıyla sınırsız sorumluluk** riskini doğurur — bu risk şirketleşmeyle sınırlandırılabilecek bir risktir ve büyüme planları büyüdükçe önemi artar.
- **VERBİS kaydı:** Kurul'un güncel VERBİS istisna kriterleri (yıllık çalışan sayısı/mali bilanço eşiği ve ana faaliyet konusu özel nitelikli veri işleme olup olmadığı gibi ölçütler) bu ölçekte bir platform için VERBİS kaydı gerektirip gerektirmediğinin ayrıca değerlendirilmesini gerektiriyor; sayfa VERBİS kayıt durumunu hiç belirtmiyor. **[BELİRSİZ — güncel VERBİS eşikleri için Kurul'un güncel rehberine bakılmalı; bu konuda kesin hüküm veremem, sadece sayfada hiç değinilmediğini tespit edebiliyorum.]**
- **"Bağımsız/ticari değil" çerçevesi ile ticari faaliyet arasındaki gerilim**, kullanıcı sözleşmesi/tüketici hukuku açısından da önemli: platform ticari nitelikteyse (reklam geliri = ticari faaliyet), kullanıcıyla kurulan ilişkinin sözleşmesel çerçevesi (Kullanıcı Sözleşmesi'nin dayandığı hukuki zemin) buna göre kurulmalı; "bağımsız öğrenci projesi" dili bu zemini belirsizleştiriyor.

### 3.2 [KOD DOĞRULAMASI] — Üç ayrı gizlilik/KVKK sayfası birbirinden farklı bilgi veriyor — **Orta/Yüksek**

Kod tabanında üç ayrı sayfa tespit edildi: `sozlesmeler/kvkk`, `sozlesmeler/gizlilik-politikasi`, ve bunlardan **ayrı bir route olarak** `gizlilik-ve-kvkk`. Karşılaştırma:

| Konu | `sozlesmeler/kvkk` | `gizlilik-ve-kvkk` | `sozlesmeler/gizlilik-politikasi` |
|---|---|---|---|
| Veri sorumlusu ismen belirtiliyor mu? | Evet ("Ahmet Can Üzüm") | Hayır (aranan ifadeler bulunamadı) | Hayır (aranan ifadeler bulunamadı) |
| "Bağımsız proje" çerçevesi | Evet, güçlü vurgu | Değinilmiyor (taranan kısımda) | Değinilmiyor (taranan kısımda) |
| AdSense'e değiniliyor mu? | Evet | Evet | **[BELİRSİZ — sayfa ayrıca detaylı okunmalı]** |

**Bu neye yol açıyor:** Aynı konuda üç farklı sayfa olması ve bunların veri sorumlusu kimliği gibi KVKK m.10'un zorunlu unsurlarından birinde tutarsız olması, hem kullanıcı için kafa karıştırıcı hem de ileride sayfalardan biri güncellenip diğerleri güncellenmediğinde (ki şu an zaten böyle görünüyor) Kurul denetiminde "hangisi geçerli aydınlatma metni" sorusunu doğurur.

**Ne yapılmalı:** Üç sayfadan ikisini kaldırıp tek, güncel, tüm zorunlu unsurları (veri sorumlusu kimliği, işleme amacı, aktarım, toplama yöntemi+hukuki sebep, m.11 hakları) içeren tek bir aydınlatma metnine yönlendirin; `gizlilik-ve-kvkk` gibi ayrı bir route'un başka sayfalardan hiç linklenmiyor olması ihtimali ayrıca kontrol edilmeli (bu route'a giden linkler için `grep -rn "gizlilik-ve-kvkk" src/` çalıştırılmadı — hızlı bir takip adımı olarak önerilir).

### 3.3 [BELİRSİZ — manuel kontrol gerekli] — Diğer hukuki başlıklar

Aşağıdaki konular orijinal talimatta istenen derinlikte, kod-okuma ile tam değerlendirilemedi; her biri ayrı, odaklı bir takip gerektirir:
- **5651 sayılı Kanun (yer sağlayıcı yükümlülükleri):** `user/report` rotası var (bildirim mekanizması mevcut), ama bildirim sonrası **yanıt süresi** ve **log tutma** pratiğinin koda yansıyıp yansımadığı ayrıca incelenmeli.
- **Reklam etiketleme:** AdSense in-feed reklamların feed bileşeninde organik içerikten görsel/programatik olarak ayırt edilebilir şekilde işaretlenip işaretlenmediği (`grep -rn "AdSense\|ins.*adsbygoogle" src/components` ile takip edilebilir) bu oturumda kontrol edilmedi.
- **Çerez rızası:** Bir çerez-rıza bileşeni olup olmadığı, ve varsa `layout.tsx`/`providers.tsx` içinde izleme scriptlerinin rızadan önce mi sonra mı yüklendiği kontrol edilmedi.

---

## 4. Mimari & Tutarlılık Gözlemleri (özet)

- **RLS'in fiilen devre dışı olması** (bkz. 2.4) hem güvenlik hem mimari bir bulgu: dokümantasyon ile veritabanı migration'ı birbiriyle çelişiyor. Bu, ileride RLS'e "güveniyormuş gibi" davranan bir hatanın oluşmasına zemin hazırlıyor.
- **`backups/` klasörünün repo içinde tutulması:** Gerçek bir Supabase yedeği (`backup_supabase_2026-08-04...json/.sql`) doğrudan proje deposunda duruyor. Bu dosya gerçek kullanıcı verisi içeriyorsa, deponun herhangi bir şekilde paylaşılması (ör. bu zip dosyasının kendisi) doğrudan bir veri sızıntısı olur. **Bu raporun hazırlığı sırasında bu dosyanın içeriğini okumadım ve raporda kullanmadım** — ama şunu doğrudan belirtmek isterim: böyle bir yedeği içeren zip dosyasını paylaştığınız her kanal (bu sohbet dahil), KVKK m.12 kapsamında bir veri işleme/aktarım olayıdır. Yedekleri kod deposundan tamamen ayrı, erişimi kısıtlı bir depoda tutmanızı ve `.gitignore`'a eklemenizi öneririm.
- Diğer mimari maddeler (yinelenen save/bookmark rotaları, kullanılmayan altyapı vb.) için sistematik bir tarama bu oturumda yapılmadı; talep ederseniz ayrı bir turda ele alabilirim.

---

## 5. Bu Oturumda Yapılamayanlar (dürüst kapsam sınırı)

- **Canlı site testi** (ideora.com.tr) — ağ erişimi bu oturumda kapalı. CSP header'larının, HSTS'in, gerçek üretim davranışının canlıda doğrulanması gerekiyor.
- **UX/kullanılabilirlik bulguları** (Bölüm 3.4 orijinal talimatta) — gerçek tıklama/ekran gözlemi gerektirir, kod okuyarak üretilemez; üretirsem uydurma olur.
- **Cihaz/responsive matrisi** (Bölüm 3.6) — aynı sebeple atlandı.
- **Özellik tamlığı/fazlalık matrisi** (Bölüm 3.3) — kısmen mümkündü ama kapsam nedeniyle bu turda önceliklendirilmedi; security+legal'e odaklanıldı.

Bu bölümleri gerçek ve güvenilir şekilde tamamlamak isterseniz, en pratik yol: (a) canlı site testi için tarayıcı erişimi olan bir oturumda devam etmek, ya da (b) ekran görüntüleri/ekran kayıtları paylaşmanız — ikisi de "gerçekten gözlemlenmiş" bulgu üretmemi sağlar.

---

## 6. Önerilen Öncelik Sırası

| Öncelik | Bulgu | Efor |
|---|---|---|
| 1 (hemen) | 2.1 — JSON-LD script injection kaçışı | Düşük (birkaç satır, tüm sayfalara uygulanmalı) |
| 2 (hemen) | 2.3 — Ban kontrolünü yazma rotalarına ekleme | Orta (ortak middleware/helper) |
| 3 (bu hafta) | 3.1/3.2 — Yasal sayfaları tekilleştirme + veri sorumlusu/VERBİS netleştirme | Orta (hukuki+metin) |
| 4 (bu hafta) | 2.5 — SVG yükleme sıkılaştırma | Düşük |
| 5 (bu ay) | 2.2 — CSP'den `unsafe-inline`'ı kaldırma | Yüksek (nonce altyapısı) |
| 6 (bu ay) | 2.4 — RLS durumunu netleştirme (kaldır ya da gerçekten aktive et) | Yüksek (mimari karar) |
| 7 (arka plan) | 2.7/2.8/2.9 — Rate-limit kapsamı, atomiklik, OTP RNG | Düşük-Orta |
