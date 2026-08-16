# IDEORA Güvenlik Denetimi — Bölüm 1

**Denetim türü:** Statik kaynak kodu incelemesi ve istenen grep taramaları  
**Kapsam:** `sanitize.ts`, upload route'u, rate-limit yardımcı kodu, middleware, `next.config.js`, moderasyon yardımcıları, `src/app/api/admin/**` altındaki tüm route'lar ve istenen grep desenleri.  
**Güven seviyesi:** Aşağıdaki kod bulguları **[KOD DOĞRULAMASI]** etiketlidir; belirtilen satırlar arşivden çıkarılan mevcut kaynakta doğrudan okunmuştur. Canlı sisteme istek gönderilmemiş, gerçek dosya yükleme testi yapılmamıştır.

## 1. Yönetici özeti

İncelemede en yüksek öncelikli riskler; **SVG içeriğinin script içerebilecek şekilde yalnızca başlık metniyle doğrulanması**, upload isteğinde `folder` değerinin çağıran iş bağlamına bağlanmaması, moderasyon ve rate-limit hatalarının **fail-open** olması, rate-limit uygulama kodunun mevcut SQL şemasıyla görünür biçimde uyuşmaması, ban sonrasında Firebase token iptal/revocation yapılmaması ve service-role Supabase istemcisinin RLS'i bypass ederek API katmanını tek erişim sınırı haline getirmesidir.

Admin route'larının tamamında bearer token doğrulaması ve DB üzerinden rol kontrolü görülmektedir. Bununla birlikte admin işlemleri service-role istemcisiyle yürütülmektedir; dolayısıyla herhangi bir route'ta yapılacak tek bir eksik sahiplik/rol kontrolü DB katmanında ikinci bir savunma tarafından engellenmeyecektir. Ayrıca `admin/applications` içinde `editor` rolüne başvuruyu onaylama ve seçilebilir `admin` rolü verme yetkisi bulunmaktadır; bu, editor için en az ayrıcalık ilkesine aykırı bir yetki genişlemesi olabilir.

| Öncelik | Bulgu | Etkilenen alan | Güven |
|---|---|---|---|
| Kritik | SVG script/polyglot içeriği sanitize edilmeden public R2'ye yazılabiliyor | Upload | [KOD DOĞRULAMASI] |
| Yüksek | `folder` parametresi kullanıcı bağlamına bağlanmıyor | Upload/R2 | [KOD DOĞRULAMASI] |
| Yüksek | Rate-limit DB hatalarında ve insert hatalarında fail-open | Rate limit | [KOD DOĞRULAMASI] |
| Yüksek | Rate-limit count-then-insert yarış durumu | Rate limit | [KOD DOĞRULAMASI] |
| Yüksek | Rate-limit kodu şemadaki `key/count/reset_at` yerine `identifier` kullanıyor | Rate limit/DoS | [KOD DOĞRULAMASI] |
| Yüksek | Moderasyon modeli/API hatalarında içerik güvenli kabul ediliyor | Upload/moderation | [KOD DOĞRULAMASI] |
| Yüksek | Ban sonrası Firebase ID token'ı revoke edilmiyor; hassas route'lar genel olarak status kontrolü yapmıyor | Auth/ban | [KOD DOĞRULAMASI] |
| Yüksek | CSP `unsafe-inline` ve `unsafe-eval` içeriyor | XSS savunması | [KOD DOĞRULAMASI] |
| Yüksek | `supabaseAdmin` service-role ile RLS bypass ediliyor | Tüm API erişim sınırı | [KOD DOĞRULAMASI] |
| Orta/Yüksek | Mermaid `securityLevel: 'loose'` ve doğrudan `dangerouslySetInnerHTML` | Editör XSS | [KOD DOĞRULAMASI] |
| Orta | Admin editor yetkisiyle `admin` rolü verme akışı mümkün | Privilege escalation | [KOD DOĞRULAMASI] |

## 2. Ayrıntılı bulgular

### SEC-01 — SVG script injection ve polyglot dosya bypass'ı

**Etiket:** [KOD DOĞRULAMASI]  
**Önem:** Kritik  
**Dosya ve satırlar:** `ideora/src/app/api/upload/route.ts:46-55, 59-98, 101-126`.

**Mevcut durum.** Upload route'u dosya türünü önce istemcinin bildirdiği `file.type` üzerinden görüntü/video olarak sınıflandırıyor (`:46-47`). `file-type` sonucu varsa yalnızca bildirilen ve tespit edilen MIME türlerinin aynı veya aynı üst grupta olup olmadığına bakıyor (`:59-83`). `file-type` sonuç üretmezse SVG için buffer'ın ilk 500 byte'ında yalnızca `<svg` veya `<?xml` metninin bulunmasını yeterli kabul ediyor (`:84-92`). SVG gövdesi DOM/XML olarak parse edilmiyor, `DOMPurify` ile temizlenmiyor ve `<script>`, olay işleyicileri, harici kaynaklar, `foreignObject` veya benzeri aktif içerik reddedilmiyor. Ardından buffer, `file.type` MIME değeriyle R2'ye gönderiliyor (`:141-150`).

