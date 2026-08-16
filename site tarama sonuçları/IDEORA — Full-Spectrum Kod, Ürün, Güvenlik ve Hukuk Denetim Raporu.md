# IDEORA — Full-Spectrum Kod, Ürün, Güvenlik ve Hukuk Denetim Raporu

**Denetim tarihi:** 16 Ağustos 2026  
**İncelenen kaynak:** `/mnt/data/ideora.zip` — mevcut kaynak kodu  
**Canlı site kontrolü:** `https://ideora.com.tr/`  
**Önemli metodoloji notu:** ZIP içindeki kod satır düzeyinde incelendi. Canlı site için web erişimiyle ana alan adı açıldı; ancak mevcut çalışma ortamında sayfa içi gerçek kullanıcı etkileşimi, cihaz emülasyonu ve form gönderimi yapılamadı. Bu nedenle aşağıdaki UX/cihaz/funnel bulgularında doğrulanamayan noktalar kesin bulgu gibi yazılmadı.

---

# 1. Yönetici Özeti

Mevcut kod tabanı, kaba anlamda “güvensiz öğrenci projesi” seviyesinde değil: `isomorphic-dompurify` tabanlı HTML sanitization, Firebase bearer-token doğrulaması, upload boyut sınırları, binary MIME kontrolü, sunucu tarafı medya moderasyonu, admin rol kontrolleri ve DB tabanlı rate-limit gibi ciddi güvenlik katmanları gerçekten mevcut. Buna karşın üretim ve ticari büyüme hedefi açısından bugün öncelikli üç alan var: **(1)** `/api/video` DELETE endpointinde kimlik doğrulama ve sahiplik kontrolü olmadan herhangi bir video ID'sinin silinebilmesi, **(2)** ban/suspend bilgisinin Firebase token doğrulamasına merkezi olarak bağlanmaması nedeniyle banlanmış hesabın mevcut token ile API'leri kullanmaya devam edebilmesi, **(3)** rate-limit mekanizmasının hem DB hatalarında fail-open çalışması hem de count→insert yarışına açık olması. Hukuk tarafında en önemli konu, KVKK sayfasının IDEORA'yı “tamamen bağımsız bir öğrenci projesi” ve “herhangi bir ticari şirkete bağlı olmayan” bir yapı olarak tanımlarken aynı metinde Google AdSense'i platformun sürdürülebilirliğini sağlayan reklam hizmeti olarak göstermesi; ayrıca Firebase/Google/Supabase/Cloudflare gibi alıcılara yurt dışı aktarımının hangi güncel KVKK m.9 mekanizmasıyla yapıldığına ilişkin somut açıklamanın bulunmaması. Çerez tarafında ise kullanıcı “Reddet” seçse dahi Firebase Analytics'in consent kontrolü olmadan başlatıldığı doğrudan kodda görülüyor. En acil güvenlik düzeltmesi video DELETE, ardından ban enforcement ve rate-limit mimarisi; en acil uyum düzeltmesi ise çerez/analytics consent akışı ile KVKK m.9/yurt dışı aktarım belgelerinin ürün gerçekliğiyle hizalanmasıdır.

---

# 2. Güvenlik Bulguları

## G-01 — Video silme endpointinde yetki kontrolü yok

**Önem:** Kritik  
**Doğrulama:** **[KOD DOĞRULAMASI]**  
**Konum:** `src/app/api/video/route.ts:145-165`

**Şu anki durum:**  
DELETE endpointi yalnızca URL'den `id` alıyor:

```ts
const videoId = searchParams.get('id');
```

Ardından `videos` tablosunda ID'yi arıyor:

```ts
const { data: video } = await supabase
  .from('videos')
  .select('*')
  .eq('id', videoId)
  .maybeSingle();
```

ve bulduğu videoyu doğrudan siliyor:

```ts
await extractAndDeleteR2Media(video);
await supabase.from('videos').delete().eq('id', videoId);
```

Bu endpoint içinde `Authorization` header doğrulaması, Firebase token doğrulaması veya `video.user_id === authenticatedUserId` sahiplik kontrolü yok.

**Bu neye yol açıyor:**  
Video UUID'si bilinen veya tahmin/ifşa edilmiş herhangi bir kayıt, kimlik doğrulanmadan silinebilir. Etki yalnızca veritabanı satırıyla sınırlı değil; `extractAndDeleteR2Media(video)` çağrısı nedeniyle bağlı R2 medya nesnesi de siliniyor. Bu klasik bir **IDOR / Broken Access Control** durumudur.

**Ne yapılmalı:**  
DELETE başında Firebase bearer token zorunlu hale getirilmeli; ardından DB sorgusu doğrudan sahiplik ile bağlanmalı:

```text
WHERE id = :videoId
  AND user_id = :authenticatedUid
```

Admin/moderator istisnası varsa ayrıca açık rol kontrolü yapılmalı. “Önce nesneyi getir, sonra sahipliği kontrol et” yerine mümkün olduğunca yetki DB sorgusunun bir parçası olmalı.

---

## G-02 — Ban/suspend sonrası Firebase token ile API erişimi devam edebiliyor

**Önem:** Yüksek  
**Doğrulama:** **[KOD DOĞRULAMASI]**  
**Konumlar:**  
`src/lib/firebase/admin.ts:70-79`  
`src/app/api/admin/users/ban/route.ts:89-91`  
`src/app/api/auth/me/route.ts:46-106`

