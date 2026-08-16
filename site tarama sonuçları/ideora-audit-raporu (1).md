# ideora — Kod, Ürün, Güvenlik & Hukuk Denetim Raporu

**Kapsam notu (önemli, dürüstçe belirtilmeli):** Bu denetim, yüklediğiniz `ideora.zip` kaynak kodu üzerinden **doğrudan kod okuması** ile yapılmıştır ([KOD DOĞRULAMASI]). Bu oturumda tarayıcı/etkileşimli site testi veya farklı cihaz genişliklerinde canlı render testi yapacak bir araç mevcut değildi; bu nedenle orijinal denetim promptunun 3.4 (UX canlı test) ve 3.6 (cihaz×sayfa matrisi) bölümleri **[CANLI SİTE DOĞRULAMASI] olarak yapılamamıştır** — bu bölümler için ne gördüğümü uydurmak yerine, koddan çıkarılabilen somut sinyalleri raporladım ve geri kalanını "manuel kontrol gerekli" olarak işaretledim. Güvenlik ve mimari bulgular ise satır satır okunan gerçek kod üzerinden, dosya yolu ve alıntıyla birlikte veriliyor.

---

## 1. Yönetici Özeti

En kritik bulgular:

1. **Beğeni sayaçları artık var olmayan tablolara yazılmaya çalışılıyor** — proje/gönderi beğeni toggle'ı çalışıyor ama `likes_count` senkronizasyonu, migration ile **DROP edilmiş** `gonderiler`/`projeler` tablolarını hedefliyor. Sessizce başarısız oluyor.
2. **Yasaklı (banned) kullanıcılar API'de fiilen engellenmiyor** — ban işlemi yalnızca Supabase `users.status` alanını günceller; Firebase idToken **revoke edilmiyor**, `verifyIdToken` çağrısı `checkRevoked` parametresi almıyor, ve gönderi/yorum/beğeni gibi yazma uçlarının hiçbiri `status`/`account_status` kontrolü yapmıyor.
3. **Rate limiting mimari olarak "fail-open" ve atomik değil** (DB hatasında herkese izin veriyor + count-then-insert yarışı) — doğrulandı, ayrıca `auth/register` ve `auth/reset-password-token` gibi hassas uçlarda **hiç rate limit yok**.
4. **CSP, `script-src` içinde `'unsafe-inline' 'unsafe-eval'` taşıyor** — bu, DOMPurify sanitizasyonu ne kadar iyi olursa olsun, XSS'e karşı ikinci savunma katmanını fiilen devre dışı bırakıyor.
5. **RLS politikaları `auth.uid()` kullanıyor ama proje Firebase Auth kullanıyor** — Supabase'in kendi `auth.uid()` fonksiyonu bu mimaride hep NULL döner; üstelik API rotalarının ezici çoğunluğu (85 rotanın 78'i) `supabaseAdmin` (service-role, RLS bypass) kullanıyor. Sonuç: RLS bu projede **gerçek bir güvenlik sınırı değil**, tüm yetkilendirme yükü API katmanına düşüyor.
6. **AI moderasyon (NSFW + şiddet/silah) üç ayrı hata durumunda fail-open** — model yüklenemezse, sınıflandırma hata verirse veya Gemini çağrısı patlarsa içerik **güvenli sayılıp** yayınlanıyor.
7. **KVKK sayfasında veri sorumlusu gerçek bir şahıs** (tüzel kişilik değil) olarak tanımlanmış; bu VERBİS/sözleşme ehliyeti açısından ayrı bir hukuki risk taşıyor — detay Bölüm 3'te.
8. **Şema migrasyonu tamamlanmamış kalıntılar bırakmış**: `gonderiler`/`projeler` string'leri hâlâ 8 dosyada geçiyor; bunların bir kısmı yorum satırı, bir kısmı ise gerçekten çalışan (ve artık hatalı) sorgu kodu.

İş etkisi: (2) ve (6) kullanıcı güvenliği/itibar riski taşıyor (banlanan kullanıcı platformda üretmeye devam edebilir; moderasyon çökmesi durumunda uygunsuz içerik geçebilir), (3)-(4)-(5) güvenlik mimarisinin "tek katmanlı" olduğunu gösteriyor (API kodundaki tek bir hata = tam bypass), (7) KVKK idari para cezası riski taşıyor, (1) ve (8) ürün güvenilirliğini (sayaç tutarsızlığı) etkiliyor ama veri kaybına yol açmıyor.

---

## 2. Güvenlik Bulguları

### 2.1 [KOD DOĞRULAMASI] — Banlanmış/askıya alınmış kullanıcı, mevcut token ile işlem yapmaya devam edebiliyor — **Kritik**

**Şu anki durum:** `src/app/api/admin/users/ban/route.ts` bir kullanıcıyı banladığında yalnızca Supabase `users` tablosunda `status`, `account_status`, `banned_until` alanlarını günceller. Firebase tarafında hiçbir işlem yapılmaz:

```ts
// src/lib/firebase/admin.ts
return getAuth(adminApp).verifyIdToken(token);
```

`verifyIdToken` ikinci parametre olan `checkRevoked=true` almadan çağrılıyor — yani `revokeRefreshTokens` hiç çağrılmadığı gibi, çağrılsaydı bile bu kontrol edilmiyor olurdu. Ayrıca `status`/`account_status` alanı kontrol edilen tek yer `src/app/api/auth/me/route.ts` ve `admin/*` rotaları — gönderi oluşturma (`src/app/api/user/posts/route.ts`), makale kaydetme, forum entry açma, beğeni/yorum rotalarının hiçbirinde bu alan sorgulanmıyor (`grep -rl "account_status\|banned_until" src/app/api` yalnızca 3 dosya döndürüyor).

**Bu neye yol açıyor:** Banlanan bir kullanıcının cihazında hâlâ geçerli bir Firebase idToken (süresi dolana kadar ~1 saat, ve refresh token hiç iptal edilmediği için pratikte süresiz) varsa, ban sonrası da gönderi paylaşmaya, yorum yapmaya, forum'a entry açmaya devam edebilir. Bu, moderasyon kararlarının (özellikle taciz/istismar vakalarında) fiilen işe yaramaması anlamına gelir.

**Ne yapılmalı:** Ban işleminde `getAuth(adminApp).revokeRefreshTokens(uid)` çağrılmalı; `verifyFirebaseToken` her çağrıda `checkRevoked: true` ile doğrulama yapmalı; ayrıca yazma yapan tüm API rotalarına ortak bir `assertActiveUser(uid)` middleware/helper eklenip `status`/`account_status` kontrolü merkezi hale getirilmeli.