**Somut risk.** Saldırgan, başında geçerli `<svg` bulunan ve içinde `<script>`, `onload`, `href="javascript:..."` veya `foreignObject` barındıran bir SVG yükleyebilir. Bu dosya public R2/custom domain üzerinden doğrudan SVG olarak sunulursa, dosyayı üst seviye belge olarak açan veya uygulamada güvenilir görüntü kaynağı olarak kullanan bir kullanıcı bağlamında XSS'e dönüşebilir. Aynı zamanda gerçek bir resim imzası ve arkasına SVG/HTML/JavaScript eklenmiş polyglot veya parser farklılıklarından yararlanan dosyalar, mevcut “başlıkta SVG var mı” kontrolünü aşabilir. `file-type` sonucu bulunan non-SVG görüntülerde de yalnızca MIME üst grubu eşleştirmesi yapılması, belirli parser uyuşmazlıklarını tamamen ortadan kaldırmaz.

**Önerilen düzeltme.** En güvenli seçenek SVG yüklemeyi tamamen kapatmaktır. SVG iş gereksinimi varsa SVG'yi güvenilir bir XML parser ile parse edip aktif etiket ve nitelikleri allowlist dışı bırakın; `script`, `foreignObject`, tüm `on*` nitelikleri, `javascript:`/`data:` URI'leri ve harici kaynakları reddedin; mümkünse SVG'yi raster PNG/WebP'ye dönüştürüp yalnızca raster çıktıyı public yapın. MIME değerini istemciden almadan tespit edilen türden üretin, dosya uzantısını güvenilir sabit uzantıyla değiştirin ve R2'de `Content-Disposition: attachment` veya ayrı, izole bir media origin kullanın. Polyglot dayanıklılığı için dosya parser'ı ile yeniden encode/decode doğrulaması ve içerik boyutu/decompression sınırları eklenmelidir.

### SEC-02 — Upload `folder` parametresi çağıran bağlama bağlanmıyor

**Etiket:** [KOD DOĞRULAMASI]  
**Önem:** Yüksek  
**Dosyalar ve satırlar:** `ideora/src/app/api/upload/route.ts:38-40, 128-136`; `ideora/src/lib/storage/r2.ts:87-113`.

**Mevcut durum.** Route, form alanındaki `folder` değerini doğrudan alıyor (`upload/route.ts:38-40`). Allowlist yalnızca klasör adının izin verilen sabitlerden biri olup olmadığını denetliyor; örneğin `avatars`, `covers`, `clubs`, `projects`, `article` ve `posts` değerlerinin tümü kabul ediliyor (`:128-136`). R2 yardımcı fonksiyonu aldığı `folder` değerini doğrudan object key prefix'i yapıyor ve ilave kullanıcı, kaynak veya çağıran UI bağlamı kontrolü yapmıyor (`r2.ts:87-113`).

**Somut risk.** Herhangi bir authenticated kullanıcı, kendi çağırdığı bağlamdan bağımsız olarak başka bir ürün alanının klasörüne dosya yazabilir. Örneğin avatar yükleme akışında `folder=projects` veya `folder=article` göndererek isimlendirme, lifecycle, erişim politikası, moderasyon beklentisi veya cleanup kapsamı farklı bir alana veri sokabilir. Bu doğrudan path traversal değildir; allowlist traversal'ı sınırlıyor. Ancak **authorization/context confusion** olup tenant/nesne izolasyonunu ve dosya sahipliği varsayımlarını bozabilir.

**Önerilen düzeltme.** `folder`'ı istemcinin serbest seçtiği bir yetki parametresi olmaktan çıkarın. Route'ları işlevsel olarak ayırın veya server-side `uploadContext`/resource ID alın; bağlamı doğrulanmış token, hedef nesnenin sahipliği ve izinli klasör arasında eşleyin. R2 helper'ı da yalnızca güvenilir enum bağlamı kabul etmeli; kullanıcıdan gelen string'i hiç almamalıdır. Üretilen object key'e kullanıcı/nesne ID'si ve random UUID eklenmeli, overwrite ve cross-resource erişim için DB metadata kontrolü yapılmalıdır.

### SEC-03 — Rate limit DB hatasında fail-open; insert hatası da göz ardı ediliyor

**Etiket:** [KOD DOĞRULAMASI]  
**Önem:** Yüksek  
**Dosya ve satırlar:** `ideora/src/lib/rate-limit.ts:13-25, 33-46`.