**Şu anki durum:**  
Merkezi Firebase doğrulama fonksiyonu yalnızca Firebase ID tokenını doğruluyor:

```ts
export async function verifyFirebaseToken(token: string): Promise<DecodedIdToken> {
  return getAuth(adminApp).verifyIdToken(token);
}
```

Ban endpointi ise kullanıcı tablosuna durum yazıyor:

```ts
account_status: newStatus,
banned_until: bannedUntil,
suspended_until: bannedUntil,
```

Fakat API ağacındaki `account_status`, `banned_until`, `suspended_until` aramasında bunları merkezi olarak tekrar kontrol eden tek genel akış `auth/me` çıktı; diğer API'ler bu DB durumunu doğrudan kontrol etmiyor.

**Bu neye yol açıyor:**  
Firebase token kriptografik olarak hâlâ geçerliyse, banlanmış kullanıcı teorik olarak token kullanan API'lere erişmeyi sürdürebilir. UI tarafında hesap “banlı” gösterilse bile API sınırında gerçek bir enforcement yoksa hesap kısıtlaması fiilen yalnızca istemci davranışına indirgenir.

**Ne yapılmalı:**  
İki katmanlı bir model kurulmalı:

1. `verifyFirebaseToken()` sonrasında merkezi `assertActiveAccount(uid)` kontrolü.
2. Admin/sistem endpointleri için açık istisna listesi.

Ban, suspend ve aktiflik kontrolü API middleware/helper seviyesinde tek bir yerde uygulanmalı. Hassas işlemler için Firebase token revocation gerektiğinde ayrıca `verifyIdToken(token, true)` ve/veya sunucu tarafı session-status kontrolü değerlendirilmelidir.

---

## G-03 — Rate-limit DB hatasında fail-open

**Önem:** Yüksek  
**Doğrulama:** **[KOD DOĞRULAMASI]**  
**Konum:** `src/lib/rate-limit.ts:13-45`

**Şu anki durum:**  
Rate-limit sorgusu hata verdiğinde kod doğrudan başarı döndürüyor:

```ts
if (countError) {
  console.error('[RateLimit] Count error:', countError);
  return { success: true, remaining: limit };
}
```

Genel `catch` bloğu da aynı şekilde:

```ts
} catch (error) {
  console.error('[RateLimit] Unexpected error:', error);
  return { success: true, remaining: limit };
}
```

**Bu neye yol açıyor:**  
Rate-limitin dayandığı Supabase sorgusu çalışmazsa saldırgan hiçbir limit yokmuş gibi ilerleyebilir. Özellikle OTP gönderme/doğrulama, upload, reset ve spam üretilebilen endpointlerde güvenlik kontrolü DB kullanılabilirliğine bağımlı hale geliyor.

Bu, “DB geçici olarak bozulursa uygulama erişilebilir kalmaya devam etsin” tasarımı olarak anlaşılabilir; ancak güvenlik açısından fail-open davranıştır.

**Ne yapılmalı:**  
Endpoint önemine göre iki seviye oluşturulmalı:

- Kimlik, OTP, reset, upload, admin işlemleri: **fail-closed**.
- Düşük riskli analytics/UI işlemleri: kontrollü fallback.

Ayrıca limiter'ın kendisi için DB bağımlılığını azaltacak Redis/Upstash gibi atomik sayaç yaklaşımı değerlendirilmeli.

---

## G-04 — Rate-limit count→insert yarışına açık

**Önem:** Orta/Yüksek  
**Doğrulama:** **[KOD DOĞRULAMASI]**  
**Konum:** `src/lib/rate-limit.ts:13-42`

**Şu anki durum:**  
Önce mevcut kayıt sayılıyor, sonra ayrı bir `insert` yapılıyor. Bu iki işlem atomik değil.

**Bu neye yol açıyor:**  
Aynı kullanıcıdan eşzamanlı iki veya daha fazla istek geldiğinde tüm istekler “limit altında” sonucu alıp henüz insert gerçekleşmeden geçebilir. Böylece ilan edilen limitin üzerinde kısa süreli burst oluşabilir. Repo incelemesinde bu yarışın canlı sistemde kaç istekle tetiklendiği test edilmedi.

**Ne yapılmalı:**  
DB fonksiyonu/RPC ile tek atomik increment-and-check işlemi yapılmalı veya doğrudan atomik sayaç kullanan bir rate-limit sağlayıcısına geçilmeli. Özellikle `/auth/verify-code`, `/auth/send-code`, `/upload`, `/user/report` gibi noktalar ilk adaylardır.

---

## G-05 — Upload klasörü kullanıcı isteğine bırakılmış

**Önem:** Orta  
**Doğrulama:** **[KOD DOĞRULAMASI]**  
**Konum:** `src/app/api/upload/route.ts:128-136`

**Şu anki durum:**  
İstekten gelen `folder` değeri doğrudan kabul edilen klasör listesine karşı kontrol ediliyor:

```ts
if ([
  'videos', 'posts', 'thumbnails', 'spot',
  'avatars', 'covers', 'article', 'clubs', 'projects'
].includes(requestedFolder)) {
  targetFolder = requestedFolder as R2Folder;
}
```

Ancak upload isteğinin gerçekten avatar bağlamından mı, proje bağlamından mı geldiği sunucu tarafında doğrulanmıyor.