---

### 2.2 [KOD DOĞRULAMASI] — Rate limiting fail-open + atomik olmayan sayaç — **Yüksek**

**Şu anki durum:** `src/lib/rate-limit.ts` içindeki `rateLimit()` fonksiyonu, sayım sorgusu hata verirse açıkça izin veriyor:

```ts
if (countError) {
  console.error('[RateLimit] DB sorgu hatası:', countError);
  // DB hatası durumunda isteği engelleme (fail-open)
  return { success: true, remaining: limit, resetTime: now + windowMs };
}
```

Ayrıca "önce say, sonra ekle" deseni atomik değil — iki eşzamanlı istek limit altında bir sayım okuyup ikisi de insert edebilir, bu da örneğin `auth:send-code` (5/10dk) veya `auth:verify-code` (8-10/10dk) gibi uçlarda pratik burst riskine yol açar.

Buna ek olarak şu hassas uçlarda **hiç `rateLimit()` çağrısı yok**:
- `src/app/api/auth/register/route.ts`
- `src/app/api/auth/reset-password-token/route.ts`
- `src/app/api/user/report/route.ts`
- Tüm beğeni/yorum uçları: `projects/[id]/like`, `projects/[id]/comment`, `projects/[id]/updates/[updateId]/like`, `projects/[id]/updates/[updateId]/comment`, `article/comments`, `forum/entry/like`, `video/[id]/comment`, `author/like`, `author/comments`

(Yalnızca 10 rota `rateLimit(` kullanıyor: `admin/email`, `ai-summary`, `article/save`, `articles/[id]/like`, `auth/send-code`, `auth/send-reset-link`, `auth/verify-code`, `upload`, `user/update`, `video/presign`.)

**Bu neye yol açıyor:** (a) DB'de geçici bir hata/yük artışı anında rate limiting tamamen devre dışı kalır — tam da saldırı/spam trafiğinin DB'yi zorladığı anlarda; (b) `auth/register`'da limitsiz hesap açma denemesi mümkün (kayıt spam/otomasyon riski); (c) beğeni/yorum uçlarında limitsiz spam-beğeni veya yorum-flood mümkün.

**Ne yapılmalı:** DB hatasında fail-open yerine kısa süreli in-memory/Redis tabanlı bir ikincil limit devreye girmeli (en azından IP bazlı kaba bir sınır); sayaç `INSERT ... RETURNING` + `SELECT FOR UPDATE` ya da Postgres `INSERT` + unique index üzerinden atomik hale getirilmeli; `register` ve `reset-password-token` uçlarına IP bazlı rate limit eklenmeli; en azından `like`/`comment` uçlarına gevşek bir limit (ör. dakikada 20-30) eklenmeli.

---

### 2.3 [KOD DOĞRULAMASI] — CSP, `unsafe-inline` + `unsafe-eval` içeriyor — **Yüksek**

**Şu anki durum:** `next.config.js` içindeki CSP:

```
script-src 'self' 'unsafe-inline' 'unsafe-eval' https://apis.google.com https://www.googletagmanager.com https://www.google-analytics.com https://static.cloudflareinsights.com https://cdn.jsdelivr.net
```

`X-XSS-Protection: 1; mode=block` gibi artık kullanılmayan (deprecated) bir header da hâlâ ekleniyor — modern tarayıcılarda etkisiz, zararsız ama işlevsiz.

**Bu neye yol açıyor:** `'unsafe-inline'` ve `'unsafe-eval'`, CSP'nin XSS'e karşı asıl amacını (inline/eval script yürütülmesini engellemek) fiilen iptal eder. Yani `sanitize.ts` içindeki DOMPurify katmanında bir bypass bulunursa (ör. ileride whitelist'e yeni bir attribute eklenirse), enjekte edilen `<script>` veya `onerror=` gibi inline handler'lar CSP tarafından **engellenmez** — tek savunma katmanı DOMPurify'a kalır. `object-src 'none'`, `frame-ancestors 'none'`, `base-uri 'self'` gibi diğer direktifler doğru ayarlanmış, bu olumlu.

**Ne yapılmalı:** Next.js'in nonce-tabanlı CSP desteğiyle (`next.config.js` + middleware'de nonce üretimi) `'unsafe-inline'` kaldırılabilir; `'unsafe-eval'` genelde bazı kütüphaneler (ör. bazı chart/animasyon kütüphaneleri, TensorFlow.js) için gerekebilir — hangi bağımlılığın gerçekten `eval` gerektirdiği tek tek doğrulanıp mümkünse kaldırılmalı, değilse en azından script kaynağı `'strict-dynamic'` + nonce ile daraltılmalı. `X-XSS-Protection` header'ı kaldırılabilir (zararsız ama gereksiz).

---

### 2.4 [KOD DOĞRULAMASI] — RLS, bu mimaride fiilen devre dışı (Firebase Auth ↔ Supabase RLS uyumsuzluğu) — **Yüksek (mimari)**

**Şu anki durum:** `supabase/migrations/0003_enable_rls_policies.sql` RLS'i açıyor ve şu türde politikalar tanımlıyor:

```sql
CREATE POLICY "Owner write for articles" ON articles FOR ALL USING (auth.uid()::text = author_id);
CREATE POLICY "Owner update for users" ON users FOR UPDATE USING (auth.uid()::text = id);
```

Ancak proje kimlik doğrulamasını **Firebase Auth** üzerinden yapıyor (`proje.md` Bölüm 1: "Kimlik Doğrulama: Firebase Authentication"), Supabase'in kendi Auth/GoTrue sistemini kullanmıyor. `auth.uid()`, yalnızca istek Supabase'in kendi JWT'siyle (bir Supabase oturumuyla) geldiğinde dolu bir değer döner; bu projede öyle bir oturum hiç kurulmuyor, dolayısıyla `auth.uid()` **her zaman NULL** döner ve yukarıdaki politikalar kimseye (author dahil) yazma izni vermez — pratikte hiç tetiklenmez, çünkü zaten hiçbir istek Supabase JWT'si taşımıyor.