**Mevcut durum.** Sayım sorgusu hata verirse fonksiyon `success: true` döndürüyor (`:21-24`). İstek kaydının insert işlemi hata verirse hata yalnızca loglanıyor (`:33-40`) ve fonksiyon yine başarılı cevap döndürüyor (`:42`). Genel exception catch'i de aynı şekilde `success: true` döndürüyor (`:43-46`). Bu yardımcı; OTP gönderme/doğrulama, reset linki, upload, AI özeti, article save/like ve admin e-posta gibi hassas rotalarda kullanılıyor; örnek çağrılar grep sonucunda `src/app/api/auth/send-code/route.ts:9`, `auth/verify-code/route.ts:8,26`, `upload/route.ts:30`, `admin/email/route.ts:16` ve diğerlerinde görülüyor.

**Somut risk.** Veritabanı erişim sorunu, şema uyuşmazlığı, bağlantı havuzu tükenmesi veya saldırganın tekrarlı hatalı girdilerle DB sorgularını bozması halinde koruma sessizce devre dışı kalabilir. OTP spam/brute-force, sınırsız upload ve toplu e-posta/AI maliyet tüketimi mümkün hale gelir. Insert hatasının başarı sayılması, sistemin limit uyguladığını sanmasına rağmen hiç sayaç yazmamasına da yol açar.

**Önerilen düzeltme.** Güvenlik kritik endpoint'lerde fail-closed davranın: rate-limit altyapısı erişilemiyorsa 503 veya 429 dönün ve isteği işleme almayın. Kullanıcı deneyimi için yalnızca düşük etkili, açıkça sınıflandırılmış endpoint'lerde kontrollü fallback kullanılabilir. Insert hatası başarı kabul edilmemeli; gözlemlenebilir alarm/metric eklenmelidir. Doğrudan IP güvenine dayanmamak için proxy'nin doğrulanmış client-IP mekanizması ve UID+IP kombinasyonu kullanılmalıdır.

### SEC-04 — Rate limit count-then-insert yarış durumu

**Etiket:** [KOD DOĞRULAMASI]  
**Önem:** Yüksek  
**Dosya ve satırlar:** `ideora/src/lib/rate-limit.ts:14-19, 27-42`.

**Mevcut durum.** Fonksiyon önce mevcut satır sayısını okuyor (`:14-19`), limit karşılaştırması yapıyor (`:27-31`), sonra ayrı bir insert gerçekleştiriyor (`:33-36`). Bu iki işlem transaction, row lock veya atomik SQL fonksiyonu içinde değil.

**Somut risk.** Aynı identifier için eşzamanlı N istek, insert'ler gerçekleşmeden önce aynı düşük `currentCount` değerini okuyabilir ve hepsi limit kontrolünü geçebilir. Böylece OTP doğrulama, upload veya e-posta gibi endpoint'lerde pencere başına ilan edilen limitin üzerinde burst oluşur. Bu rapor statik incelemedir; canlı eşzamanlı yük testi çalıştırılmamıştır, ancak yarış koşulu kod akışından doğrudan görülmektedir.

**Önerilen düzeltme.** PostgreSQL'de `INSERT ... ON CONFLICT ... DO UPDATE` kullanan atomik sayaç ve `reset_at` tabanlı tek RPC fonksiyonu yazın; fonksiyon yeni sayıyı ve izin kararını tek transaction'da döndürsün. Alternatif olarak identifier üzerinde advisory lock/row lock kullanın. Sayaç tablosunda tek satır/identifier modeli, doğru unique constraint ve purge/TTL mekanizması tanımlanmalıdır.

### SEC-05 — Rate-limit uygulaması mevcut şemayla uyuşmuyor

**Etiket:** [KOD DOĞRULAMASI]  
**Önem:** Kritik  
**Dosyalar ve satırlar:** `ideora/src/lib/rate-limit.ts:15-19, 34-36`; `ideora/supabase/schema_full.sql:519-525`.

**Mevcut durum.** Uygulama `rate_limits` tablosunda `identifier` alanına göre sayım yapıyor ve `{ identifier, created_at }` insert ediyor (`rate-limit.ts:15-19,34-36`). Konsolide SQL şemasında ise tablo `key`, `count`, `reset_at`, `created_at` alanlarıyla tanımlı; `identifier` alanı bulunmuyor (`schema_full.sql:519-525`).

**Somut risk.** Bu SQL şeması production veritabanında da geçerliyse select ve insert hatası oluşur. Select hatası doğrudan SEC-03'teki fail-open yoluna gider; insert hatası da yok sayılır. Sonuç, pratikte rate limit'in sürekli devre dışı kalması ve güvenlik/maliyet kontrollü endpoint'lerin sınırsız kullanılabilmesidir. Arşivde farklı, uygulanmış bir migration bu şemayı düzeltmiş olabilir; bu denetimde böyle bir migration bulunmadı. Production şeması ayrıca doğrulanmalıdır.