**Bu neye yol açıyor:**  
Kimliği doğrulanmış bir kullanıcı, UI'nin normalde kullanmadığı bir klasöre dosya yazmayı deneyebilir. Bu doğrudan hesap ele geçirme anlamına gelmez; ancak storage namespace'inin yetki sınırı “hangi kaynak üzerinde işlem yapıyorum?” bilgisinden kopmuş olur.

**Ne yapılmalı:**  
Örneğin `folder=avatars` ise ilgili `userId` ile avatar yükleme yetkisi; `projects` ise gerçek proje üyeliği/rolü; `clubs` ise kulüp üyeliği kontrol edilmeli. İdeal model:

```text
uploadContext = { resourceType, resourceId, operation }
```

ve sunucu bu context'i kullanıcı ile DB'den doğrulamalı.

---

## G-06 — SVG yüklemede yalnızca yüzeysel içerik kontrolü var

**Önem:** Orta/Yüksek  
**Doğrulama:** **[KOD DOĞRULAMASI]**  
**Konum:** `src/app/api/upload/route.ts:84-92`

**Şu anki durum:**  
SVG için `file-type` binary kontrolü yapılamadığında dosyanın ilk 500 byte'ı okunuyor ve yalnızca `<svg` veya `<?xml` içerip içermediğine bakılıyor:

```ts
const svgHead = buffer.toString('utf-8', 0, 500);

if (!svgHead.includes('<svg') && !svgHead.includes('<?xml')) {
  ...
}
```

Ardından dosya raw biçimde R2'ye gönderiliyor.

**Bu neye yol açıyor:**  
SVG bir “resim” gibi görünse de XML tabanlı aktif içeriktir. `<script>`, event handler veya harici referanslar içeren SVG'ler bu kontrolden geçebilir; kodun bu noktada SVG sanitization yaptığını görmedim. Nihai exploit edilebilirlik, R2'nin `Content-Type`/`Content-Disposition` davranışı ve SVG'nin sitede nasıl servis edildiğine de bağlıdır. Bu yüzden burada kesin “XSS gerçekleşiyor” demek yerine **tehlikeli dosya kabul yüzeyi** doğrulanmıştır.

**Ne yapılmalı:**  
En güvenlisi kullanıcıdan gelen SVG'leri tamamen reddetmek. SVG desteklenecekse server-side SVG sanitizer uygulanmalı; özellikle:

- `script`
- `on*`
- external references
- `foreignObject`
- unsafe URL schemes

temizlenmeli ve çıktı yeniden serialize edilmelidir.

---

## G-07 — Device session token'ında süre sonu yok

**Önem:** Yüksek  
**Doğrulama:** **[KOD DOĞRULAMASI]**  
**Konumlar:**  
`src/app/api/auth/device-session/route.ts:7-11`  
`src/app/api/auth/device-login/route.ts:7-21`

**Şu anki durum:**  
Token oluşturulurken timestamp payload içine yazılıyor:

```ts
const timestamp = Date.now();
const rawPayload = `${userId}:${timestamp}`;
```

Ancak doğrulama tarafı timestamp'i yalnızca HMAC hesaplamasında kullanıyor:

```ts
const [userId, timestampStr, hmac] = parts;
...
const rawPayload = `${userId}:${timestampStr}`;
```

Timestamp'in “şu kadar günden eskiyse reddet” kontrolü yok.

**Bu neye yol açıyor:**  
Device token bir kez ele geçirilirse token süresi kendiliğinden sona ermiyor. Saldırgan aynı token ile custom token üretme endpointini tekrar kullanabilir; bu durum cihaz oturumu mantığının uzun süreli bearer credential'a dönüşmesine neden olur.

**Ne yapılmalı:**  
Device session için:

- açık expiration,
- DB'de cihaz/session ID,
- revoke,
- logout sonrası invalidation,
- ban sonrası invalidation

mekanizması kurulmalı. Token stateless bırakılacaksa bile `issuedAt + maxAge` doğrulanmalı.

---

## G-08 — Device secret için public Firebase project ID fallback'i

**Önem:** Yüksek — **koşullu**  
**Doğrulama:** **[KOD DOĞRULAMASI]**  
**Konum:** `src/app/api/auth/device-login/route.ts:5`, `src/app/api/auth/device-session/route.ts:5`

**Şu anki durum:**

```ts
const DEVICE_SECRET =
  process.env.FIREBASE_PROJECT_ID ||
  'ideora-device-secret-key-2026';
```

Aynı fallback iki endpointte de var. Aynı repo içindeki istemci Firebase konfigürasyonunda project ID zaten public client config içinde bulunmaktadır.

**Bu neye yol açıyor:**  
Production ortamında `FIREBASE_PROJECT_ID` eksik kalırsa HMAC anahtarı kaynak koda gömülü bilinen değere düşer. Bu durumda device token imzalama sınırı kırılabilir.

**Ne yapılmalı:**  
Device signing key tamamen ayrı, uzun ve rastgele bir secret olmalı. Fallback olmamalı:

```text
if (!DEVICE_SESSION_SECRET) throw startup error
```

Ayrıca secret rotation planı olmalı.

---

## G-09 — Rate-limit kapsamı hassas endpointlerde eksik

**Önem:** Orta  
**Doğrulama:** **[KOD DOĞRULAMASI]**

Repo genelinde `rateLimit(` kullanımının bulunduğu endpointler arasında upload, auth send/verify, bazı save/like ve birkaç sistem endpointi bulunuyor. Buna karşılık:

- `src/app/api/user/report/route.ts`
- forum create
- normal post create
- çeşitli comment endpointleri

için rate-limit kullanımı bulunmuyor.

Özellikle report endpointi herhangi bir doğrulanmış kullanıcının tekrar tekrar şikayet kaydı açmasına izin veriyor.

**Şu anki durum:**  
`src/app/api/user/report/route.ts:11-49` içinde token doğrulaması var ancak rate-limit yok.

**Bu neye yol açıyor:**  
Rapor sistemi spamlanabilir, `reports` tablosu gereksiz kayıtlarla şişirilebilir ve moderasyon kuyruğu kullanılmaz hale gelebilir.

**Ne yapılmalı:**  
Kullanıcı + IP + içerik bazlı limit eklenmeli. Aynı kullanıcı aynı içeriği örneğin tek aktif rapor olarak oluşturabilmeli. DB tarafında da uygun uniqueness/idempotency kuralı eklenmeli.

---

## G-10 — CSP mevcut olmasına rağmen script güvenliği gereğinden fazla gevşek

**Önem:** Orta  
**Doğrulama:** **[KOD DOĞRULAMASI]**  
**Konum:** `next.config.js:120-125`

**Şu anki durum:**

```text
script-src 'self' 'unsafe-inline' 'unsafe-eval' ...
style-src 'self' 'unsafe-inline' ...
```

**Bu neye yol açıyor:**  
`unsafe-inline`, inline scriptlerin CSP tarafından engellenmemesine; `unsafe-eval` ise `eval/new Function` tipi değerlendirmelere izin verilmesine yol açar. Bu nedenle DOMPurify gibi uygulama seviyesindeki bir XSS savunması olsa bile CSP bağımsız ikinci savunma katmanı olarak çok daha zayıf hale geliyor.

**Ne yapılmalı:**  
Nonce/hash tabanlı CSP'ye geçilmeli. `unsafe-eval` mümkün olduğunca kaldırılmalı. Gerçekten zorunlu scriptler ayrı nonce ile yetkilendirilmeli.

---

# 3. Yasal & Sözleşme Bulguları

## L-01 — Ticari faaliyet ile “bağımsız öğrenci projesi” beyanı aynı metinde çelişiyor

**Önem:** Yüksek  
**Doğrulama:** **[KOD DOĞRULAMASI]**

### KVKK sayfasının gerçek metni

`src/app/sozlesmeler/kvkk/page.tsx:60`:

> “tamamen bağımsız bir öğrenci projesi olan ideora”

`page.tsx:68`:

> “Herhangi bir ticari şirkete, resmi kuruma, vakıfa, derneğe veya üniversite tüzel kişiliğine bağlı değildir.”

Aynı sayfa `page.tsx:125-131` arasında Google AdSense'i açıkça tanımlıyor:

> “Google LLC (Google AdSense): Platformun sürdürülebilirliğini sağlamak amacıyla kullanılan reklam hizmeti”

ve reklam kişiselleştirmesi için çerezlerle kullanım bilgisi toplandığını belirtiyor.

### Şu anki durum

Metin kendisini ticari kuruluşlardan bağımsız bir öğrenci projesi olarak tanımlarken aynı metin ticari reklam gelir modelini de açıkça kabul ediyor.

Bu iki ifade hukuken otomatik olarak “biri yanlış” anlamına gelmez; gerçek kişi üzerinden ticari faaliyet yürütmek mümkündür. Sorun, **kullanıcıya sunulan hukuki/kurumsal kimliğin ticari gerçeklikle aynı çerçevede açıklanmaması**dır.

**Bu neye yol açıyor:**  
Kullanıcı, platformun ücretli/ticari bir hizmet işletmesi olmadığı izlenimine girebilir. Reklam, ticari elektronik ileti, veri işleme ve sözleşme tarafının kimliği bakımından bu belirsizlik büyüdükçe sözleşme ve aydınlatma metinlerinin güvenilirliği zayıflar.

**Ne yapılmalı:**  
“Üniversiteye bağlı değildir” ifadesi korunabilir; ancak bu, “ticari faaliyet yoktur” anlamına gelmeyecek biçimde yeniden formüle edilmeli. Gerçek kişi işletme sahibi ise hukuki taraf açıkça belirtilmeli.

---

## L-02 — KVKK m.10 açısından hukuki sebep bölümü mevcut; fakat işleme amacıyla veri bazında eşleştirme yetersiz

**Önem:** Orta  
**Doğrulama:** **[HER İKİSİ]**

KVKK'nın güncel rehber ve açıklamalarında aydınlatmanın; veri sorumlusunun kimliği, işleme amacı, aktarım yapılanlar ve amaçları, toplama yöntemi/hukuki sebep ile ilgili kişi haklarını içermesi gerektiği belirtiliyor. Ayrıca Kurumun güncel açıklamalarında **işleme amacı ile hukuki sebebin ayrı ayrı ve somutlaştırılmış şekilde belirtilmesi** vurgulanıyor.

IDEORA bunu yapmaya çalışıyor; örneğin:

`kvkk/page.tsx:114-117`

- sözleşmenin kurulması/ifası,
- açık rıza,
- meşru menfaat,
- hukuki yükümlülük

ayrı ayrı yazılmış.