Bunu önemsiz kılan asıl neden: `grep -rl "supabaseAdmin" src/app/api` **78/85** rotada eşleşiyor, `grep` ile anon client (`@/lib/supabase/client`) kullanan hiçbir API rotası bulunamadı (0 sonuç). Yani API katmanı zaten yazma/okuma işlemlerinin tamamına yakınını **service-role** (RLS'i bypass eden) anahtarla yapıyor.

**Bu neye yol açıyor:** RLS burada bir güvenlik sınırı değil, "orada duran ama devrede olmayan" bir katman. Gerçek yetkilendirme sınırı %100 Next.js API route kodunun elle yazdığı `if (decoded.uid !== resourceOwnerId)` kontrollerine dayanıyor. Bu, "defense in depth" yok demek — tek bir route'da unutulan bir sahiplik kontrolü, doğrudan yatay yetki atlaması (IDOR) anlamına gelir; RLS bunu yakalamaz.

**Ne yapılmalı:** İki yoldan biri: (a) Supabase RLS'i bu mimaride gerçek bir sınır yapmak isteniyorsa, Firebase idToken'ı Supabase'in `auth.jwt()` claim'lerine eşleyecek bir custom JWT/exchange akışı kurulmalı (Supabase üçüncü taraf JWT desteğini destekliyor) — ciddi bir mimari değişiklik; (b) ya da RLS'in şu anda **dokümantasyon amaçlı** olduğu kabul edilip enerji, API route'larındaki sahiplik/rol kontrollerinin sistematik olarak (ör. ortak bir `requireOwnership()` helper ile) test edilmesine yönlendirilmeli. Şu anda ikisi de yapılmıyor; en azından proje dokümantasyonuna ("RLS burada dekoratif, gerçek sınır API katmanıdır") bu gerçek açıkça yazılmalı ki gelecekteki bir geliştirici/agent "RLS zaten koruyor" varsayımıyla API'de kontrol atlamasın.

---

### 2.5 [KOD DOĞRULAMASI] — AI içerik moderasyonu üç ayrı noktada fail-open — **Orta-Yüksek**

**Şu anki durum:** `src/lib/moderation/nsfw-checker-server.ts` içinde üç ayrı hata yolu var, üçü de `isSafe: true` döndürüyor:

1. Model yüklenemezse (`getOrLoadServerModel()` hata verirse):
```ts
} catch (err) {
  console.error('NSFW model erişim hatası:', err);
  return { isSafe: true, highestProbability: 0, scannedFramesCount: 1 };
}
```
2. Sınıflandırma sırasında genel bir hata olursa (tensor işleme, vb.) aynı şekilde `isSafe: true` döner.
3. Gemini şiddet/silah kontrolü — API anahtarı tanımsızsa **veya** çağrı hata verirse:
```ts
if (!apiKey) { return { isSafe: true }; }
...
} catch (err) {
  console.warn('[Gemini Violence Check Warning]:', err);
  return { isSafe: true };
}
```

**Bu neye yol açıyor:** Üretim ortamında model dosyası indirilemezse, TensorFlow.js bir sebepten çökerse veya Gemini API'de geçici bir kesinti/kota aşımı olursa, sistem sessizce **tüm görselleri moderasyon yapılmamış şekilde güvenli sayıp** yayınlar — kullanıcıya veya adminlere herhangi bir uyarı gitmez, sadece `console.error`/`console.warn` loglanır. Bu, AdSense politika uyumluluğu ve platform itibarı açısından doğrudan risktir: tam da altyapı sorununun en olası olduğu yoğun trafik anlarında moderasyon devre dışı kalır.

**Ne yapılmalı:** Kritik moderasyon adımlarında (en azından nsfwjs katmanı) fail-open yerine fail-closed'a çekilmeli veya en azından hata durumunda içerik "beklemede/manuel inceleme" kuyruğuna düşürülmeli, admin'e bir uyarı (log toplama servisi/e-posta) gönderilmeli. Gemini katmanı için API anahtarı eksikliği bir "config hatası" olarak ayrı ele alınıp deploy öncesi zorunlu env-check'e eklenmeli.

---

### 2.6 [KOD DOĞRULAMASI] — Yükleme rotasında `folder` parametresi çağıran bağlama göre doğrulanmıyor — **Orta**

**Şu anki durum:** `src/app/api/upload/route.ts` içinde:

```ts
if (requestedFolder) {
  if (['videos', 'posts', 'thumbnails', 'spot', 'avatars', 'covers', 'article', 'clubs', 'projects'].includes(requestedFolder)) {
    targetFolder = requestedFolder as R2Folder;
  } ...
}
```

`folder` yalnızca sabit bir whitelist'e karşı kontrol ediliyor — hangi kullanıcının, hangi kaynağa (ör. bir kulübün kapak görseline, ya da bir projenin galerisine) yüklediğiyle **hiçbir ilişkilendirme/yetki kontrolü yapılmıyor**. Yani kimlik doğrulanmış herhangi bir kullanıcı, örneğin bir gönderi görseli yüklerken `folder=clubs` veya `folder=avatars` gönderebilir; R2'ye içerik yine yüklenir (fonksiyonel olarak "bozulmaz" çünkü R2 tarafı klasörler arası izin ayrımı yapmıyor), sadece dosya yanlış mantıksal klasöre düşer.

**Bu neye yol açıyor:** Doğrudan bir yetki ihlali değil (R2 bucket seviyesinde tüm klasörler zaten aynı erişim düzeyinde), ama (a) depolama düzenini/istatistiklerini bozabilir, (b) ileride "klasöre göre farklı moderasyon/CDN kuralı" gibi bir mantık eklenirse (ör. avatars için farklı boyut/oran kısıtı, clubs için ekstra onay adımı) bu kontrol o zaman fiilen bypass edilebilir hale gelir — çünkü kontrol noktası şu an sadece string whitelist, iş mantığı değil.

**Ne yapılmalı:** `folder` parametresi client'tan serbestçe alınmak yerine, her upload-tetikleyen özellik için sunucu tarafında sabitlenmeli (ör. `/api/clubs/[slug]/cover-upload` gibi bağlama özel bir endpoint, ya da mevcut `/api/upload` içine `context: 'club_cover', resourceId` gibi parametreler eklenip sunucu tarafında o kaynağın gerçekten o kullanıcıya ait/yetkili olduğu doğrulanmalı.)

---

### 2.7 [KOD DOĞRULAMASI] — SVG yüklemede içerik doğrulaması yüzeysel; Content-Type client'tan geliyor — **Orta**

**Şu anki durum:** `file-type` paketi SVG'nin binary imzasını bulamadığında (SVG düz metin olduğu için beklenen), kod şu basit kontrolü yapıyor:

```ts
} else if (file.type.toLowerCase() === 'image/svg+xml') {
  const svgHead = buffer.toString('utf-8', 0, 500);
  if (!svgHead.includes('<svg') && !svgHead.includes('<?xml')) {
    return NextResponse.json({ error: 'Geçersiz veya bozuk SVG dosya içeriği.' }, { status: 400 });
  }
}
```

Bu kontrol yalnızca dosyanın "bir SVG/XML gibi göründüğünü" doğruluyor; `<script>`, `onload=`, `onerror=`, `<foreignObject>` gibi aktif içerik için **hiçbir tarama yapmıyor**. Ayrıca `src/lib/storage/r2.ts` içindeki `uploadBufferToR2`, R2'ye `ContentType: contentType` olarak **client'ın bildirdiği** (doğrulanmamış) `file.type` değerini yazıyor:

```ts
const command = new PutObjectCommand({ Bucket: bucketName, Key: fileKey, Body: buffer, ContentType: contentType });
```

**Bu neye yol açıyor:** Kötü niyetli bir SVG (içine `<script>` gömülü) yüklenip `image/svg+xml` Content-Type'ıyla `pub-r2.ideora.com.tr` altında yayınlanabilir. Bu URL'ye **doğrudan üst seviye gezinme** (link paylaşımı, yeni sekmede açma) ile gidilirse SVG içindeki script tarayıcıda çalışır. Not: bu proje `document.cookie`/`Set-Cookie` kullanmıyor (grep ile doğrulandı — kimlik doğrulama tamamen Authorization header + localStorage token'a dayanıyor), bu yüzden bir oturum çalma riski **düşük**; asıl risk, `*.ideora.com.tr` alt alan adı altında barınan, marka güvenilirliğini kullanan bir **phishing/sosyal mühendislik** sayfası oluşturulabilmesi ve `ideora.com.tr` ana sayfasında `<iframe>`/`<object>` ile gömülmeye çalışılsa bile bunun CSP'nin `frame-src` direktifi (`'self'`, `firebaseapp.com`, `accounts.google.com` ile sınırlı) tarafından engellenecek olmasıdır — yani asıl saldırı yüzeyi "harici paylaşılan link", ana site içi gömme değil.

**Ne yapılmalı:** SVG içeriğinde `<script`, `on\w+=`, `javascript:`, `<foreignObject` gibi kalıpları arayan bir ek tarama eklenmeli (ya da daha basiti: kullanıcı SVG yüklemesine hiç izin verilmeyip yalnızca PNG/JPEG/WebP kabul edilmeli — çoğu sosyal platform bu yolu seçiyor). R2'ye yazılan `ContentType`, client beyanı yerine `file-type` ile **tespit edilen** MIME'a göre ayarlanmalı; SVG'ler için `Content-Disposition: attachment` başlığı eklenerek doğrudan tarayıcıda render değil indirme zorlanması da bir seçenek.

---

### 2.8 [KOD DOĞRULAMASI] — Zengin metin (TipTap HTML) yorum/entry akışlarında sanitizasyon tutarsız — **Düşük-Orta**

**Şu anki durum:** `sanitizeHtml()` şu rotalarda çağrılıyor: `projects` (create/update), `projects/[id]/comment`, `projects/[id]/updates/[updateId]/comment`, `article` (create/update), `forum/entry`, `forum/create`, `clubs` (create/update + `announcements`), `video/[id]/comment`. **Çağrılmadığı** yerler: `src/app/api/article/comments/route.ts` (makale yorumları — sadece `.trim().slice(0, 2000)` yapılıyor, HTML temizliği yok) ve `post_comments` tablosuna yazan bazı yollar.

Bunun pratik risk düzeyi, bu içeriğin **nasıl render edildiğine** bağlı: `grep -rn "dangerouslySetInnerHTML"` taraması, bu HTML'in render edildiği bileşenlerin (`article/page`, `forum/[topic-slug]/page`, `projeler/[id]/page`, `kulup/[slug]/page`, vb.) listesini veriyor ama **yorum bileşenleri bu listede yok** — yani makale yorumları muhtemelen React'in varsayılan otomatik escape'iyle düz metin olarak render ediliyor ve bu haliyle aktif bir XSS değil. Ancak bu, "şans eseri güvenli" bir durum; ileride bir geliştirici yorum render bileşenine `dangerouslySetInnerHTML` eklerse (ör. yorumlarda da zengin metin/emoji-render desteği eklemek için), o an itibarıyla makale yorumlarında saklı XSS oluşur.

**Bu neye yol açıyor:** Şu an aktif bir açık değil ama kırılgan bir varsayıma dayanıyor (render tarafının hep "güvenli" kalacağı varsayımı).

**Ne yapılmalı:** Tutarlılık için tüm kullanıcı girdisi alan `content`/`comment` alanlarında, girdi tipi ne olursa olsun (düz metin bile olsa) `sanitizeHtml()` veya en azından bir HTML-strip fonksiyonu **tek bir ortak noktadan** (ör. bir Zod/ortak validasyon şeması) geçirilmesi standart hale getirilmeli; "bu route HTML kabul etmiyor, o yüzden sanitize gerekmiyor" varsayımı proje büyüdükçe kırılgan.

---

### 2.9 [KOD DOĞRULAMASI] — Rapor/moderasyon kapsamı — kısmi kapsam tablosu

`grep` ile bulunan API rotaları: `api/user/report` (genel içerik/kullanıcı raporu), `api/admin/reports` (admin görünümü), `api/clubs/[slug]/reports` (kulüp-özel rapor). `report-modal.tsx` bileşeni şu sayfalarda kullanılıyor: gönderiler (`post-options-menu`, `post-detail-modal`, `app/page.tsx`, `gonderi/[id]`), makaleler (`article-interactions`), forum entry'leri (`forum/entry-list`), video yorumları (`video-comments-modal`), profiller (`[username]/profil-ana-icerik`), projeler (`projeler/[id]`).

**[BELİRSİZ — manuel kontrol gerekli]:** `api/user/report/route.ts`'in tek bir genel `content_type` parametresiyle mi çalıştığı, yoksa her içerik tipi için ayrı dallanma mı içerdiği; ve kulüp üyeleri, kulüp etkinlikleri gibi bazı tiplerin rapor kapsamında olup olmadığı bu oturumda satır satır doğrulanmadı (dosya içeriği tekil olarak okunmadı). Bu kalemin tam kapsam matrisi için `api/user/report/route.ts` dosyasının içeriğinin ayrıca incelenmesi önerilir.

---

## 3. Yasal & Sözleşme Bulguları

### 3.1 Veri sorumlusu kimliği: gerçek şahıs, tüzel kişilik değil — **[KOD/İÇERİK DOĞRULAMASI]**

**Sayfa ne diyor** (`src/app/sozlesmeler/kvkk/page.tsx`, madde 1 ve madde 2 civarı — paraphrase):
Metin, ideora'nın *"tamamen bağımsız bir öğrenci projesi"* olduğunu, herhangi bir ticari şirkete, resmi kuruma, vakfa, derneğe veya üniversiteye bağlı olmadığını, platformun tüzel bir kişiliğe değil kurucusu olan gerçek bir şahsa ait olduğunu ve KVKK kapsamındaki veri sorumlusu sıfatının bu şahsa ait olduğunu belirtiyor.

**Kodda/işte gerçekte ne oluyor:** Aynı sayfanın "Kişisel Verilerin Aktarıldığı Taraflar" bölümü (madde 5), veri aktarılan taraflar arasında **Google LLC (Google AdSense)**'i açıkça sayıyor: *"Platformun sürdürülebilirliğini sağlamak amacıyla kullanılan reklam hizmeti (reklam sunumu ve kişiselleştirilmesi için çerezler vasıtasıyla kullanım bilgisi toplanması)."* Ayrıca kod tabanında henüz `adsbygoogle`/`googlesyndication` script'i bulunamadı (`grep` sonucu boş) — yani AdSense şu an **canlıda aktif değil ama metinde zaten aktifmiş gibi/aktif olabilecek şekilde** anlatılıyor.

**Bu neye yol açıyor:**
- **KVKK m.16 / VERBİS açısından:** Gerçek kişi veri sorumluları için VERBİS kayıt yükümlülüğü, işlenen veri hacmine ve istisna kriterlerine göre değişir; bir üniversite öğrenci kitlesine (potansiyel olarak binlerce kullanıcı) hizmet veren, üçüncü taraf reklam ağı (AdSense) ile veri paylaşan bir platformun VERBİS istisnalarına (ör. yalnızca kendi çalışanı/hizmet aldığı kişilerin verilerini işleyen küçük işletme istisnası) girmesi olası değil — bu konu sitede hiç ele alınmamış, VERBİS kayıt durumu açıklanmamış.
- **Sözleşme ehliyeti açısından:** Kullanıcı Sözleşmesi, hukuken bir "tüzel kişilik" ile değil bir gerçek kişiyle (Ahmet Can Üzüm) akdedilmiş oluyor; bu, sorumluluk sınırlamalarının (ör. "ideora hiçbir sorumluluk kabul etmez" tarzı klozların) ticari bir şirket bünyesinde olduğundan çok daha zayıf koruma sağlaması, ve olası bir uyuşmazlıkta doğrudan gerçek şahsa karşı dava açılabilmesi anlamına gelir — kurucu için kişisel mali/hukuki risk.
- **"Bağımsız/kâr amacı gütmeyen" dili ile AdSense + genişleme planı arasındaki gerginlik:** Sayfa "ticari bir şirkete bağlı değildir" derken aynı sayfada "reklam hizmeti" ve maddede geçen sürdürülebilirlik/genişleme dili birlikte okunduğunda, kullanıcı nezdinde "gönüllü öğrenci projesi" ile "reklamla gelir eden platform" algısı arasında bir gerilim yaratıyor. Bu bir KVKK ihlali değil ama tüketici güveni/şeffaflık açısından risk taşıyor ve ilerideki bir Reklam Kurulu/tüketici şikâyetinde aleyhte yorumlanabilir.

**Ne yapılmalı:** (a) VERBİS kayıt yükümlülüğü bir hukuk danışmanına sorulup sonuç sitede netleştirilmeli; (b) "bağımsız öğrenci projesi" ifadesi, ticari bir reklam ağı kullanan ve büyüme/gelir hedefi olan bir platform için yanıltıcı olmayacak şekilde yeniden yazılmalı (ör. "öğrenciler tarafından kurulmuş, bağımsız işletilen bir platform; sürdürülebilirlik için sınırlı reklam geliri kullanılmaktadır" gibi daha nötr bir çerçeve); (c) uzun vadede platform bir şahıs şirketi/limited şirket bünyesine alınarak kurucunun kişisel risk maruziyeti azaltılmalı — bu son madde teknik değil, ticari/hukuki bir karar.

---

### 3.2 Kayıt onay kutusu: KVKK bilgilendirmesi ayrıldı ✅, ama Kullanıcı Sözleşmesi + Gizlilik Politikası hâlâ tek kutuda birleşik — **[KOD DOĞRULAMASI]**

**Şu anki durum:** `src/app/(auth)/kayit-ol/page.tsx` içinde KVKK Aydınlatma Metni artık **bilgilendirme amaçlı, checkbox'sız bir link** olarak ayrı gösteriliyor (bu, önceki turda konuşulan düzeltme — doğrulandı, gerçekten uygulanmış). Ancak hemen altında **tek bir checkbox**, iki farklı belgeyi aynı anda onaylatıyor:

```tsx
<label htmlFor="kvkkApproved" ...>
  <Link href="/sozlesmeler/kullanici-sozlesmesi">Kullanıcı Sözleşmesi'ni</Link> ve{' '}
  <Link href="/sozlesmeler/gizlilik-politikasi">Gizlilik Politikası'nı</Link> okudum, kabul ediyorum...
</label>
```

**Bu neye yol açıyor:** Kişisel Verileri Koruma Kurulu'nun tek-checkbox'a birden fazla farklı nitelikte belgeyi (sözleşme + politika) bağlama pratiğini eleştiren ilke kararları göz önüne alındığında, bu hâlâ sınırda bir uygulama. KVKK Aydınlatma Metni (bilgilendirme, onay gerektirmez) ile Kullanıcı Sözleşmesi (sözleşmesel rıza) ayrılmış olması olumlu bir adım, ama Gizlilik Politikası'nın da kendi ayrı onay mekanizmasına ihtiyacı olup olmadığı, politikanın içeriğine bağlı — eğer Gizlilik Politikası salt KVKK aydınlatmasının bir tekrarıysa ayrı checkbox gerekmeyebilir; eğer pazarlama/analitik gibi ek rıza gerektiren maddeler içeriyorsa (bkz. 3.4) o zaman bu bir sorun.

**Ne yapılmalı:** [BELİRSİZ — hukuki yorum gerekli] Bir KVKK danışmanına şu somut soru sorulmalı: "Gizlilik Politikası sayfası, KVKK Aydınlatma Metni'nden bağımsız/ek rıza gerektiren bir madde içeriyor mu (ör. pazarlama e-postası, üçüncü taraf reklam kişiselleştirmesi)? Eğer içeriyorsa Kullanıcı Sözleşmesi'nden ayrı bir checkbox gerekir." Kod tarafında hazırlık kolay: `kvkkApproved` state'i ikiye bölünüp (`termsApproved`, `privacyApproved`) iki ayrı checkbox render edilebilir.

---

### 3.3 İki (aslında üç) farklı gizlilik/KVKK sayfası — içerik çelişkisi yok ama SEO/bakım riski var — **[KOD DOĞRULAMASI]**

**Şu anki durum:** Üç ayrı sayfa tespit edildi: `src/app/sozlesmeler/gizlilik-politikasi/page.tsx`, `src/app/sozlesmeler/kvkk/page.tsx`, `src/app/gizlilik-ve-kvkk/page.tsx`. Üçüncüsü (`gizlilik-ve-kvkk`) 176 satırlık, JSON-LD FAQ şeması ağırlıklı bir sayfa (arama motoru/LLM cevap motorları için optimize edilmiş görünüyor — `foragents` sayfasıyla aynı desen). İçerik karşılaştırması:

- `gizlilik-ve-kvkk` sayfası AdSense'i **"kullanılabilir"** (olası/gelecek) diliyle anlatıyor: *"Platform sürdürülebilirliği için Google AdSense reklam hizmetini kullanabilir."*
- `sozlesmeler/kvkk` sayfası AdSense'i madde 5'te **kesin/şimdiki zaman** diliyle, aktarım tablosunda listeliyor.
- `gizlilik-ve-kvkk` sayfasında "bağımsız öğrenci projesi / gerçek şahıs veri sorumlusu" ifadesi **yer almıyor** — yani bu sayfa 3.1'de anlatılan çelişkiyi tekrarlamıyor, ama aynı zamanda veri sorumlusu kimliğini de hiç belirtmiyor (KVKK m.10 açısından zorunlu bir unsur eksik).

**Bu neye yol açıyor:** Üç ayrı sayfanın aynı konuyu farklı derinlik ve dille anlatması, ileride biri güncellenip diğeri unutulduğunda (tam da AdSense entegrasyonu canlıya alınırken olması beklenen bir senaryo) tutarsız/çelişkili yasal metin riski yaratır. `gizlilik-ve-kvkk` sayfasının veri sorumlusu kimliğini hiç belirtmemesi, bu sayfa tek başına okunduğunda KVKK m.10'un beş zorunlu unsurundan birini (veri sorumlusunun kimliği) eksik bırakıyor.

**Ne yapılmalı:** Ya üç sayfa tek bir kaynaktan (ör. bir MDX/JSON içerik dosyasından) render edilecek şekilde birleştirilmeli, ya da `gizlilik-ve-kvkk` sayfasının yalnızca bir SSS/özet sayfası olduğu ve asıl bağlayıcı metnin `sozlesmeler/kvkk` olduğu her ikisinde de açıkça belirtilip aralarında çapraz link kurulmalı.

---

### 3.4 5651 sayılı Kanun — bildirim-kaldırma (notice-and-takedown) mekanizması var, ama yanıt süresi/log tutma taahhüdü metinde yok — **[BELİRSİZ — kısmen kod, kısmen hukuk araştırması]**

**Şu anki durum:** `api/user/report`, `api/admin/reports`, `api/clubs/[slug]/reports` rotaları ve yaygın `report-modal.tsx` kullanımı, fiilen bir bildirim mekanizması olduğunu gösteriyor (Bölüm 2.9). `sozlesmeler/kvkk/page.tsx` madde 6'da trafik loglarının 5651 sayılı Kanun kapsamında **2 yıl** saklandığı belirtiliyor — bu doğru bir referans (5651 md. 8/A ve ilgili yönetmelik, trafik bilgisi saklama süresini düzenler).

**Bu neye yol açıyor / eksik olan:** Sitede, 5651 kapsamında yer sağlayıcı/içerik sağlayıcı sıfatıyla **bildirimlere ne kadar sürede yanıt verileceği**, kimin (hangi e-posta/rol) şikâyetleri işlediği, ve hangi içerik kategorilerinin (telif, kişilik hakları, vb.) hangi hukuki dayanakla kaldırılacağı gibi standart bir "İçerik Kaldırma Politikası" metni tespit edilemedi (sadece raporlama API'si ve genel KVKK/gizlilik metinleri var).

**Ne yapılmalı:** `sozlesmeler` altına ayrı bir "İçerik Politikası / Bildirim ve Kaldırma Prosedürü" sayfası eklenmesi, hem 5651 uyumu hem de AdSense'in UGC platformlarından beklediği "içerik moderasyon politikası açık ve erişilebilir olmalı" şartını netleştirir.

---

### 3.5 Çerez rızası: banner var ama hiçbir izleyici script'i o rızayı okumuyor — **[KOD DOĞRULAMASI]**

**Şu anki durum:** `src/components/ui/CookieConsent.tsx`, kullanıcının tercihini yalnızca `localStorage.setItem('zk_cookie_consent', ...)` ile saklıyor. Kod tabanında bu anahtarı **okuyup** ona göre bir script yükleyen/engelleyen başka bir yer bulunamadı (`grep` ile `zk_cookie_consent` sadece bu dosyada geçiyor). Ayrıca AdSense/Analytics script tag'i kod tabanında henüz yok — yani şu an teknik olarak "rızadan önce izleme başlıyor" durumu **yok**, çünkü izleme kodu hiç yok.

**Bu neye yol açıyor:** Şu an aktif bir ihlal değil, ama AdSense/GA eklenirken bu banner'ın gerçek bir "gate" (script yüklemeyi rıza sonrasına erteleyen mantık) olmadan bırakılması çok kolay bir hata — çoğu ekip banner'ı "zaten var" diye unutup script'i `layout.tsx`'e doğrudan ekler, bu da rıza öncesi izleme çerezi bırakılmasına yol açar (KVKK Kurulu'nun çerez rehberi ve GDPR benzeri prior-consent prensipleriyle çelişir).

**Ne yapılmalı:** AdSense/Analytics entegrasyonu yapılırken, script yükleme kodu doğrudan `zk_cookie_consent === 'accepted'` durumuna bağlı bir React component/hook (`<ConsentGate>` gibi) içine alınmalı; `layout.tsx`'e doğrudan `<script>` eklenmemeli. (Küçük bir isim notu: anahtar hâlâ `zk_` — eski "Zirve Kampüs" adından kalma — önem arz etmez ama marka tutarlılığı için `ideora_cookie_consent` gibi yeniden adlandırılabilir.)

---

## 4. Mimari / Tutarlılık Bulguları (Şema Migrasyonu Kalıntıları)

### 4.1 [KOD DOĞRULAMASI] — `likes_count` senkronizasyonu DROP edilmiş tabloları hedefliyor — **Yüksek (fonksiyonel bug)**

**Şu anki durum:** `supabase/migrations/0001_drop_legacy_schema.sql` içinde:
```sql
DROP TABLE IF EXISTS "projeler" CASCADE;
DROP TABLE IF EXISTS "gonderiler" CASCADE;
```
Ama `src/app/api/projects/[id]/like/route.ts` ve `src/app/api/projects/like/route.ts` içinde:
```ts
const targetTable = isPost ? 'gonderiler' : 'projeler';
...
await supabaseAdmin.from(targetTable).update({ likes_count: likeCount ?? 0 }).eq('id', projectId);
```
Bu `.update()` çağrısının dönen hata objesi **kontrol edilmiyor** (destructure edilip `error` değişkenine atanmıyor, sadece `await` ediliyor) — yani her beğeni/beğeni-geri-alma işleminde bu satır sessizce başarısız oluyor.

**Bu neye yol açıyor:** Asıl beğeni kaydı (`post_likes`/`project_likes` tablosu) doğru çalışıyor ve API yanıtı canlı `COUNT` sorgusundan doğru `likes_count` döndürüyor — yani kullanıcı arayüzünde **anlık** gösterilen sayı muhtemelen doğru. Ama `posts`/`projects` tablosundaki denormalize `likes_count` sütunu **hiçbir zaman güncellenmiyor** — bu sütunu okuyan herhangi bir başka sorgu (ör. "en çok beğenilen gönderiler" sıralaması, feed listeleme sorgusu, keşfet algoritması) hep `0` veya bayat bir değer görecektir. Aynı desen `src/app/api/clubs/[slug]/recruitments/route.ts` ve `src/app/api/clubs/[slug]/events/route.ts` içinde de yorum satırı düzeyinde ("gonderiler tablosundan temizle") görülüyor — oraların da ayrıca kontrol edilmesi gerekir.

**Ne yapılmalı:** `targetTable` mantığı `isPost ? 'posts' : 'projects'` olarak düzeltilmeli (doğru, mevcut tablo isimleri). Ayrıca projedeki **her** `supabaseAdmin.from(...).update(...)` çağrısının dönüş değerindeki `error` alanı kontrol edilip loglanmalı — şu anki gibi sessiz hatalar, tam da bu tür kalıntı-tablo buglarının fark edilmeden production'da kalmasına yol açıyor.

### 4.2 [KOD DOĞRULAMASI] — `user/posts` rotasında `gonderiler` fallback'i muhtemelen artık her zaman başarısız oluyor

**Şu anki durum:** `src/app/api/user/posts/route.ts` içinde, `posts` tablosuna yazma başarısız olursa `gonderiler` tablosuna fallback yapan bir blok var (satır ~188-192). `gonderiler` tablosu DROP edildiği için bu fallback artık **hiçbir zaman başarılı olamaz** — yalnızca orijinal hatanın üzerine ikinci, anlamsız bir hata daha ekliyor.

**Ne yapılmalı:** Bu ölü fallback bloğu tamamen kaldırılmalı; `posts` insert'i başarısız olduğunda kullanıcıya doğrudan anlamlı bir hata dönülmeli.

### 4.3 [KOD DOĞRULAMASI] — `gonderiler`/`projeler` referanslarının tam listesi (8 dosya)

```
src/app/api/user/posts/route.ts                         (fallback insert — 4.2)
src/app/api/projects/[id]/route.ts                       (isFromGonderilerTable — aşağıda not)
src/app/api/projects/[id]/like/route.ts                  (targetTable update — 4.1)
src/app/api/projects/[id]/recruitment/route.ts           (yorum satırı, kontrol edilmeli)
src/app/api/projects/like/route.ts                       (targetTable update — 4.1)
src/app/api/clubs/[slug]/recruitments/route.ts           (sistem gönderisi ekleme/temizleme — kontrol edilmeli)
src/app/api/clubs/[slug]/events/route.ts                 (sistem gönderisi ekleme/temizleme — kontrol edilmeli)
```

`projects/[id]/route.ts` içindeki `isFromGonderilerTable` değişkeni yalnızca bir bayrak olarak kullanılıyor gibi görünüyor (proje `projeler` tablosunda bulunamazsa "gonderiler tablosundadır" varsayımı yapılıyor) — bu satırın gerçek çalışma zamanı davranışı (hata mı fırlatıyor, sessizce mi geçiyor) ayrıca satır satır izlenmeli. **[BELİRSİZ — bu dosyanın tam akışı bu oturumda uçtan uca izlenmedi, sadece referans noktası doğrulandı.]**

**Ne yapılmalı:** Bu 8 dosyanın tamamı, önceki fazlarda (proje geçmişinizdeki Faz 1/Faz 2 çalışmasına ek olarak) tek tek taranıp `gonderiler`/`projeler` referansları ya kaldırılmalı ya da doğru tablo adlarıyla (`posts`/`projects`) değiştirilmeli. Bu, önceki "15 dosyada eski Türkçe isim kalıntısı" bulgusuyla aynı kategori bir sorunun (muhtemelen aynı listenin bir alt kümesi) hâlâ canlı kodda durduğunu gösteriyor.

---

## 5. Özellik Kapsamı — Kısmi Matris (grep ile doğrulanan kısım)

| İçerik Tipi | Like | Comment | Save/Collect | Report | Sanitize (yazma anında) |
|---|---|---|---|---|---|
| Gönderi (post) | ✅ `post_likes` | ✅ `post_comments` (bazı yollarda) | ✅ `article/save` benzeri `post/save` deseni (bkz. not) | ✅ (report-modal genel) | ⚠️ Karışık — ayrıca doğrulanmalı |
| Makale (article) | ✅ `articles/[id]/like` (rate-limit'li) | ✅ ama **sanitize yok** (2.8) | ✅ `article/save` | ✅ | ✅ `article/route.ts` |
| Forum entry | ✅ `forum/entry/like` (rate-limit **yok**) | (entry'nin kendisi = "comment" niteliğinde) | ✅ `saved_forum_threads` | ✅ | ✅ `forum/entry`, `forum/create` |
| Video | ✅ `video_likes` | ✅ `video/[id]/comment` (rate-limit **yok**) | — bulunamadı | ✅ | ✅ |
| Proje | ✅ (4.1'deki bug ile) | ✅ `projects/[id]/comment` | `collection/item` üzerinden genel | ✅ | ✅ |
| Proje güncellemesi | ✅ | ✅ | — | — bulunamadı | ✅ |
| Kulüp / etkinlik / ilan | — kısmi (grep'te `like` rotası bulunamadı) | — | — | ✅ `clubs/[slug]/reports` | ✅ (`announcements`) |

**Not:** Bu tablo, prompttaki 3.3 metodolojisinin **grep ile ulaşılabilen kısmıdır**; her hücrenin canlı sitede uçtan uca test edilmesi (yeni kullanıcı hunisi, gerçek tıklama akışı) bu oturumda yapılamadı — **[BELİRSİZ — manuel/canlı test gerekli]**. Boş bırakılan hücreler "kesinlikle yok" anlamına gelmez, sadece kullanılan grep desenleriyle bulunamadı; farklı bir isimlendirme kullanıyor olabilirler (ör. video kaydetme `saved_videos` yerine başka bir tabloda olabilir).

---

## 6. Kullanılabilirlik (UX) ve Cihaz/Görünüm Bulguları — Kapsam Sınırlaması

Bu oturumda **canlı siteye (ideora.com.tr) etkileşimli erişim veya farklı viewport genişliklerinde render alma imkânı yoktu** — bu yüzden orijinal denetim promptunun 3.4 ve 3.6 bölümlerini talep edildiği gibi "ekran görüntüsü düzeyinde somutlukta" dolduramam; bunu yapmış gibi davranmak, kuralların açıkça yasakladığı türde bir uydurma olurdu.

Koddan çıkarılabilen, doğrulanmış sinyaller:

- **`100dvh` hiç kullanılmıyor, `h-screen`/`100vh` deseni 21 dosyada var** ([KOD DOĞRULAMASI], `grep -rln "h-screen\|100vh" src`). iOS Safari'de adres çubuğu açılıp kapandığında `100vh`'nin gerçek görünür alanı yanlış hesaplaması bilinen bir sorundur; bu 21 dosyanın hangilerinin tam ekran modal/form olduğu (post oluşturma modalı, giriş/kayıt sayfaları gibi klavye açıldığında kritik olan yerler) tek tek incelenmeli. **[BELİRSİZ — canlı iPhone testi olmadan bu gerçekten görsel bir hataya yol açıyor mu net değil, ama risk deseni koddan doğrulanabilir düzeyde mevcut.]**
- **`safe-area-inset` / `env(safe-area-inset-*)` hiç kullanılmıyor** (0 sonuç). Eğer alt navigasyon çubuğu `fixed`/`sticky` konumlandırılmışsa, bu iPhone'larda (özellikle Dynamic Island/home-indicator'lı modellerde) alt navigasyonun ekranın en altına, sistem home-indicator şeridinin **arkasına/üstüne** çakışacak şekilde oturmasına yol açabilir. Bu bulgu da grep ile tespit edilen bir "risk deseni"dir, canlı ekran görüntüsüyle doğrulanmadı.
- **`public/sw.js` (service worker) mevcut** — PWA/önbellekleme davranışı var demektir; stale-content veya install-prompt davranışının test edilmesi gerektiği doğru, ama bu oturumda içeriği okunmadı/test edilmedi. **[BELİRSİZ]**

**Ne yapılmalı:** Bu bölümün asıl değerli hale gelmesi için ya (a) Claude'a tarayıcı/gerçek cihaz erişimi olan bir oturumda bu sayfa×cihaz matrisi ayrıca çalıştırılmalı, ya da (b) ekibinizden birinin gerçek bir iPhone Safari + Android Chrome'da yukarıdaki 8 sayfayı gezip ekran görüntüsü toplaması, sonra bu görüntülerin ayrı bir turda değerlendirilmesi önerilir.

---

## 7. Öncelikli Yol Haritası

**Kısa vade (1-2 hafta, düşük efor / yüksek etki):**
1. `projects/[id]/like` ve `projects/like` içindeki `targetTable` düzeltmesi (`gonderiler`→`posts`, `projeler`→`projects`) — 4.1
2. `user/posts` içindeki ölü `gonderiler` fallback'inin kaldırılması — 4.2
3. Ban işlemine `revokeRefreshTokens` eklenmesi + `verifyIdToken(token, true)` — 2.1
4. `auth/register`, `auth/reset-password-token`, ve tüm like/comment uçlarına temel rate limit eklenmesi — 2.2
5. Kalan 6 dosyadaki `gonderiler`/`projeler` referanslarının taranıp temizlenmesi — 4.3

**Orta vade (mevcut Faz 2/Faz 3 çalışmanızla birlikte, birkaç hafta):**
6. Tüm yazma rotalarına merkezi `assertActiveUser()` (ban/status) kontrolü eklenmesi — 2.1
7. CSP'den `'unsafe-inline'`/`'unsafe-eval'`'in kaldırılması (nonce tabanlı geçiş) — 2.3
8. SVG yükleme için ya tam kapatma ya da aktif-içerik taraması eklenmesi; R2 `ContentType`'ın tespit edilen MIME'a göre ayarlanması — 2.7
9. AI moderasyon hata yollarının fail-closed'a çekilmesi veya admin uyarısı eklenmesi — 2.5
10. `folder` parametresinin bağlama göre sunucu tarafında doğrulanması — 2.6

**Uzun vade (mimari/hukuki, AdSense canlıya alınmadan önce tamamlanmalı):**
11. KVKK/Gizlilik sayfalarının tekleştirilmesi ve "bağımsız öğrenci projesi" dilinin ticari gerçekliğe uygun hale getirilmesi; VERBİS durumunun netleştirilmesi — 3.1, 3.3
12. Çerez rızasının gerçek bir "gate" haline getirilmesi (AdSense/Analytics script'i rızaya bağlanmadan eklenmemeli) — 3.5
13. RLS'in mimari olarak gerçek bir sınır mı yoksa dokümantasyon amaçlı mı kalacağının netleştirilmesi ve buna göre ya Firebase↔Supabase JWT köprüsü kurulması ya da API katmanı sahiplik kontrollerinin sistematik test edilmesi — 2.4
14. Kurucunun kişisel hukuki/mali riskini azaltmak için tüzel kişilik yapısına geçiş değerlendirmesi — 3.1

---

*Bu rapordaki her bulgu, bu oturumda gerçekten okunan dosya yollarına ve alıntılanan kod satırlarına dayanmaktadır. "[BELİRSİZ]" olarak işaretlenen kalemler, ya bu oturumda erişilemeyen bir yeteneği (canlı tarayıcı/cihaz testi) gerektiriyor ya da tek bir dosyanın uçtan uca akışının bu oturumda tam izlenmediği anlamına geliyor — bunlar tahmin olarak değil, sonraki adımda kontrol edilmesi gereken açık noktalar olarak sunulmuştur.*