**Önerilen düzeltme.** Tek bir canonical migration belirleyin. Ya kodu `key/count/reset_at` atomik sayaç modeline taşıyın ya da tabloyu `identifier` modeliyle yeniden migration edin; her iki durumda da unique/index constraint'leri, RPC testleri ve CI schema-drift kontrolü ekleyin. Deployment sonrası health check, tablo kolonlarını ve rate-limit RPC'sini doğrulamalıdır.

### SEC-06 — Moderasyon hata durumlarında fail-open

**Etiket:** [KOD DOĞRULAMASI]  
**Önem:** Yüksek  
**Dosyalar ve satırlar:** `ideora/src/lib/moderation/nsfw-checker-server.ts:157-168, 233-244, 350-365`; `ideora/src/app/api/upload/route.ts:101-126`.

**Mevcut durum.** NSFW modelinin yüklenmesi başarısız olursa `classifyImageServer` `isSafe: true` döndürüyor (`nsfw-checker-server.ts:159-168`). Görsel tensor/model taraması veya Gemini katmanı genel hata verirse yine `isSafe: true` döndürülüyor (`:233-244`); Gemini API anahtarı yoksa da kontrol zararsız geçiliyor (`:91-95`), Gemini hatasında güvenli sonuç veriliyor (`:136-140`). Video sınıflandırmasının genel catch'i de `isSafe: true` döndürüyor (`:350-355`). Upload route'u bu sonucu güvenilir kabul ediyor ve yalnızca `!moderation.isSafe` durumunda reddediyor (`upload/route.ts:101-126`).

**Somut risk.** Model dosyası, TensorFlow decode işlemi, FFmpeg veya dış model API'si erişilemez olduğunda uygunsuz/şiddet içeren içerik moderasyondan geçip depolanabilir. Bu durum özellikle saldırganın çok sayıda bozuk/özel hazırlanmış dosyayla classifier'ı hata yoluna zorlaması halinde upload kontrolünü etkisizleştirebilir.

**Önerilen düzeltme.** Moderasyon sonucunu üç durumlu yapıya çevirin: `safe`, `unsafe`, `unavailable/error`. `error` durumunda public storage'a yazmayın; karantina alanına alın veya 503 dönün. Model/API bağımlılıkları için circuit breaker, timeout, retry sınırı ve sağlık metriği ekleyin. Video için en az bir kare taranamıyorsa güvenli sonucuna dönmek yerine başarısız kabul edin; `scannedFramesCount === 0` açıkça reddedilmelidir.

### SEC-07 — Ban/suspend sonrası token geçerliliği ve API status enforcement

**Etiket:** [KOD DOĞRULAMASI]  
**Önem:** Yüksek  
**Dosyalar ve satırlar:** `ideora/src/app/api/admin/users/ban/route.ts:85-100`; `ideora/src/lib/firebase/admin.ts:77-79`; `ideora/src/app/api/upload/route.ts:22-30`.

**Mevcut durum.** Ban route'u yalnızca Supabase `users` satırında `status`, `account_status`, süre ve ban metadata alanlarını güncelliyor (`ban/route.ts:85-100`). Firebase doğrulama yardımcı fonksiyonu yalnızca `verifyIdToken(token)` çağrısı yapıyor (`firebase/admin.ts:77-79`); revoke edilmiş token kontrolü veya ban sonrası Firebase session/token revoke akışı görünmüyor. Upload route'u token UID'sini alıp rate limit anahtarı olarak kullanıyor, ancak kullanıcı status/account_status sorgusu yapmıyor (`upload/route.ts:22-30`). Çapraz kontrolde API altında status alanlarının genel bir server-side guard olarak yaygın kullanılmadığı görüldü; status kontrolü esas olarak `auth/me` akışında bulunuyor.

**Somut risk.** Ban anında zaten verilmiş ve süresi dolmamış Firebase ID token'ı kendi başına geçerli kalabilir. Banlı kullanıcı, status'u her hassas route'ta yeniden kontrol edilmiyorsa upload veya başka yazma işlemlerini sürdürebilir. UI'da hesabı kapatmak güvenlik enforcement'ı değildir; doğrudan API çağrısı bunu aşabilir. Ayrıca 7/30 günlük sürenin route bazında tutarlı değerlendirilmemesi, süre dolumu davranışında belirsizlik yaratır.

**Önerilen düzeltme.** Tüm authenticated API'ler için merkezi `requireActiveUser()`/`requireAuthContext()` yardımcı fonksiyonu kullanın; token UID'sini DB'de `status`, `account_status` ve geçerli `banned_until/suspended_until` ile atomik biçimde kontrol etsin. Kritik ban durumlarında Firebase `revokeRefreshTokens(uid)` çağrısı yapın; yine de ID token'ın kısa süreli cache/TTL etkisi nedeniyle DB status kontrolünü kaldırmayın. Test matrisi; ban öncesi token, ban sonrası aynı token, refresh token, süre dolumu ve unban senaryolarını kapsamalıdır.