Ancak bu sebepler tüm veri kategorilerine topluca uygulanıyor.

**Bu neye yol açıyor:**  
Örneğin “profil resmi”, “IP logu”, “AI moderasyon verisi”, “AdSense kullanım bilgisi” gibi farklı veri işlemleri için hangi veri→amaç→hukuki sebep zincirinin çalıştığı kullanıcı açısından tam olarak çıkarılamıyor.

**Ne yapılmalı:**  
Açık bir tablo kullanılmalı:

| Veri | Amaç | Hukuki sebep | Alıcı | Saklama süresi |
|---|---|---|---|---|

Bu hem KVKK m.10 açısından hem de gelecekte denetim açısından çok daha savunulabilir olur.

---

## L-03 — Firebase / Google / Supabase / Cloudflare aktarımının yurt dışı hukuki mekanizması açıklanmıyor

**Önem:** Yüksek  
**Doğrulama:** **[KOD DOĞRULAMASI + MEVZUAT KONTROLÜ]**

KVKK metni `page.tsx:128-131` arasında Firebase, Google AdSense, Supabase ve Cloudflare'ı alıcı olarak isimlendiriyor.

Ancak metinde bu hizmet sağlayıcılarına yapılan yurt dışı veri aktarımının **KVKK m.9 kapsamındaki hangi mekanizmayla** gerçekleştirildiği belirtilmiyor.

KVKK'nın güncel m.9 rejiminde standart sözleşmeler ve diğer uygun güvenceler veri aktarım mekanizmaları arasında yer alıyor; standart sözleşmenin imzasından sonra Kuruma bildirim yükümlülüğü de mevcut.

**Bu neye yol açıyor:**  
“Google kullanıyoruz” demek, yurt dışı aktarım hukuki mekanizmasının kendisini açıklamıyor. Özellikle gerçek kullanıcı verileri Firebase/Google Analytics/AdSense gibi servislerle işleniyorsa veri aktarım zinciri dokümante edilmelidir.

**Ne yapılmalı:**  
Her sağlayıcı için:

- veri sorumlusu/veri işleyen rolü,
- aktarım yapılan ülke/bölge,
- aktarım mekanizması,
- gerekiyorsa standart sözleşme,
- Kurum bildirimi,
- veri kategorisi ve aktarım amacı

belgelenmeli.

---

## L-04 — VERBİS durumu repo/siteden doğrulanamıyor

**Önem:** Orta  
**Doğrulama:** **[BELİRSİZ — manuel kontrol gerekli]**

KVKK'nın 2025/1572 uygulaması itibarıyla genel istisna, ana faaliyeti özel nitelikli veri işlemek olmayan ve **50'den az çalışan + 100 milyon TL'den az yıllık mali bilanço** kriterlerini karşılayan gerçek/tüzel kişi veri sorumlularını kapsıyor. Özel nitelikli kişisel veriyi ana faaliyet olarak işleyenler için ayrıca 10 çalışan / 10 milyon TL eşiğine ilişkin özel istisna bulunuyor.

IDEORA'nın çalışan sayısı, mali bilanço toplamı ve fiili şirket/işletme yapısı ZIP'ten doğrulanamadığı için “kesinlikle VERBİS'e kayıt olmalı” veya “kesinlikle muaf” demiyorum.

**Ne yapılmalı:**  
Gerçek veri sorumlusu tarafında güncel muhasebe/işletme bilgileri ile VERBİS yükümlülüğü resmi olarak değerlendirilip kayıt durumu hukuki dosyaya eklenmeli.

---

## L-05 — Çerez reddi gerçek analytics davranışını durdurmuyor

**Önem:** Yüksek  
**Doğrulama:** **[KOD DOĞRULAMASI]**

`src/components/ui/CookieConsent.tsx:26-34`:

```ts
localStorage.setItem('zk_cookie_consent', 'accepted');
```

ve:

```ts
localStorage.setItem('zk_cookie_consent', 'declined');
```

Ancak bu değer Firebase Analytics başlangıcını kontrol etmiyor.

`src/lib/firebase/clientApp.ts:43-49`:

```ts
if (typeof window !== 'undefined') {
  isSupported().then((supported) => {
    if (supported) {
      analytics = getAnalytics(app);
    }
  });
}
```

Banner ayrıca ancak 1.5 saniye sonra gösteriliyor:

`CookieConsent.tsx:21`

```ts
const timer = setTimeout(() => setVisible(true), 1500);
```

KVKK'nın güncel cookie yaklaşımında zorunlu olmayan analytics/reklam çerezlerinde kullanıcı tercihinin aktif olarak alınması, reddedilmesi halinde ilgili işlemenin yapılmaması gerekir. Kurul kararları da analytics/advertising çerezleri için opt-in mantığını destekliyor.

**Bu neye yol açıyor:**  
Kullanıcı “Reddet”e bastığında tercih localStorage'a yazılıyor; fakat Analytics başlatma kodunun bu tercihi kontrol ettiğine dair bir bağ yok. Dolayısıyla banner hukuken “consent management” görüntüsü verirken gerçek veri işleme davranışı ondan ayrışıyor.

**Ne yapılmalı:**  
Firebase Analytics initialization tamamen consent-gated yapılmalı:

```text
necessary only → analytics off
accepted → analytics on
declined → analytics off
revoked → analytics immediately off / identifiers cleared where applicable
```

Ayrıca “kabul ederek Gizlilik Politikası ve KVKK metnini kabul etmiş olursunuz” ifadesi aydınlatma ile açık rızayı birbirine karıştırmamalı.

---

## L-06 — Kullanıcı sözleşmesinde “siteyi ziyaret etmek = sözleşmeyi kabul etmek” hükmü riskli

**Önem:** Orta  
**Doğrulama:** **[KOD DOĞRULAMASI]**

`src/app/sozlesmeler/kullanici-sozlesmesi/page.tsx:252`:

> “Kullanıcı'nın kayıt esnasında onay kutusunu işaretlemesiyle **veya platformu aktif olarak ziyaret etmesiyle** birlikte yürürlüğe girmiştir.”

**Şu anki durum:**  
Açık checkbox ile kabul ve salt ziyaret tek hukuki olay gibi ele alınmış.

**Bu neye yol açıyor:**  
Açık rıza/veri işlemesi ile sözleşmesel kabulün ispatı açısından “siteyi ziyaret etti” varsayımı, kayıtlı kullanıcı sözleşmesiyle aynı kanıt gücünü taşımaz. Uyuşmazlık halinde hangi kullanıcıya hangi metnin hangi tarihte gösterildiği ve kabul edildiği ispatı zorlaşır.

**Ne yapılmalı:**  
Sözleşme kabulü yalnızca açık user action ile kurulmalı. Kabul edilen sürüm hash/version ile kayıt altında tutulmalı.

---

## L-07 — Kullanıcı sözleşmesi ile gerçek AI moderasyon akışı arasında metinsel uyuşmazlık var

**Önem:** Orta  
**Doğrulama:** **[HER İKİSİ]**

Sözleşme `kullanici-sozlesmesi/page.tsx:147`:

> “Platform, yüklenen videoları kullanıcı cihazında otomatik görüntü işleme (AI içerik filtresi) denetimine tabi tutar.”

Oysa upload route'unda:

`src/app/api/upload/route.ts:101-125`

```ts
classifyImageServer(buffer)
classifyVideoServer(buffer)
```

kullanılıyor. Yani asıl kritik karar sunucu tarafında yapılıyor.

**Bu neye yol açıyor:**  
Kullanıcıya veri işlemenin nerede gerçekleştiği yanlış/eksik anlatılmış oluyor. “Cihazda işleme” ile “sunucuda işleme” aynı mahremiyet modeline sahip değildir.

**Ne yapılmalı:**  
Sözleşme, upload route'unun gerçek veri akışıyla birebir eşleştirilmeli.

---

## L-08 — Reklam içeriği ve örtülü reklam riski

**Önem:** Orta  
**Doğrulama:** **[BELİRSİZ — canlı feed uygulaması manuel kontrol gerekli]**

Ticaret Bakanlığı, internet ortamındaki ticari reklamların dürüst ve doğru olmasını, reklam niteliğinin gizlenmemesini ve reklamın açıkça ayırt edilebilir olmasını esas alıyor.

Repo içinde mevcut AdSense script'inin canlı feed içine gerçekten nasıl yerleştirildiğini kesin olarak doğrulayamadım; kaynak kod aramasında hukuki metindeki AdSense ifadeleri bulundu ancak aynı şekilde çalışan bir AdSense feed renderer'ı doğrulanamadı.

**Bu neye yol açıyor:**  
AdSense gerçekten her 3 postta bir gösteriliyorsa kullanıcı açısından organik gönderi ile reklamın görsel ayrımı incelenmeli.

**Ne yapılmalı:**  
Canlı feed üzerinde reklam yerleşimi test edilmeli; her reklam kartı açıkça “Reklam”/“Sponsorlu” mantığıyla ayırt edilebilir olmalı.

---

# 4. Özellik Eksiklikleri / Fazlalıkları / Tutarsızlıkları

| Alan | Şu anki durum | Önerilen geliştirme |
|---|---|---|
| Feed post oluşturma | `POST /api/user/posts` mevcut | Tamam; edit/delete capability ayrıca doğrulanmalı |
| Feed post edit | `posts` için normal kullanıcı edit endpointi bulunamadı | `/api/posts/[id]` PUT ve ownership kontrolü |
| Feed post delete | Genel post delete endpointi bulunmadı; mevcut delete örnekleri proje bağlamında | Açık post ownership/delete API'si |
| Article create/edit/delete | `/api/article` mevcut | Tamam; davranış sözleşmesiyle normalize edilmeli |
| Article comments | `/api/article/comments` mevcut | Tamam |
| Article like/save | `/api/articles/[id]/like`, `/api/article/save` | Ayrı domain route'ları korunabilir, ortak service katmanı yapılmalı |
| Forum create | `/api/forum/create` | Tamam |
| Forum entry edit/delete | `/api/forum/entry` | Tamam |
| Forum entry like/save | `/api/forum/entry/like`, `/api/forum/save` | Tamam |
| Forum entry comment | Ayrı forum-comment API'si bulunamadı | Gerçekten destekleniyorsa ayrı route/capability eklenmeli |
| Project CRUD | `/api/projects/[id]` | Tamam |
| Project comments | `/api/projects/[id]/comment` | Tamam |
| Project updates | `/api/projects/[id]/updates` | Tamam |
| Project update comments | `/api/projects/[id]/updates/[updateId]/comment` | Tamam |
| Video CRUD | `video/route.ts` mevcut | DELETE access control hemen düzeltilmeli |
| Video comments | `/api/video/[id]/comment` | Tamam |
| Generic share | Client'ta `navigator.share()` mevcut | Sunucu tarafı analitik/audit ihtiyacı varsa share event'i ayrıca modellenmeli |
| Report | Genel report endpointi 5 content type kabul ediyor | İçerik türleri genişletilmeli ve idempotency eklenmeli |
| Club report | `/api/clubs/[slug]/reports` var | Genel report modeli ile davranış birleştirilmeli |
| Report rate limit | Genel `/api/user/report` yok | Kullanıcı+İçerik bazlı limit |
| Ban enforcement | DB state yazılıyor, merkezi API enforcement yok | Ortak `assertActiveAccount()` |
| Save/collection | `article/save`, `forum/save`, `post/save`, collection API'leri ayrı | Ortak bookmark/collection service ile davranış standardize edilmeli |
| Storage upload | Çok sayıda klasör kullanıcıdan seçilebilir | Resource-aware authorization |
| RLS | Migration/prod schema doğrulanamadı | Gerçek DB'de policy dump alınmalı |