### SEC-08 — CSP `unsafe-inline` ve `unsafe-eval` ile gevşetilmiş

**Etiket:** [KOD DOĞRULAMASI]  
**Önem:** Yüksek  
**Dosya ve satırlar:** `ideora/next.config.js:120-145`.

**Mevcut durum.** CSP'de `script-src` şu değerleri içeriyor: `'self' 'unsafe-inline' 'unsafe-eval'` ve birden fazla üçüncü taraf host (`next.config.js:120-123`). `style-src` de `'unsafe-inline'` içeriyor (`:123`).

**Somut risk.** `'unsafe-inline'`, bir XSS primitive'i elde edildiğinde inline script çalıştırılmasını engelleyen CSP katmanını büyük ölçüde etkisizleştirir. `'unsafe-eval'`, `eval`/`new Function` benzeri string-to-code çalıştırma yollarını CSP düzeyinde serbest bırakır. Geniş üçüncü taraf script allowlist'i, bu kaynaklardan birinin supply-chain veya içerik enjeksiyonu ile kötüye kullanılabilmesi halinde saldırı yüzeyini artırır. `object-src 'none'`, `base-uri 'self'` ve `frame-ancestors 'none'` olumlu savunmalardır; ancak bunlar script policy gevşekliğini telafi etmez.

**Önerilen düzeltme.** Nonce veya hash tabanlı CSP kullanıp `unsafe-inline` ve `unsafe-eval` kaldırın. Next.js inline script gereksinimlerini nonce ile karşılayın; üçüncü taraf script'leri yalnızca zorunlu hostlarla sınırlandırın ve mümkünse self-host/SRI kullanın. CSP Report-Only ile önce uyumluluk ölçümü yapıp sonra enforcement'a geçin. `style-src` için de nonce/hash ve gerekiyorsa daha dar inline istisnaları değerlendirin.

### SEC-09 — Service-role Supabase istemcisi RLS'i bypass ediyor

**Etiket:** [KOD DOĞRULAMASI]  
**Önem:** Yüksek  
**Dosyalar ve satırlar:** `ideora/src/lib/supabase/server.ts:4-31`; örnek admin kullanımları `ideora/src/app/api/admin/reports/route.ts:230-298`, `admin/users/ban/route.ts:85-100`; RLS şeması `ideora/supabase/schema_full.sql:549-626`.

**Mevcut durum.** Server helper, `SUPABASE_SERVICE_ROLE_KEY` ile `supabaseAdmin` istemcisi oluşturuyor ve yorumunda açıkça “Service Role Key ... Tüm RLS politikalarını bypass eder” deniyor (`server.ts:4-31`). SQL şemasında çok sayıda tablo için RLS etkinleştiriliyor (`schema_full.sql:549-590`) ve owner/admin benzeri politikalar tanımlanıyor (`:591-626`); ancak service-role istemcisi bu savunmaları API sorguları için uygulamıyor. Admin reports route'u içerik silme işlemlerini doğrudan service-role ile yürütüyor (`admin/reports/route.ts:247-298`).

**Somut risk.** RLS veritabanında mevcut olsa da bu API yolları için defense-in-depth değildir. Bir route'ta token, rol, sahiplik veya hedef ID doğrulaması atlanırsa service-role tüm satırlara erişebilir ve değiştirebilir. Özellikle silme işlemlerinde yanlış `content_type/content_id` eşleşmesi veya gelecekte eklenen bir admin endpoint'i, DB politikası tarafından engellenmeden kalıcı veri kaybına veya yetkisiz veri ifşasına yol açabilir.

**Önerilen düzeltme.** Kullanıcı adına yapılan işlemlerde anon/user-scoped Supabase client ve gerçek kullanıcı JWT'siyle RLS'i çalıştırın. Service-role'u yalnızca güvenilir, dar kapsamlı background/admin operasyonlarında izole edin. Admin operasyonları için Postgres RPC fonksiyonları; rol kontrolü, hedef kayıt türü, audit log ve transaction'ı DB içinde birlikte uygulamalıdır. Service-role erişimi için secret rotation, ayrı module boundary ve static import lint kuralı eklenmelidir.

### SEC-10 — Admin route'larında editör yetkisinin rol yükseltmeye dönüşebilmesi

**Etiket:** [KOD DOĞRULAMASI]  
**Önem:** Yüksek  
**Dosya ve satırlar:** `ideora/src/app/api/admin/applications/route.ts:67-97, 101-137`.