### Report / moderation coverage matrisi

| İçerik | Backend rapor | UI tetikleyicisi | Sonuç |
|---|---|---|---|
| Feed post | `contentType=gonderi` | `post-options-menu.tsx` | Var |
| Feed comment | `contentType=comment` | Yorum menüleri | Var |
| Article | `contentType=article` | Article interaction | Var |
| Article comment | `contentType=comment` | Yorum menüsü | Var |
| Forum entry | `contentType=forum_entry` | `entry-list.tsx` | Var |
| Forum entry comment | Ayrı forum comment API yok | Doğrulanamadı | Eksik/belirsiz |
| Video | Parent video için genel report route yok | Parent video raporu doğrulanamadı | Eksik |
| Video comment | `comment` kullanılabiliyor | UI mevcut | Var |
| Project | `contentType=project` | Post/project options | Var |
| Project update | Ayrı update report type yok | Ayrı update report UI doğrulanamadı | Eksik |
| Project update comment | Genel `comment` ile potansiyel | Ayrı update UI trigger doğrulanamadı | Belirsiz |
| Club | `/api/clubs/[slug]/reports` | UI trigger kesin doğrulanamadı | Belirsiz |
| Club member | Ayrı report capability yok | Yok | Eksik |

---

# 5. Kullanılabilirlik (UX) Bulguları

## Canlı site doğrulaması

`https://ideora.com.tr/` web erişimiyle açılabildi. Ancak mevcut web çalışma ortamında ana sayfadan gerçek hesap oluşturma, OTP doğrulama, onboarding, gönderi oluşturma, makale yazma, forum entry oluşturma ve kulübe katılma gibi işlemleri güvenilir biçimde gerçekleştirecek interaktif tarayıcı oturumu mevcut değildi.

Bu nedenle aşağıdaki kritik kullanıcı akışı **bilerek “doğrulanmadı”**:

`register → verify → onboarding → kesfet → post → article → forum → club/project`

**Etiket:** **[BELİRSİZ — manuel kontrol gerekli]**

Bugün için canlı siteden güvenilir biçimde söylenebilecek şey, alan adının erişilebilir olduğudur; bundan daha ileri bir “UX şu şekilde” iddiası yapmıyorum.

---

# 6. Cihaz / Görünüm Bulguları

İstenen 1440/1280 desktop, 768/1024 tablet, iPhone Safari ve Android Chrome testleri bu ortamda gerçek cihaz/simülatör etkileşimiyle yapılamadı.

| Sayfa | PC | Tablet | iPhone Safari | Android Chrome |
|---|---|---|---|---|
| `kesfet` | **[BELİRSİZ]** | **[BELİRSİZ]** | **[BELİRSİZ]** | **[BELİRSİZ]** |
| Forum detail | **[BELİRSİZ]** | **[BELİRSİZ]** | **[BELİRSİZ]** | **[BELİRSİZ]** |
| Article detail | **[BELİRSİZ]** | **[BELİRSİZ]** | **[BELİRSİZ]** | **[BELİRSİZ]** |
| Project detail | **[BELİRSİZ]** | **[BELİRSİZ]** | **[BELİRSİZ]** | **[BELİRSİZ]** |
| Profile | **[BELİRSİZ]** | **[BELİRSİZ]** | **[BELİRSİZ]** | **[BELİRSİZ]** |
| Post creation | **[BELİRSİZ]** | **[BELİRSİZ]** | **[BELİRSİZ]** | **[BELİRSİZ]** |
| Ayarlar | **[BELİRSİZ]** | **[BELİRSİZ]** | **[BELİRSİZ]** | **[BELİRSİZ]** |
| Legal page | **[BELİRSİZ]** | **[BELİRSİZ]** | **[BELİRSİZ]** | **[BELİRSİZ]** |

Bu bölümde “responsive değil”, “keyboard kapatıyor”, “safe area bozuk” gibi doğrulamasız iddialar özellikle yapılmadı.

---

# 7. Mimari ve Teknik Borç

## Supabase / RLS mimarisi

**Doğrulama:** **[KOD DOĞRULAMASI + BELİRSİZ LIVE DB]**

`src/lib/supabase/server.ts` service-role key ile admin client oluşturuyor:

```ts
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
```

ve API ağacında çok sayıda endpoint bu `supabaseAdmin`/`createSupabaseAdmin()` istemcisini kullanıyor.

Buna karşılık repository içinde gerçek production Supabase migration setinin güncel ve eksiksiz olduğu doğrulanamadı. Bu yüzden **“RLS kesin aktif” veya “RLS kesin kapalı”** demiyorum.

**Mimari sonuç:** API'lerin önemli bir kısmında service-role kullanıldığı için erişim kontrolünün önemli bölümü application layer'a taşınmış durumda. Böyle bir mimaride tek bir ownership/authentication açığı — örneğin doğruladığım `video DELETE` açığı — DB RLS tarafından ikinci kez sınırlandırılmadıysa çok daha yüksek etki yaratabilir.

---

# 8. Doğrulanmış Olumlu Kontroller

Bu denetim yalnızca açık aramak için yapılmadı. Aşağıdaki savunmaların gerçekten mevcut olduğu görüldü:

### Sanitization
`src/lib/sanitize.ts`:

- `isomorphic-dompurify`
- `ALLOWED_TAGS`
- `ALLOWED_ATTR`

kullanıyor.

Dolayısıyla eski “regex ile HTML sanitize ediliyor” tespiti **geçersizdir**.

### Upload
`src/app/api/upload/route.ts`:

- Bearer Firebase auth
- 20/15 dk rate-limit
- 10 MB image
- 200 MB video
- `file-type` magic-byte kontrolü
- SVG özel kontrolü
- server-side image/video moderation
- filename sanitization

mevcut.

### Admin
`src/app/api/admin/**` altında admin/role kontrolü gerçekten uygulanıyor; eski “admin route'larında hiç auth yok” gibi genel bir sonuç bu repo için doğrulanmadı.

### Security headers
`X-Content-Type-Options`, `X-Frame-Options`, `Permissions-Policy`, `Referrer-Policy` ve production HSTS gibi savunmalar bulunuyor.

---

# 9. Öncelikli Yol Haritası

## Faz 0 — Acil güvenlik düzeltmeleri

**1. `/api/video` DELETE**
- auth
- ownership
- admin exception
- DB query'de ownership predicate

**2. Ban enforcement**
- `verifyFirebaseToken()` sonrasına merkezi account-status check
- ban/suspend/revoke akışı

**3. Rate-limit**
- auth/OTP/upload/report için fail-closed
- atomic counter/RPC
- concurrency testi

**4. Device token**
- ayrı secret
- expiration
- revocation
- ban entegrasyonu

## Faz 1 — Upload / content security

- SVG'yi reddet veya sanitize et
- folder → resource authorization
- upload ownership matrix
- public media header/content-type doğrulaması
- upload/delete operasyonlarını tek policy katmanında toplama

## Faz 2 — KVKK ve ticari uyum

- KVKK m.10 veri→amaç→hukuki sebep tablosu
- KVKK m.9 transfer envanteri
- Firebase / Google / Supabase / Cloudflare için transfer mekanizması dosyası
- VERBİS yükümlülüğü resmi değerlendirmesi
- cookie consent'i gerçek analytics behavior'a bağlama
- açık rıza ile aydınlatma metnini ayırma
- “bağımsız öğrenci projesi” ile ticari faaliyet dilini yeniden yazma
- gerçek ticari tarafın/işletme sahibinin doğru tanımlanması

KVKK'nın güncel uygulaması, özellikle yurt dışı aktarımında standart sözleşmeler ve diğer uygun güvenceleri açık biçimde düzenliyor.

## Faz 3 — Ürün/mimari standardizasyon

- generic post CRUD
- forum comment capability
- update reporting
- ortak report domain modeli
- ortak save/bookmark service
- ortak authorization policy
- API error contract standardizasyonu
- production schema ile repository migration'larının tek kaynağa dönüştürülmesi

## Faz 4 — Gerçek cihaz ve canlı ürün QA

Bu bölüm kod taramasından ayrı, release öncesi gerçek tarayıcı test koşusu olarak yapılmalı:

- 1440 / 1280
- 768 / 1024
- iPhone Safari
- Android Chrome
- keyboard
- `100dvh`
- safe-area
- modal back gesture
- PWA/service-worker stale cache
- register → verify → onboarding → feed → article → forum → club/project funnel

---

# Sonuç

Mevcut repository'nin güçlü tarafı, temel güvenlik kontrollerinin gerçekten inşa edilmiş olmasıdır. Asıl risk “hiç güvenlik yapılmamış olması” değil; **güvenlik katmanlarının bazı kritik endpointlerde birbirinden kopmuş olmasıdır**. En somut örnek video DELETE'tir: aynı projede upload tarafı dikkatli doğrulanırken delete tarafı kimlik doğrulamasız bırakılmış. Bu, üretim güvenliği açısından “tek tek route'ların farklı güvenlik standartlarına sahip olması” problemini gösteriyor.

Hukuk tarafında da ana problem tek bir eksik KVKK maddesi değil; **kod, ticari model ve hukuki metinlerin aynı gerçekliği anlatmaması**. Özellikle AdSense + analytics + yurt dışı servisler + “bağımsız öğrenci projesi” çerçevesi birlikte ele alınmalı.

**Öncelik sırası:**  
**video DELETE → ban enforcement → rate-limit → device session → cookie consent → KVKK m.9 transfer dokümantasyonu → upload/SVG → feature/report standardizasyonu → gerçek cihaz QA.**