**Mevcut durum.** Applications GET ve POST akışları çağıranı `admin` veya `editor` olarak kabul ediyor (`:17-26` ve `:79-88`). POST gövdesindeki `role` değeri `author`, `editor` veya `admin` allowlist'inden seçilebiliyor (`:90-98`) ve onay sonrası başvuran kullanıcının rolü service-role ile doğrudan güncelleniyor (`:128-137`).

**Somut risk.** Editor rolündeki bir kullanıcı, başvuru onaylama endpoint'ini kullanarak bir hesabı `admin` rolüne yükseltebilir. Bu, editor için beklenen içerik moderasyonu yetkisinden tam yönetici yetkisine geçiş ve kalıcı privilege escalation doğurur. Sonraki admin route'ları bu yeni admin hesabına izin verdiği için etki alanı büyür.

**Önerilen düzeltme.** `admin` rolü verme işlemini yalnızca mevcut admin için, tercihen iki kişili onay veya ayrı güvenli role-management endpoint'i ile sınırlandırın. Applications POST için editor'ün izinli hedef rolü yalnızca `author` olmalı; `admin` ve `editor` ataması ayrı policy ile korunmalıdır. DB tarafında role transition constraint/RPC, audit log, eski-yeni rol ve çağıran UID kaydı eklenmelidir.

## 3. İstenen grep sonuçları ve değerlendirme

### 3.1 `dangerouslySetInnerHTML`

Aşağıdaki bulgular grep ile doğrudan doğrulanmıştır. JSON-LD satırlarında `JSON.stringify` kullanılması, statik sabitler için genellikle veri akışını sınırlar; ancak kullanıcı kontrollü metin JSON içine giriyorsa HTML script bağlamında `<`/`</script>` karakterleri ayrıca escape edilmelidir. Bu nedenle aşağıdaki JSON-LD satırları **otomatik olarak güvenli kabul edilmemeli**, her route'un veri kaynağı ayrıca doğrulanmalıdır.

| Dosya | Satır | Mevcut durum ve risk | Önerilen düzeltme |
|---|---:|---|---|
| `ideora/src/components/editor/nodes/MermaidNodeView.tsx` | 320 | `svgContent` doğrudan DOM'a basılıyor; Mermaid ayrıca `securityLevel: 'loose'` ile kullanılıyor. Kullanıcı girdisi ve SVG aktif içeriği XSS yüzeyi oluşturabilir. | `securityLevel: 'strict'`, Mermaid girdisi allowlist/parse, üretilen SVG sanitize veya rasterize; mümkünse `dangerouslySetInnerHTML` kaldırılmalı. |
| `ideora/src/app/gonderi/[id]/page.tsx` | 117 | JSON-LD inline script sink'i; dinamik gönderi alanları script kapanış enjeksiyonuna karşı escape edilmemiş olabilir. | JSON-LD serializer ile `<`, `>`, `&`, U+2028/U+2029 escape edin; yalnızca güvenilir alanları geçirin. |
| `ideora/src/app/koleksiyon/[id]/page.tsx` | 136 | JSON-LD inline script sink'i; koleksiyon verisi dinamikse aynı risk. | Güvenli JSON-LD serializer ve schema doğrulaması kullanın. |
| `ideora/src/app/kulup/[slug]/page.tsx` | 87 | JSON-LD inline script sink'i; kulüp başlık/açıklamaları kullanıcı kontrollü olabilir. | HTML script bağlamına özel escaping uygulayın. |
| `ideora/src/app/layout.tsx` | 134 | Layout JSON-LD sink'i; global dinamik metadata içeriyorsa etkisi geniş olabilir. | Güvenli serializer; global veriyi allowlist edin. |
| `ideora/src/app/foragents/page.tsx` | 34 | JSON-LD inline script sink'i. | Güvenli serializer kullanın. |
| `ideora/src/app/forum/[topic-slug]/page.tsx` | 231 | Forum başlığı/slug gibi veriler JSON-LD'ye giriyorsa script bağlamı riski. | Escape ve input/schema doğrulaması. |
| `ideora/src/app/gizlilik-ve-kvkk/page.tsx` | 54 | JSON-LD inline script sink'i. | Statikse sabit tutun; dinamikse escape edin. |
| `ideora/src/app/ideora-nedir/page.tsx` | 33 | JSON-LD inline script sink'i. | Güvenli serializer. |
| `ideora/src/app/makale/[slug]/page.tsx` | 262 | JSON-LD sink'i. | Güvenli serializer. |
| `ideora/src/app/makale/[slug]/page.tsx` | 369 | İçerik `sanitizeHtml(renderArticleContent(article.content))` sonrasında basılıyor. Bu, görünen kod yolunda olumlu bir sanitization katmanıdır; sanitizer konfigürasyonu ayrıca aşağıda değerlendirilmiştir. | Sanitizer test suite'i ve Trusted Types/CSP nonce ile katmanlandırın. |
| `ideora/src/app/nasil-uye-olunur/page.tsx` | 45 | JSON-LD inline script sink'i. | Güvenli serializer. |
| `ideora/src/app/projeler/[id]/page.tsx` | 127 | JSON-LD sink'i; proje alanları dinamik olabilir. | Escape ve schema doğrulaması. |
| `ideora/src/app/sozlesmeler/page.tsx` | 50 | JSON-LD inline script sink'i. | Güvenli serializer. |
| `ideora/src/app/sozlesmeler/gizlilik-politikasi/page.tsx` | 25 | JSON-LD inline script sink'i. | Güvenli serializer. |
| `ideora/src/app/sozlesmeler/kullanici-sozlesmesi/page.tsx` | 25 | JSON-LD inline script sink'i. | Güvenli serializer. |
| `ideora/src/app/sozlesmeler/kvkk/page.tsx` | 31 | JSON-LD inline script sink'i. | Güvenli serializer. |
| `ideora/src/app/sss/page.tsx` | 255 | JSON-LD inline script sink'i. | Güvenli serializer. |
| `ideora/src/app/[username]/page.tsx` | 240 | Profil verisi JSON-LD'ye giriyorsa kullanıcı kontrollü script bağlamı riski. | Escape ve alan allowlist'i. |

### 3.2 `eval(`, `new Function(` ve `innerHTML =`

| Dosya | Satır | Mevcut durum ve risk | Önerilen düzeltme |
|---|---:|---|---|
| `ideora/src/components/editor/extensions/CollapsibleHeadingExtension.ts` | 163 | Statik sabit SVG markup'ı `btn.innerHTML` ile atanıyor; mevcut satırda kullanıcı verisi interpolasyonu görünmüyor. Risk, ileride aynı değere dinamik içerik eklenmesi ve CSP `unsafe-inline` gevşekliğiyle birleşmesidir. | `createElementNS`/DOM node oluşturma tercih edin; statik olduğu testle sabitlensin. |
| `ideora/src/components/editor/utils/exportToPdf.ts` | 123 | `printStyles.innerHTML` ile sabit CSS metni atanıyor; mevcut grep satırında kullanıcı verisi görünmüyor. | `textContent` veya stylesheet API kullanın; dinamik değer eklenmesini engelleyin. |

Grep sonucunda doğrudan `eval(` veya `new Function(` eşleşmesi bulunmamıştır. Buna rağmen CSP `unsafe-eval` bunların çalıştırılmasını politika seviyesinde serbest bırakmaktadır; SEC-08'deki düzeltme uygulanmalıdır.

### 3.3 `rateLimit(` çağrıları

| Route | Satır | Mevcut durum | Risk/değerlendirme |
|---|---:|---|---|
| `src/app/api/admin/email/route.ts` | 16 | 3/15 dk | Fail-open ve IP-only limit nedeniyle toplu e-posta abuse riski. |
| `src/app/api/articles/[id]/like/route.ts` | 21 | 20/1 dk | Atomik olmayan sayım; ayrıca kaynak sahipliği/ID kontrolü ayrıca incelenmelidir. |
| `src/app/api/auth/send-code/route.ts` | 9 | 5/10 dk | Rate-limit şema/fail-open sorunları OTP spam'a yol açabilir. |
| `src/app/api/auth/send-reset-link/route.ts` | 17 | 3/15 dk | Fail-open halinde reset e-postası abuse'u. |
| `src/app/api/auth/verify-code/route.ts` | 8, 26 | IP ve e-posta bazlı | Race condition ve DB hata yolları OTP brute-force riskini artırabilir. |
| `src/app/api/user/update/route.ts` | 20 | 5/1 dk | Limit mevcut, ancak fail-open ortak altyapı riskini taşır. |
| `src/app/api/ai-summary/route.ts` | 18 | 20/1 saat | AI maliyet tüketimi, fail-open durumunda sınırsızlaşabilir. |
| `src/app/api/article/save/route.ts` | 20 | 10/1 dk | Limit mevcut; atomiklik sorunu geçerlidir. |
| `src/app/api/upload/route.ts` | 30 | UID/IP anahtarlı 20/15 dk | SEC-01/02/06 ile birlikte değerlendirilmelidir. |
| `src/app/api/video/presign/route.ts` | 29 | UID/IP anahtarlı 20/15 dk | Presigned upload akışının kendi bağlam yetkisi ayrıca korunmalıdır. |

Grep sonuçlarında `comment`, `report` ve benzeri tüm API'lerde rate-limit bulunduğu doğrulanmamıştır. Bu nedenle “limit yoktur” iddiası route listesi tamamıyla açılmadan kesinleştirilmemiştir; mevcut bulgu, görünen çağrıların ortak rate-limit kusurlarından etkilendiğidir.

## 4. Sanitizer değerlendirmesi

**Dosya:** `ideora/src/lib/sanitize.ts:11-55, 61-73`.

`sanitizeHtml()` özel regex yerine `isomorphic-dompurify` kullanıyor ve etiket/nitelik allowlist'i tanımlıyor (`:11-55`). Bu, “custom regex sanitizer bypass” iddiasını desteklemez; mevcut kod daha olgun bir DOM sanitizer kullanmaktadır. Bununla birlikte allowlist'te genel `style`, `id`, `class` ve `title` nitelikleri vardır (`:32-41`); DOMPurify'nin URI/style güvenlik davranışı ve kullanılan kütüphane sürümü CI güvenlik testleriyle doğrulanmalıdır. `stripHtml()` ise regex ile etiket kaldırmaktadır (`:61-73`) ve güvenlik sanitizer'ı olarak kullanılmamalıdır; HTML parse etmek yerine yalnızca excerpt/ düz metin amacıyla kullanılmalıdır.

## 5. Admin route matrisi

| Route | Token doğrulama | Rol kontrolü | Kritik not |
|---|---|---|---|
| `src/app/api/admin/applications/route.ts` GET/POST | Var, satır 13-15 ve 75-77 | Var; admin/editor | Editor'ün `admin` rolü verebilmesi SEC-10. |
| `src/app/api/admin/email/route.ts` POST | Var, satır 24-31 | Var; yalnızca admin | Toplu e-posta service-role ile tüm e-postaları çekiyor; SEC-03 fail-open limiti de var. |
| `src/app/api/admin/reports/route.ts` GET/POST | Var, satır 12-29 ve 221-237 | Var; admin/editor | İçerik silme service-role ile, transaction/audit görünmüyor. |
| `src/app/api/admin/stats/route.ts` GET | Var, satır 12-28 | Var; admin/editor | Tüm istatistik sorguları service-role ile. |
| `src/app/api/admin/users/route.ts` GET/POST | Var, satır 8-22 ve 41-55 | Var; GET admin/editor, POST admin | Kullanıcı listesi hassas PII alanları içeriyor; endpoint rate-limit/audit görünmüyor. |
| `src/app/api/admin/users/ban/route.ts` POST | Var, satır 9-23 | Var; yalnızca admin | DB status güncelleniyor, token revoke/status enforcement yok; SEC-07. |

Bu dosyaların hepsinde temel auth+role kontrolü bulunduğu doğrulanmıştır. Ancak kontrolün service-role sorgusuyla yapılması ve işlem sorgularının ayrı, bağımsız bir authorization predicate içermemesi nedeniyle savunma katmanı API koduyla sınırlıdır.

## 6. Sonuç ve öncelikli düzeltme sırası

İlk sırada SVG kabulünü kapatın veya güvenli parse/rasterize pipeline'ına taşıyın; upload klasörünü server-side bağlama sabitleyin; rate-limit şemasını canonical migration ile düzeltip atomik RPC'ye geçin ve hata durumunda kritik endpoint'leri fail-closed yapın. İkinci sırada moderasyon hata durumlarını `unavailable` olarak ele alın, ban sonrası token revoke ile birlikte her authenticated route'ta merkezi status guard uygulayın ve CSP'den `unsafe-inline`/`unsafe-eval` kaldırın. Üçüncü sırada service-role kullanımını daraltın, admin role transition'larını ayırın, audit log/transaction ekleyin ve tüm JSON-LD sink'lerini güvenli serializer ile standardize edin.

> Bu raporda canlı site doğrulaması, gerçek ağ üzerinden upload denemesi, eşzamanlı yük testi veya production veritabanı bağlantısı yapılmamıştır. Bu testler yapılmadan “production'da kesin sömürüldü” sonucu çıkarılmamalıdır; ancak statik kod akışları belirtilen riskleri doğrudan göstermektedir.

## Referanslar

[1]: `ideora/src/app/api/upload/route.ts` — Upload route kaynak kodu  
[2]: `ideora/src/lib/rate-limit.ts` — Rate-limit yardımcı kodu  
[3]: `ideora/src/lib/moderation/nsfw-checker-server.ts` — Sunucu moderasyon kodu  
[4]: `ideora/src/lib/firebase/admin.ts` — Firebase token doğrulama yardımcısı  
[5]: `ideora/src/lib/supabase/server.ts` — Supabase service-role istemcisi  
[6]: `ideora/src/lib/storage/r2.ts` — R2 upload yardımcıları  
[7]: `ideora/src/app/api/admin/` — Admin API route'ları  
[8]: `ideora/next.config.js` — HTTP güvenlik header'ları ve CSP  
[9]: `ideora/src/lib/sanitize.ts` — HTML sanitizer ve düz metin çıkarıcı  
[10]: `ideora/supabase/schema_full.sql` — Veritabanı şeması, RLS ve rate-limit tablosu  
[11]: `ideora/ideora_grep_results.txt` — İstenen grep taramalarının kaydedilmiş sonuçları
