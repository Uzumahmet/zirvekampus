# IDEORA — Kapsamlı Kod, Ürün, Güvenlik ve Hukuk Denetim Raporu

**Rapor tarihi:** 16 Ağustos 2026  
**İncelenen ürün:** [ideora.com.tr](https://ideora.com.tr)  
**İncelenen kod tabanı:** `/home/ubuntu/ideora_review/project`  
**Hazırlayan:** Manus AI  
**Kapsam:** Güvenli kod incelemesi, canlı ürün/UX gözlemi, Türk teknoloji ve internet hukuku uyum analizi, mimari tutarlılık, özellik kapsamı ve çapraz cihaz değerlendirmesi.

> **Önemli sınır:** Bu belge teknik ve ürün denetimidir; avukat görüşü, VERBİS başvuru kararı, vergi görüşü veya bağlayıcı hukuki mütalaa değildir. Hukuki sonuç doğurabilecek adımlar, Türkiye’de teknoloji ve KVKK alanında çalışan bir avukatla; özellikle veri sorumlusu kimliği, VERBİS, 5651, 6563 ve reklam/çerez uygulaması bakımından son kez doğrulanmalıdır.

## Doğrulama etiketi ve yöntem

Bu raporda her bulgu, promptta istenen güven seviyelerinden biriyle etiketlenmiştir. **[KOD DOĞRULAMASI]**, yürütülen kaynak kodunun okunmasıyla; **[CANLI SİTE DOĞRULAMASI]**, ideora.com.tr üzerinde belirli URL ve adımlarla; **[HER İKİSİ]**, her iki kanıt türü birlikte; **[BELİRSİZ — manuel kontrol gerekli]**, kaynakta güçlü işaret bulunmasına rağmen üretim veritabanı, gerçek mobil cihaz, kişisel hesap veya yıkıcı olmayan canlı test olmadan kesinleştirilemeyen durumlar için kullanılmıştır.

Kod denetiminde API rotaları, `dangerouslySetInnerHTML`, ortam değişkenleri, admin rotaları, ID/slug rotaları, rate-limit çağrıları, upload/moderasyon, ban enforcement, RLS/service-role kullanımı, rapor kapsamı, CSP ve service worker tarandı. Canlı incelemede ana sayfa, keşfet, forum, forum konu URL’si, makale listesi ve detay URL’si, projeler, proje detay, kulüpler, giriş, ayarlar yönlendirmesi, profil, KVKK, gizlilik ve ayrı gizlilik/KVKK sayfası açıldı. Public kullanıcı hesabı, gerçek e-posta/OTP, canlı admin hesabı, gerçek iPhone Safari veya Android cihazı kullanılmadı; bu nedenle bu adımların sonucu raporda açıkça belirsiz bırakıldı.

---

# 1. Yönetici Özeti

İdeora’nın ürün fikri ve kod kapsamı güçlüdür; ancak promptta belirtilen **for-profit, AdSense destekli ve üniversite öğrencilerine yönelik ölçeklenebilir ürün** standardıyla karşılaştırıldığında güvenlik ve yönetişim borcu üretime geçişten önce kapatılmalıdır. En acil riskler, `src/app/api/video/route.ts` içindeki DELETE rotasının kimlik veya sahiplik kontrolü olmadan video ve R2 medyası silebilmesi; `src/app/api/upload/delete/route.ts` rotasının geçerli token dışında dosyanın kullanıcıya ait olduğunu doğrulamaması; editör rolündeki kullanıcının `role: "admin"` göndererek admin atayabilmesi; OTP doğrulama kaydının `is_verified=false` ile sınırlandırılmadan tekrar kullanılabilmesi; cihaz oturum tokenının timestamp taşımasına rağmen yaş/son kullanma kontrolü yapmaması; moderasyonun model/API hatasında içeriği güvenli kabul etmesi; ve rate-limit katmanının hem hata durumunda fail-open hem de atomik olmayan count-then-insert modeliyle çalışmasıdır. Canlı üründe ayrıca forum listesindeki `Burs` linkinin 404’e, makale kartının beklenmedik hata ekranına, proje detayının uzun spinner’a ve kulüpler sayfasının uzun loading durumuna düşmesi doğrulanmıştır. Hukuk tarafında KVKK sayfası gerçek kişi veri sorumlusunu ve bağımsız öğrenci projesini açıkça belirtmekle birlikte, aynı metin AdSense, Google, Supabase ve Cloudflare aktarımını da anlatıyor; cookie banner yalnızca `localStorage` tercihi kaydediyor, kabul/reddet kararını reklam/analitik script yükleme politikasına bağlayan bir mekanizma görünmüyor. **Net karar:** Proje bırakılmamalı; fakat yeni özellik ve reklam büyümesinden önce kritik yetki açıkları, moderasyon/rate-limit çekirdeği, gerçek rıza yönetimi, veri sorumlusu kimliği ve canlı route/UX kırıkları düzeltilmelidir.

| Öncelik | Bulgu | İş etkisi | Etiket |
|---|---|---|---|
| Kritik | Video DELETE ve upload-delete sahiplik kontrolleri eksik | Yetkisiz içerik/R2 silme ve veri bütünlüğü kaybı | [KOD DOĞRULAMASI] |
| Kritik | Editörün doğrudan admin rolü atayabilmesi | Ayrıcalık yükseltme, admin paneli ve veri erişiminin ele geçirilmesi | [KOD DOĞRULAMASI] |
| Yüksek | Moderasyon hata durumunda fail-open; SVG için sınırlı içerik kontrolü | Uygunsuz veya kötü amaçlı medya yükleme riski | [KOD DOĞRULAMASI] |
| Yüksek | OTP replay, süresiz device-token, merkezi ban enforcement eksikliği | Hesap ele geçirme, ban bypass ve güvenlik politikasının uygulanmaması | [KOD DOĞRULAMASI] |
| Yüksek | Rate-limit fail-open, atomik değil; tablo kolonları şemayla uyuşmuyor olabilir | OTP, upload, AI ve rapor abuse maliyeti; üretimde rate limitin sessizce devre dışı kalması | [KOD DOĞRULAMASI] + [BELİRSİZ — manuel kontrol gerekli] |
| Yüksek | KVKK/çerez metni ile gerçek teknik rıza akışı arasında fark | Açık rıza, aydınlatma ve üçüncü taraf reklam/analitik aktarımı bakımından uyum riski | [HER İKİSİ] |
| Yüksek | Gerçek kişi veri sorumlusu, bağımsız proje ve ticari/AdSense anlatımı netleştirilmemiş | Sorumluluk, sözleşme tarafı, VERBİS ve reklam uyumu bakımından belirsizlik | [HER İKİSİ] |
| Orta | Forum detay, makale detay, proje/kulüp loading ve dil tutarsızlıkları | Yeni kullanıcı akışında güven ve dönüşüm kaybı | [CANLI SİTE DOĞRULAMASI] + [KOD DOĞRULAMASI] |
| Orta | Like/save/report kapasitesi içerik türleri arasında kopuk | Kullanıcının yaptığı eylemin kalıcı olmaması veya sessizce başarısız olması | [KOD DOĞRULAMASI] |
| Orta | Service worker API cache’i 24 saat stale-while-revalidate | Like/comment/delete sonrası bayat içerik gösterimi | [KOD DOĞRULAMASI] |

---

# 2. Güvenlik Bulguları

## S-01 — Video silme rotasında kimlik ve sahiplik kontrolü yok — Kritik

**Etiket: [KOD DOĞRULAMASI]**  
**Kanıt:** `src/app/api/video/route.ts:145-165`.

**Şu anki durum:** DELETE metodu `id` query parametresini alıyor, ardından admin Supabase istemcisiyle videoyu çekiyor, R2 medyasını siliyor ve veritabanı satırını siliyor. İlgili kod şöyledir:

> ```ts
> export async function DELETE(req: NextRequest) {
>   const { searchParams } = new URL(req.url);
>   const videoId = searchParams.get('id');
>   const supabase = createSupabaseAdmin();
>   const { data: video } = await supabase
>     .from('videos').select('*').eq('id', videoId).maybeSingle();
>   if (video) {
>     await extractAndDeleteR2Media(video);
>     await supabase.from('videos').delete().eq('id', videoId);
>   }
>   return NextResponse.json({ success: true });
> }
> ```

Bu kod aralığında bearer token çıkarma, Firebase token doğrulama, kullanıcının video sahibi olup olmadığını kontrol etme veya admin/editor istisnası uygulama bulunmuyor. Yıkıcı canlı DELETE çağrısı yapılmadı; bu nedenle gerçek üretim silme etkisi canlı olarak sınanmadı.

**Bu neye yol açıyor:** Rota dışarıdan erişilebilir durumdaysa video ID’sini bilen bir kişi başka bir kullanıcının videosunu ve ilişkili R2 medya dosyalarını silebilir. Üretim uygulamasında bu yalnızca tek bir kaydın kaybı değil, kullanıcı güveni, içerik sürekliliği, moderasyon delili ve veri bütünlüğü kaybıdır. Service-role istemcisi RLS’yi bypass ettiği için unutulan API kontrolünü veritabanı katmanı telafi etmeyebilir.

**Ne yapılmalı:** Ortak bir `requireAuthAndResourceAccess()` yardımcısı eklenmeli; token doğrulanmalı, video satırı `id + user_id` veya güvenli admin/editor politikasıyla sorgulanmalı, R2 silme yalnızca sahiplik doğrulamasından sonra yapılmalı, DB ve R2 işlemleri için idempotent/audit-log’lu silme akışı kurulmalı ve rotaya otomatik negatif testler eklenmelidir. Cevap gövdesi, yetkisi olmayan kullanıcıya kaydın varlığı hakkında da bilgi vermemelidir.

## S-02 — Yüklenen dosya silmede kullanıcı sahipliği doğrulanmıyor — Kritik

**Etiket: [KOD DOĞRULAMASI]**  
**Kanıt:** `src/app/api/upload/delete/route.ts:6-28`, `src/lib/storage/r2.ts:119-140`.

**Şu anki durum:** Rota Firebase tokenın geçerli olmasını kontrol ediyor; fakat doğrulanan UID kullanılmıyor. Gövdeden gelen `fileKey || url` doğrudan `deleteObjectFromR2()` fonksiyonuna aktarılıyor:

> ```ts
> const token = extractBearerToken(req.headers.get('Authorization'));
> await verifyFirebaseToken(token);
> const { url, fileKey } = await req.json().catch(() => ({}));
> const targetPath = fileKey || url;
> const deleted = await deleteObjectFromR2(targetPath);
> return NextResponse.json({ success: deleted });
> ```

**Bu neye yol açıyor:** Geçerli hesabı olan fakat başka kullanıcıya ait `fileKey` veya URL’yi bilen bir istemci, dosya sahipliği ayrıca doğrulanmadan R2 delete isteği gönderebilir. Rastgele dosya adları nedeniyle keşif kolaylığı sınırlı olabilir; yine de güvenlik sınırı “adı bilmek zor” değil “kaynak sahibi olmak” olmalıdır.

**Ne yapılmalı:** Yükleme kayıtları kullanıcı UID’si, klasör, resource type ve resource ID ile ilişkili ayrı bir tabloya yazılmalı; delete rotası `uid + fileKey` sahiplik sorgusu yapmalı; URL’den key parse edilirken yalnızca izin verilen bucket/host kabul edilmeli; R2 silme servisi URL’yi key kabul etmeden önce canonicalize etmelidir. Silme işlemi loglanmalı ve kullanıcıya ait olmayan key’ler 403 dönmelidir.

## S-03 — Editör doğrudan admin rolü atayabiliyor — Kritik

**Etiket: [KOD DOĞRULAMASI]**  
**Kanıt:** `src/app/api/admin/applications/route.ts:79-96,101-133`.

**Şu anki durum:** POST rotası çağıranın rolünü `['admin', 'editor']` olarak kabul ediyor. Body’den gelen `role`, `author`, `editor` veya `admin` ise kabul ediliyor; başvuru onaylanınca bu rol kullanıcıya yazılıyor:

> ```ts
> if (userError || !user || !['admin', 'editor'].includes(user.role)) {
>   return NextResponse.json({ error: 'Bu işlem için yetkiniz bulunmamaktadır.' }, { status: 403 });
> }
> const targetRole = (role && ['author', 'editor', 'admin'].includes(role)) ? role : 'author';
> // ...
> if (status === 'approved') {
>   await supabaseAdmin.from('users')
>     .update({ role: targetRole }).eq('id', app.user_id);
> }
> ```

**Bu neye yol açıyor:** UI, admin seçeneğini gizlese bile doğrudan HTTP isteğiyle editor `role: "admin"` gönderebilir. Bu, admin paneli, kullanıcı yönetimi, raporlar, toplu e-posta ve veri erişim yetkilerinin zincirleme ele geçirilmesine yol açabilecek ayrıcalık yükseltmedir.

**Ne yapılmalı:** Admin rolü atama koşulu yalnızca `user.role === 'admin'` olmalı; editor yalnızca `author` veya açıkça izin verilen sınırlı rolü atayabilmeli. Ayrıca rol değişikliği ayrı, audit-log’lu ve mevcut admin onaylı bir endpoint olmalı; role enum, hedef rol ve çağıranın rolü server-side policy ile kontrol edilmelidir. Bu rota için editor/admin sınırlarını kanıtlayan entegrasyon testleri yazılmalıdır.

## S-04 — Ban/askı durumu API katmanında merkezi olarak uygulanmıyor — Yüksek

**Etiket: [KOD DOĞRULAMASI]**  
**Kanıt:** `src/app/api/admin/users/ban/route.ts:85-99` status/ban alanlarını güncelliyor; `src/app/api/auth/me/route.ts:44-107` durumu kontrol ediyor; normal içerik, yorum, like, upload ve rapor rotalarının çoğunda aynı kontrol bulunmuyor. `src/app/providers.tsx` esas olarak `/api/auth/me` 403 olunca sign-out yapıyor.

**Şu anki durum:** Admin ban rotası veritabanında `status`, `account_status`, `banned_until` ve askı alanlarını değiştiriyor. Ancak API rotalarının ortak auth guard’ı bu alanları her istekte yeniden denetlemiyor. Geçerli Firebase tokenı olan bir istemci, UI sign-out yapmadan önce doğrudan başka API rotalarını çağırmayı deneyebilir.

**Bu neye yol açıyor:** Ban/askı politikası kullanıcı arayüzünün davranışına indirgenmiş olur; doğrudan HTTP çağrısı yapan istemci, eski Firebase tokenı geçerli kaldığı sürece içerik üretmeye, like/comment/upload yapmaya veya başka mutasyonları sürdürmeye çalışabilir. Bu, moderasyon kararının fiilen uygulanmaması ve tekrarlayan abuse riskidir.

**Ne yapılmalı:** `verifyFirebaseToken()` sonrasında kullanıcı kaydını ve `account_status/banned_until` değerini her korumalı mutation için ortak middleware/helper ile denetleyin. Ban halinde Firebase refresh token revoke veya kısa ömürlü server session yaklaşımı değerlendirilmelidir. Admin ban işlemi cache/session invalidation ve audit log ile birlikte yürütülmelidir.

## S-05 — Rate limit fail-open, atomik değil ve şema uyumsuzluğu var — Yüksek

**Etiket: [KOD DOĞRULAMASI] + [BELİRSİZ — manuel kontrol gerekli]**  
**Kanıt:** `src/lib/rate-limit.ts:13-46`, `supabase/schema_full.sql:519-525`.

**Şu anki durum:** Yardımcı fonksiyon `rate_limits.identifier` üzerinde pencere içi kayıt sayıyor; DB count hatasında isteği serbest bırakıyor ve sayım ile insert arasında transaction/unique atomic increment yok:

> ```ts
> if (countError) {
>   return { success: true, remaining: limit, resetTime: now + windowMs };
> }
> // ...
> const currentCount = count || 0;
> if (currentCount >= limit) return { success: false, ... };
> await supabaseAdmin.from('rate_limits')
>   .insert({ identifier, created_at: new Date().toISOString() });
> ```

Kaynak şemada `rate_limits` tanımı `key`, `count`, `reset_at`, `created_at` alanlarını gösterirken helper `identifier` alanını kullanıyor. Üretim Supabase şeması bu oturumda sorgulanamadı; dolayısıyla kolon uyuşmazlığının canlıda kesinleştiği iddia edilmiyor.

**Bu neye yol açıyor:** DB geçici hata verdiğinde veya `identifier` gerçekten yoksa OTP, upload, AI summary, report veya diğer hassas endpoint’ler rate limit olmadan çalışabilir. Count-then-insert modeli eşzamanlı burst isteklerinde sınırın aşılmasına izin verebilir. `x-forwarded-for` değerinin güvenilir proxy tarafından overwrite edilip edilmediği de dağıtıma bağlıdır.

**Ne yapılmalı:** Supabase RPC/transaction ile atomic increment, `key + window` unique constraint ve TTL temizleme kullanılmalı; güvenlik açısından hassas endpointlerde DB rate-limit hatası fail-closed veya kontrollü kısa devre politikasıyla ele alınmalıdır. Üretim schema migration’ı helper ile birebir eşleştirilmeli. IP yalnızca güvenilir reverse proxy’den alınmalı; UID+IP+endpoint birleşik anahtarları ve abuse alert’leri kullanılmalıdır.

## S-06 — Moderasyon model/API hatasında içerik güvenli kabul ediliyor; SVG ayrıştırma zayıf — Yüksek

**Etiket: [KOD DOĞRULAMASI]**  
**Kanıt:** `src/lib/moderation/nsfw-checker-server.ts:91-95,136-140,157-167,233-239,350-356`; `src/app/api/upload/route.ts:59-104`.

**Şu anki durum:** Gemini anahtarı yoksa, Gemini çağrısı hata verirse, NSFW modeli yüklenemezse veya genel tarama hatası olursa checker `isSafe: true` döndürüyor:

> ```ts
> if (!apiKey) return { isSafe: true };
> // catch
> return { isSafe: true };
> // NSFW model erişim hatası
> return { isSafe: true, highestProbability: 0, scannedFramesCount: 1 };
> ```

Upload route binary MIME kontrolünden sonra SVG’ye özel olarak yalnızca ilk 500 byte içinde `<svg` veya `<?xml` arıyor; ardından `classifyImageServer(buffer)` çağırıyor. SVG’nin sanitize edilmesi, rasterize edilmesi veya script/event/harici kaynakların çıkarılması bu akışta görünmüyor.

**Bu neye yol açıyor:** Dış model/anahtar/decoding hatası içerik yayınını durdurmak yerine içeriği güvenli sayar. SVG text/XML olduğu için classifier hata yoluna düşerse script, event handler, harici kaynak veya polyglot içerik riski gerçek depolama/yayın katmanına taşınabilir. Canlı dosya yükleme deneyi yapılmadı; bu nedenle exploitability üretimde test edilmedi.

**Ne yapılmalı:** Moderasyon sonucu `safe | unsafe | pending | error` olarak modellenmeli; `error` durumunda medya karantinaya alınmalı ve görünür yayın engellenmelidir. SVG kabul edilmiyorsa doğrudan reddedilmeli; kabul ediliyorsa güvenilir parser ile whitelist sanitize edilmeli ve SVG rasterize edilerek servis edilmelidir. MIME, magic-byte, extension ve gerçek decode kontrolleri birlikte uygulanmalı; upload sonrası R2 public URL’ye geçmeden önce dosya içeriği tekrar doğrulanmalıdır.

## S-07 — Upload klasörü çağıran bağlama server-side bağlanmıyor — Orta/Yüksek

**Etiket: [KOD DOĞRULAMASI]**  
**Kanıt: `src/app/api/upload/route.ts:38-40,128-135`.

**Şu anki durum:** İstemciden gelen `folder` değeri, `videos`, `posts`, `thumbnails`, `spot`, `avatars`, `covers`, `article`, `clubs`, `projects` listesinden seçilerek doğrudan hedef klasör oluyor:

> ```ts
> const requestedFolder = formData.get('folder') as string | null;
> if (requestedFolder && allowedFolders.includes(requestedFolder)) {
>   targetFolder = requestedFolder as R2Folder;
> }
> ```

Calling context, örneğin “profil avatarı yükleme” çağrısının gerçekten avatar route’undan gelip gelmediği veya resource ownership DB ile eşleştirilmiyor.

**Bu neye yol açıyor:** Rastgele dosya adı başka kullanıcı dosyasının üzerine yazma olasılığını azaltıyor; yine de yetkili bir kullanıcı sınıflandırılmış `avatars`, `article` veya `projects` alanına doğrudan dosya yazabilir. Bu, veri ayrımı, retention, CDN policy ve sonraki resource binding kontrollerinin aşılmasıdır.

**Ne yapılmalı:** Klasör seçimi istemciden kabul edilmemeli; endpoint/action context server-side belirlenmeli. Upload intent/resource ID ile birlikte DB’de yetki doğrulanmalı. Avatar, article, project ve club için ayrı policy ve maksimum boyut/format setleri kullanılmalıdır.

## S-08 — Video presign istemciden gelen boyut/süreye güveniyor — Yüksek

**Etiket: [KOD DOĞRULAMASI]**  
**Kanıt: `src/app/api/video/presign/route.ts:59-86`.

**Şu anki durum:** `fileSize` ve `durationSeconds` request body’den geliyor; `fileSize` yoksa boyut denetimi atlanıyor, `durationSeconds` gerçek dosya üzerinde server-side ölçülmeden kontrol ediliyor. Presigned URL sonrası dosya doğrudan R2’ye yazılıyor.

**Bu neye yol açıyor:** İstemci sahte süre/boyut göndererek ilan edilen video limitlerini aşabilir; presign akışı normal upload route’unun magic-byte ve moderasyon savunmalarını by-pass eden ikinci bir medya giriş kanalı hâline gelebilir. Gerçek dosya süresi ve içerik sınıfı üretim storage’a yazılmadan doğrulanmadığı için abuse ve maliyet riski vardır.

**Ne yapılmalı:** Presign yalnızca kısa ömürlü, tek kullanımlık staging key üretmeli. R2 object-created event veya upload sonrası server worker gerçek byte size, MIME, decode edilebilirlik, duration ve moderasyon sonucunu doğrulamalı; doğrulanmayan medya public CDN’e taşınmamalıdır. `durationSeconds` istemci alanı yalnızca UI ön doğrulaması olarak kullanılmalıdır.

## S-09 — OTP doğrulama kaydı tekrar kullanılabilir — Yüksek

**Etiket: [KOD DOĞRULAMASI]**  
**Kanıt: `src/app/api/auth/send-code/route.ts:100-113`, `src/app/api/auth/verify-code/route.ts:35-64`.

**Şu anki durum:** Kod 6 haneli `Math.random()` ile üretiliyor ve bir saate kadar geçerli kaydediliyor. Verify sorgusu email+code+type ile son kaydı arıyor, fakat `is_verified=false` koşulu yok:

> ```ts
> .eq('email', cleanEmail)
> .eq('code', cleanCode)
> .eq('type', 'register')
> // is_verified=false filtresi yok
> ```

Sonra `is_verified: true` yazılıyor; ancak sonraki doğrulamada aynı kayıt tekrar bulunabiliyor.

**Bu neye yol açıyor:** Kod ele geçirildiğinde expiry süresi içinde replay yapılabilir. Endpoint deneme sayısını ayrıca sınırlamıyorsa OTP brute-force ve hesap/profil kaydı abuse riski artar.

**Ne yapılmalı:** Kod `crypto.randomInt()` ile üretilmeli, hash olarak saklanmalı, verify sorgusu `is_verified=false` ve expiry koşulunu DB seviyesinde içermeli; başarılı doğrulama atomik tüketilmeli. Email/IP/device bazlı deneme sınırı, lockout ve generic response uygulanmalıdır.

## S-10 — Device token timestamp taşıyor fakat expiry doğrulanmıyor — Yüksek

**Etiket: [KOD DOĞRULAMASI]**  
**Kanıt: `src/app/api/auth/device-session/route.ts:7-11`, `src/app/api/auth/device-login/route.ts:7-22`.

**Şu anki durum:** Device session token timestamp ile imzalanıyor; device-login doğrulaması yalnızca üç parçayı, UID eşleşmesini ve HMAC’i kontrol ediyor:

> ```ts
> const [userId, timestampStr, hmac] = parts;
> if (userId !== targetUid) return false;
> const expectedHmac = crypto.createHmac('sha256', DEVICE_SECRET)
>   .update(`${userId}:${timestampStr}`).digest('hex');
> return crypto.timingSafeEqual(bufActual, bufExpected);
> ```

`timestampStr` yaş/expiry karşılaştırmasında kullanılmıyor.

**Bu neye yol açıyor:** Token bir kez ele geçirilirse, tokenın kendisi HMAC olarak doğru kaldığı sürece süresiz yeniden custom token üretme kapısı olabilir. Firebase custom tokenın ömrü device tokenın yeniden kullanılabilirliğini sınırlamaz.

**Ne yapılmalı:** Timestamp için net TTL ve clock-skew toleransı uygulanmalı; token nonce/jti tek kullanımlı veya rotate edilebilir olmalı; server-side device session kaydı revoke/last-used ile tutulmalı. Hesap şifresi değişikliği, ban ve logout sonrası bütün device tokenlar iptal edilmelidir.

## S-11 — Anonim AI özet endpoint’i maliyet abuse’ına açık — Orta/Yüksek

**Etiket: [KOD DOĞRULAMASI]**  
**Kanıt: `src/app/api/ai-summary/route.ts:16-24,64-79`.

**Şu anki durum:** Endpoint Firebase auth zorunlu tutmadan IP tabanlı rate limit sonrasında Gemini çağırıyor. Rate limit fail-open veya güvenilmeyen forwarded header ile aşılabiliyorsa her istek model maliyeti ve upstream kullanımına dönüşür.

**Bu neye yol açıyor:** Botlar dışarıdan AI özet maliyeti üretebilir, quota tüketebilir ve meşru kullanıcıları etkileyebilir. URL/prompt girdisinin sınırları da SSRF veya prompt abuse bakımından bağımsız olarak denetlenmelidir.

**Ne yapılmalı:** AI özeti giriş yapmış kullanıcıya, günlük kullanıcı kotasına ve içerik sahibi/izinli public URL’lere bağlayın. URL fetch varsa allowlist ve timeout/size limit uygulayın. Upstream bütçe alarmı, request id ve per-user quota ekleyin.

## S-12 — Ban durumunun yalnızca UI üzerinden uygulanması, rate-limit ve moderation ile birleştiğinde abuse zinciri oluşturuyor — Orta/Yüksek

**Etiket: [HER İKİSİ]**  

Bu bulgu S-04’ün iş etkisini canlı ürün davranışıyla birleştirir. Canlı oturum açılmadan ban sonrası API çağrısı yapılamadığı için üretim deneyi yapılmadı; ancak kaynak kodda `/api/auth/me` 403’ü UI sign-out davranışına bağlanmış, normal mutation rotalarında merkezi status guard bulunmadığı görüldü. Bu nedenle canlı token revocation davranışı **[BELİRSİZ — manuel kontrol gerekli]** olarak tutulmalıdır. Öneri, ban kaydının ardından tüm mutation’ların server-side reddedilmesi ve eski tokenların revoke edilmesidir.

## S-13 — CSP savunma katmanı gevşek — Orta

**Etiket: [KOD DOĞRULAMASI]**  
**Kanıt: `next.config.js:120-135`.

**Şu anki durum:** CSP şu direktifleri içeriyor:

> ```text
> script-src 'self' 'unsafe-inline' 'unsafe-eval' https://apis.google.com https://www.googletagmanager.com https://www.google-analytics.com https://static.cloudflareinsights.com https://cdn.jsdelivr.net
> style-src 'self' 'unsafe-inline' https://fonts.googleapis.com
> img-src 'self' data: blob: https://*.supabase.co ... https://*.r2.dev ...
> connect-src 'self' https://*.supabase.co ... https://generativelanguage.googleapis.com ...
> object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'
> ```

`object-src`, `base-uri`, `form-action` ve `frame-ancestors` olumlu; ancak `unsafe-inline` ve `unsafe-eval` özellikle script tarafında CSP’nin XSS sonrası savunma değerini ciddi ölçüde düşürüyor. Google/Cloudflare/CDN izinleri geniş wildcard/host alanlarıyla birlikte yönetiliyor.

**Bu neye yol açıyor:** Sanitizer veya bir client-side DOM sink açığı bulunursa CSP inline/eval çalıştırmayı da izinli tuttuğu için zararı sınırlamakta zayıf kalır. CSP’nin geniş olması tek başına XSS kanıtı değildir; risk, savunma katmanının zayıflamasıdır.

**Ne yapılmalı:** Nonce/hash tabanlı script CSP’ye geçilmeli; `unsafe-eval` kaldırılmalı, `unsafe-inline` yalnızca kaçınılmaz inline style için daraltılmalı. Google/Cloudflare hostları ihtiyaç bazında allowlist edilmeli. Report-Only ile ölçümden sonra production enforcement yapılmalıdır.

## S-14 — Sanitizer genel olarak whitelist tabanlı; ancak `style` attribute ayrıca sınırlandırılmalı — Orta

**Etiket: [KOD DOĞRULAMASI]**  
**Kanıt:** `src/lib/sanitize.ts:11-55`; makale renderı `src/app/makale/[slug]/page.tsx:367-370`.

**Şu anki durum:** Kod `isomorphic-dompurify` ve açık `ALLOWED_TAGS/ALLOWED_ATTR` whitelist kullanıyor. Yerel testte `<script>`, event handler, `javascript:` href ve SVG temizlendi. Ancak `style` attribute izinli olduğu için `background-image:url(javascript:...)` değeri olduğu gibi kaldı; etkili tarayıcı davranışı ayrıca doğrulanmadı.

**Bu neye yol açıyor:** Custom regex sanitizer bulunduğu yönündeki varsayım doğru değildir; mevcut yapı olumlu bir savunmadır. Buna rağmen inline style, CSS URL ve CSS parsing varyasyonları için ek saldırı yüzeyi bırakır. Bu, doğrulanmış exploit değil, savunma sertleştirme bulgusudur.

**Ne yapılmalı:** `style` attribute tamamen kaldırılmalı veya CSS sanitizer/strict property allowlist kullanılmalı. Render edilen zengin metinler için CSP, sanitizer ve güvenli component renderer birlikte korunmalıdır. Her whitelist değişikliğinde regression corpus testleri çalıştırılmalıdır.

## S-15 — Service-role/RLS mimarisi tek erişim sınırı oluşturuyor — Yüksek mimari risk

**Etiket: [KOD DOĞRULAMASI]**  
**Kanıt:** `src/lib/supabase/server.ts:4-30`; `supabase/migrations/0003_enable_rls_policies.sql:4-65`; API taramasında 78 route `supabaseAdmin` kullanıyor.

**Şu anki durum:** Service-role istemcinin RLS’yi bypass ettiği kod yorumunda açıkça belirtiliyor. Migration bazı tabloları RLS ile açıyor ve owner/public policy’ler tanımlıyor; fakat service-role kullanan route’lar için API katmanı tek gerçek yetki sınırı oluyor. Migration taramasında video, video_comments, reports write ve rate_limits gibi alanların tamamını kapsayan defense-in-depth policy seti görülmedi.

**Bu neye yol açıyor:** Tek bir IDOR, sahiplik veya rol kontrolü hatası doğrudan veritabanı ve medya üzerinde tam etkiye dönüşebilir. S-01, S-02 ve S-03 bu mimari riski somutlaştırıyor.

**Ne yapılmalı:** Public read için anon/client Supabase + RLS, privileged mutation için dar kapsamlı server function/RPC, service-role kullanımını küçük bir adapter katmanına indirme ve security policy testleri uygulanmalıdır. Her admin/service route için resource ownership testleri zorunlu hale getirilmelidir.

## S-16 — Rapor endpoint’i content type/id ve rate limit doğrulamasını yapmıyor — Yüksek

**Etiket: [KOD DOĞRULAMASI]**  
**Kanıt: `src/app/api/user/report/route.ts:22-45`.

**Şu anki durum:** Endpoint tokenı doğruluyor ve `contentType`, `contentId`, `reason` alanlarının dolu olmasını kontrol ediyor; ancak content type’ın enum içinde gerçekten doğrulanması, hedef kaydın varlığı/raporlanabilirliği, aynı kullanıcının aynı içeriği tekrar raporlaması veya rate limit görünmüyor:

> ```ts
> const { contentType, contentId, reason, description } = await request.json();
> if (!contentType || !contentId || !reason) return ...;
> await supabaseAdmin.from('reports').insert({
>   reporter_id: userId, content_type: contentType, content_id: contentId,
>   reason, description: description?.trim() || null, status: 'pending'
> });
> ```

**Bu neye yol açıyor:** Geçersiz veya var olmayan hedeflere spam raporlar, moderasyon kuyruğunun zehirlenmesi ve sınırsız rapor oluşturma mümkün olabilir. UI kapsamı ayrıca video nesnesini raporlamıyor; video yorumları generic `comment` olarak raporlanabiliyor.

**Ne yapılmalı:** Zod/enum validation, target existence/visibility query, `(reporter_id, content_type, content_id, open_status)` unique veya cooldown kuralı, endpoint rate limit ve audit log eklenmelidir. Video, project update, club announcement/member ve her comment türü için ayrı route/UI coverage matrisi tamamlanmalıdır.

---

# 3. Yasal ve Sözleşme Bulguları

## 3.1 KVKK m.10 karşılaştırması

KVKK Kurumu’nun aydınlatma yükümlülüğü sayfası, m.10 kapsamında veri sorumlusunun kimliği, işleme amacı, aktarım alıcıları ve aktarım amaçları, veri toplama yöntemi ve hukuki sebep ile ilgili kişinin m.11 haklarının açıklanması gerektiğini belirtir.[1]

| KVKK m.10 unsuru | İdeora metnindeki gerçek ifade | Değerlendirme |
|---|---|---|
| Veri sorumlusunun kimliği | `src/app/sozlesmeler/kvkk/page.tsx:68`: “Platform ... Ahmet Can Üzüm isimli gerçek kişiye aittir. KVKK kapsamında veri sorumlusu ... Ahmet Can Üzüm’e aittir.” | Kimlik isimle belirtilmiş; ancak resmi tebligat adresi, işletme/ticari statü, varsa temsilci veya veri sorumlusu başvuru kanalı için yalnızca e-posta veriliyor. Kimlik tamamen yok değil; kurumsal doğrulanabilirlik ve sözleşme tarafı netliği zayıf. |
| İşleme amaçları | `:93-103`: üyelik, doğrulama, profil/fakülte eşleştirme, public içerik, bildirim, moderasyon, güvenlik ve adli talepler listeleniyor. | Amaçlar ayrıntılı ve spesifik. Bu güçlü kısım. Ancak server-side Gemini moderasyon/AI hizmeti ve anonim AI summary akışı ayrıca adlandırılmalı. |
| Alıcılar ve aktarım amaçları | `:125-134`: Firebase, Google AdSense, Supabase, Cloudflare R2 ve resmi makamlar isimleriyle listeleniyor. | Alıcı isimleri genel “servis sağlayıcı” ifadesinden daha iyi. Kodda Gemini API çağrısı (`nsfw-checker-server.ts:91-120`) ve SMTP/announcement e-posta akışı bulunmasına rağmen Gemini ve e-posta sağlayıcısının veri akışı metinde ayrı ve spesifik açıklanmıyor. Yurt dışı aktarım, hukuki araç ve veri kategorisi eşlemesi de ayrıntılandırılmalı. |
| Toplama yöntemi ve hukuki sebep | KVKK `:111-117` sözleşme, açık rıza, meşru menfaat ve hukuki yükümlülükleri; gizlilik politikası `:65-69` doğrudan form/otomatik teknik verileri anlatıyor. | Hukuki sebepler ayrı başlıkta verilmiş olması olumlu. Ancak reklam/analitik çerezlerinin gerçek rıza mekanizmasıyla bağlandığı gösterilmiyor. “Amaç” ile “hukuki sebep” formel olarak ayrılmış olsa da her veri kategorisi–amaç–sebep–alıcı eşlemesi tablo halinde değil. |
| m.11 hakları | `:153-168` öğrenme, bilgi, amaç, aktarım, düzeltme, silme/yok etme, üçüncü kişilere bildirim ve otomatik analiz itirazı haklarını; 30 gün ve `ideorasocial@gmail.com` kanalını açıklıyor. | Haklar genel olarak mevcut. Fiziki başvuru adresi, kimlik doğrulama prosedürü ve veri sorumlusu statüsünün resmi iletişim bilgileri ayrıca netleştirilmeli. |

**Şu anki durum:** Aydınlatma metni beş unsuru tamamen boş bırakmıyor; özellikle amaçlar, aktarım tarafları ve m.11 hakları görece ayrıntılı. Buna karşın metin `:60` ve `:68` ile ideora’yı “tamamen bağımsız bir öğrenci projesi”, herhangi bir ticari şirket/kurum/üniversite tüzel kişiliğine bağlı olmayan ve Ahmet Can Üzüm’e ait bir platform olarak tanımlıyor.

> “Platform, tüzel bir kişiliğe değil, platformun kurucusu ve geliştiricisi olan Ahmet Can Üzüm isimli gerçek kişiye aittir. KVKK kapsamında veri sorumlusu sıfatı ... Ahmet Can Üzüm’e aittir.” — `sozlesmeler/kvkk/page.tsx:68`

**Bu neye yol açıyor:** Gerçek kişi veri sorumlusu olmak tek başına hukuken imkânsız değildir; ancak promptun for-profit, AdSense ve genişleme bağlamında gerçek işletmecinin kim olduğu, kullanıcı sözleşmesinin tarafı, reklam geliri ve sorumluluk zinciri kesinleşmelidir. “Ticari kuruma ait değilim” anlatısı ile `Google AdSense`, “platform sürdürülebilirliği” ve olası ulusal/uluslararası reklam faaliyeti birlikte sunulduğunda kullanıcı, veri sorumlusu/işletmeci ve ticari ilişki hakkında yanlış veya eksik kanaate sahip olabilir. Ayrıca kullanıcı sözleşmesi `:75-89` platformu taraf olarak “ideora” adıyla kurarken KVKK metni gerçek kişiyi veri sorumlusu olarak gösteriyor; taraf/işletmeci eşleşmesi net değildir.

**Ne yapılmalı:** Gerçek işletmeci veya tüzel kişi netleştirilmeli; ticari unvan, tebligat adresi, e-posta, veri sorumlusu ve varsa temsilci bilgileri tüm hukuki sayfalarda aynılaştırılmalı. `ideora bağımsız öğrenci projesidir` ifadesi “üniversiteyle resmi bağı yoktur” anlamında tutulacaksa, “ticari faaliyet yürütülmez” gibi gerçeğe aykırı/ambiguous anlam doğurabilecek ifadelerden ayrılmalıdır. AdSense gerçekten kullanılmıyorsa metinden “kullanabilir” ifadesi ürün kararıyla uyumlu hale getirilmeli; kullanılacaksa reklam/çerez/aktarımı fiilen kurulmalıdır.

## 3.2 Çerez ve açık rıza

**Etiket: [HER İKİSİ]**  
**Kod kanıtı:** `src/components/ui/CookieConsent.tsx:16-33,60-75`; `src/app/layout.tsx:137-151`.

**Şu anki durum:** Banner `localStorage.getItem('zk_cookie_consent')` kontrol ediyor; Kabul Et veya Reddet yalnızca `accepted/declined` değerini yazıyor. Banner metni “Devam ederek Gizlilik Politikası ve KVKK Aydınlatma Metni’ni kabul etmiş olursunuz” diyor. `layout.tsx` ise `Providers`, service worker, MediaProtection ve CookieConsent’i render ediyor; reklam/analitik scriptlerini consent state’ine bağlayan `next/script`, `adsbygoogle`, `gtag` veya `googletag` kodu görünmüyor. Kaynak taramasında AdSense/in-feed render implementasyonu bulunamadı.

**Bu neye yol açıyor:** Banner gerçek bir rıza tercih merkezi değil; yalnızca görsel bir karar ve localStorage kaydıdır. Eğer üçüncü taraf reklam/analitik scripti ileride banner’dan bağımsız yüklenirse kullanıcı reddetmesine rağmen non-essential tracking başlayabilir. Eğer script hiç yüklenmiyorsa gizlilik metni mevcut teknik davranışı aşan bir reklam/analitik anlatısı yapar. KVKK Kurulu’nun 18 Şubat 2026 tarihli 2026/347 sayılı ilke kararı aydınlatma ile açık rızanın ayrı düzenlenmesi gerektiğini duyuruyor.[2] Banner’ın legal metin kabulü ile cookie/reklam rızasını aynı cümlede birleştirmesi bu ayrımı bulanıklaştırıyor.

**Ne yapılmalı:** Zorunlu, tercih, analiz ve reklam çerezleri ayrı kategorilerle yönetilmeli; default olarak yalnızca zorunlu olanlar çalışmalı; kabul/ret tercihi `localStorage` yanında server-side consent log’u veya privacy-safe audit kaydıyla tutulmalı. Script yükleme, özellikle AdSense/analytics, consent state’inden önce gerçekleşmemeli. Kullanıcı sonradan tercih merkezine ulaşabilmeli; “KVKK metnini kabul” ile “reklam çerezlerine açık rıza” ayrı eylemler olmalıdır.

## 3.3 Sayfalar arası gizlilik/KVKK tutarlılığı

| Sayfa | Gerçek ifade | Tutarlılık değerlendirmesi |
|---|---|---|
| `/sozlesmeler/kvkk` | Ahmet Can Üzüm gerçek kişi veri sorumlusu; Firebase, AdSense, Supabase, Cloudflare; trafik logları 2 yıl; hesap silmede tüm kişisel veriler kalıcı silinir | En ayrıntılı metin; ancak 2 yıl ifadesi yer sağlayıcı/erişim sağlayıcı ayrımını açıklamadan kesin yazılmış ve RLS açıklaması teknik gerçeklikle tam örtüşmüyor. |
| `/sozlesmeler/gizlilik-politikasi` | Firebase teknik çerezleri, performans/analiz çerezleri, AdSense/hedefleme çerezleri; Google, Supabase, Cloudflare aktarımı; cookie’leri tarayıcıdan kapatma | Kullanıcıya script/consent yönetimi yerine tarayıcı ayarını öneriyor; reklam/analiz kategorileri KVKK sayfasından daha ayrıntılı. |
| `/gizlilik-ve-kvkk` | “Veri simsarlarına satılmaz”; Firebase, Supabase, Cloudflare ve Google AdSense; hesap silindiğinde verilerin işlenmesi sona erer | Ana KVKK sayfasındaki “tüm profil verileri kalıcı silinir, loglar 2 yıl tutulur” ifadesinden daha muğlak. FAQ’de “tamamen kaldırılıyor mu?” sorusuna kesin silme yerine ana politikaya yönlendirme var. |
| Kullanıcı sözleşmesi | `:221-223`: kapatma/askıda önce profil ve içerik gizlenir, KVKK/yasal süreçler nedeniyle itiraz süresince muhafaza edilir; 15 gün itiraz | KVKK sayfasındaki “anında ve kalıcı geri alınamaz silme” anlatısıyla hesap kapatma/itiraz saklaması arasında görünür gerilim var. |

**Şu anki durum:** Aynı veri sorumlusu ve servis listesi her sayfada birebir sürümlenmiş değil. Ana metin kalıcı silme, sözleşme gizleme+itiraz ve kısa FAQ işlenmenin sona ermesi şeklinde farklı kesinlik seviyeleri kullanıyor.

**Bu neye yol açıyor:** Kullanıcı hangi verinin ne zaman gerçekten silineceğini ve hangi yasal/itiraz saklamasının uygulanacağını anlayamaz. Bir m.11 silme başvurusuna verilecek operasyonel cevap ile web metni çelişebilir; ayrıca yalnızca bir sayfa güncellenip diğerlerinin eski kalması uyum borcu doğurur.

**Ne yapılmalı:** Tek bir veri envanteri ve retention schedule oluşturulmalı; üç sayfa aynı içerik kaynağından üretilmeli veya canonical sayfa + kısa özet yaklaşımı kullanılmalı. “Hesap silme”, “kapatma/askı”, “hukuki saklama” ve “anonimleştirme” ayrı akışlar olarak yazılmalı; kullanıcıya hangi veri türünün hangi sürede silindiği tabloyla gösterilmelidir.

## 3.4 VERBİS ve veri sorumlusu

**Şu anki durum:** KVKK sayfası VERBİS kaydı veya istisna statüsü açıklamıyor. KVKK Kurumu’nun 2025/1572 duyurusunda genel istisna için çalışan sayısı 50’den az ve yıllık mali bilanço 100 milyon TL’den az olan, ana faaliyeti özel nitelikli veri işleme olmayan gerçek/tüzel kişiler; ana faaliyeti özel nitelikli veri işleme olanlarda ise çalışan sayısı 10’dan az ve mali bilanço 10 milyon TL’den az kriterleri anlatılıyor.[3] Kurumun 2025/2393 uygulama açıklaması, bilanço esasına göre defter tutmayanlarda mali bilanço bilgisi bulunmadığı için yalnızca çalışan sayısının dikkate alınacağını belirtiyor.[4]

**Bu neye yol açıyor:** Ahmet Can Üzüm’ün gerçek kişi veri sorumlusu olarak hangi vergi/defter statüsünde olduğu, çalışan sayısı, ana faaliyet, özel nitelikli veri işleme, yurtdışı aktarım ve reklam faaliyeti bilinmeden “VERBİS gerekmez” veya “kesinlikle gerekir” sonucu verilemez. Üniversite öğrencilerine hizmet verilmesi tek başına istisna sebebi değildir. Site, kayıt veya istisna statüsünü açıklamadığı için kullanıcı ve denetçi açısından belirsizlik taşır.

**Ne yapılmalı:** Veri sorumlusu statüsü belgelenmeli; çalışan/defter/bilanço/ana faaliyet kriterleriyle yazılı VERBİS kararı alınmalı. Gerekliyse kayıt ve sicil bilgisi sayfada/aydınlatma metninde gösterilmeli; istisna varsa “hangi karar/kriter nedeniyle” olduğu iç değerlendirme notuyla saklanmalıdır.

## 3.5 6563, ticari e-posta ve push

**Etiket: [KOD DOĞRULAMASI] + [BELİRSİZ — manuel kontrol gerekli]**  
**Kod kanıtı:** `src/lib/mail.ts:215-271`, `src/app/api/admin/email/route.ts`.

**Şu anki durum:** Toplu duyuru fonksiyonu tüm alıcıları BCC’ye koyuyor; konu ve içerik admin girdisine bağlı; “unsubscribe”, ileti tercihleri, ticari ileti izni veya ret linki görünmüyor:

> ```ts
> export async function sendAnnouncementEmail(emails: string[], subject: string, content: string) {
>   bcc: emails,
>   subject: `ideora — ${subject} (${timestamp})`,
>   // unsubscribe / consent preference / opt-out link yok
> }
> ```

Kodun tüm duyurularının ticari elektronik ileti olduğunu kesin söylemek mümkün değildir; bazıları hizmet duyurusu/işlemsel ileti olabilir. Ancak adminin serbest konu ve HTML içerik gönderebildiği bu kanal pazarlama amacıyla kullanılırsa 6563 kapsamındaki ticari elektronik ileti izin/ret/İYS operasyonu doğar. Ticaret Bakanlığı’nın ilgili açıklaması ticari iletiyi mal/hizmet/işletme tanıtımı ve pazarlamasına yönelik iletiler olarak ele alır.[5]

**Bu neye yol açıyor:** Kullanıcıların toplu e-posta/push tercihi olmadığı için pazarlama ile işlemsel ileti ayrımı uygulamada ispatlanamayabilir. Ret talebinin işlenmemesi, spam şikâyeti ve idari yaptırım riski yaratır; BCC gizliliği korusa da izin yönetiminin yerini tutmaz.

**Ne yapılmalı:** Kullanıcı ileti tercihleri ve izin/ret timestamp’i tutulmalı; işlemsel ve ticari şablonlar ayrılmalı; ticari iletide açık ret bağlantısı, gönderici kimliği ve İYS uyumu sağlanmalı. Admin paneli “duyuru” ile “pazarlama”yı farklılaştırmalı ve varsayılan olarak pazarlama gönderimini kapalı tutmalıdır.

## 3.6 5651, UGC ve uyar-kaldır

**Şu anki durum:** Kullanıcı sözleşmesi `:123` “5651 çerçevesinde uyar-kaldır” ve `ideorasocial@gmail.com` adresine hak sahipliği belgeleriyle başvuru halinde en geç 3 iş günü içinde inceleme/kaldırma sözü veriyor. Genel report endpoint’i ise authenticated kullanıcıdan `contentType/contentId/reason` alıp `reports` tablosuna insert ediyor; rate limit ve target existence kontrolü görünmüyor. Genel report UI coverage video nesnesi, project update ve club member gibi türlerde tamamlanmış değil.

TBMM’nin erişilebilir 5651 kabul metnindeki m.5, yer sağlayıcının sağladığı içeriği önceden kontrol etmek veya hukuka aykırılığı araştırmakla yükümlü olmadığını; ancak m.8 ve m.9 kapsamında haberdar edilmesi ve teknik olarak imkân bulunması halinde hukuka aykırı içeriği yayından kaldırmakla yükümlü olduğunu belirtir.[6] Güncel resmî kanun kaydı [7] ayrıca kontrol edilmelidir; TBMM sayfası metnin Genel Kurul kabulü hâlinde olduğunu ve sonraki değişiklikleri içermeyebileceğini uyarıyor.

**Bu neye yol açıyor:** Sözleşmede 3 iş günlük ticari/operasyonel taahhüt verilmiş; fakat kullanıcı report kuyruğu, telif notice formu, delil/başvuru numarası, SLA, karar gerekçesi, itiraz ve yeniden yayınlama süreci kodda tek ve izlenebilir bir workflow olarak görünmüyor. İçerik türleri arasında raporlanabilirlik boşlukları varsa hukuka aykırı içerik bildirimi pratikte kaçabilir.

**Ne yapılmalı:** Telif/kişilik hakkı/çocuk güvenliği/şiddet/özel veri gibi ayrı notice türleri; başvuru numarası, tarih, içerik URL’si, hak sahipliği/kimlik doğrulama, geçici gizleme, karar ve itiraz adımları oluşturulmalı. `reports` kuyruğu rate-limit’li, duplicate-proof ve admin audit-log’lu olmalı. 5651 rolünün “yer sağlayıcı” veya başka bir sınıf olup olmadığı avukatla ve hosting/CDN mimarisiyle yazılı olarak belirlenmeli; trafik/log ifadeleri rol ayrımı yapılmadan kesinleştirilmemeli.

## 3.7 Reklam ve örtülü reklam

**Şu anki durum:** Ticaret Bakanlığı, 6502 m.61 çerçevesinde reklamların dürüst/doğru olması ve reklam olduğunun açıkça belli olması gerektiğini; reklam olduğu belirtilmeden yazı/haber/yayın içinde tanıtıcı ticari içeriğin örtülü reklam sayıldığını ve yasak olduğunu açıklıyor.[8] Kod taramasında `adsense`, `adsbygoogle`, `googletag`, `sponsor` veya gerçek in-feed ad placement bulunmadı; canlı public sayfalarda da reklam kutusu görünmedi. KVKK ve gizlilik sayfaları ise Google AdSense’in “kullanılabileceğini” ve reklam/hedefleme çerezlerini anlatıyor.

**Bu neye yol açıyor:** Şu an çalışan AdSense’in bulunduğu doğrulanmadı; dolayısıyla mevcut sayfada somut “reklam etiketi eksik” bulgusu kurulamaz. Ancak planlanan “her üç postta bir AdSense” akışı gerçek ürüne alınacaksa organik posttan net ayrılmalı, `Reklam`/`Sponsored` etiketi, reklam sağlayıcı açıklaması ve consent gating uygulanmalıdır. Reklam varmış gibi gizlilik metni yazıp kodda hiç uygulamamak da doğruluk/şeffaflık sorunudur.

**Ne yapılmalı:** Ad placement bileşeni tek bir yerde tanımlanmalı; her insertion için `aria-label`/görsel “Reklam” etiketi, consent state ve frequency cap uygulanmalı. Reklam iddiası, hedefleme ve ortakların gerçek davranışı privacy policy ile birebir eşleştirilmeli. Reklam kullanılmıyorsa “kullanabilir” metni ürünün mevcut ve planlanan durumunu ayıracak şekilde yazılmalıdır.

---

# 4. Özellik Eksiklikleri, Fazlalıkları ve Tutarsızlıkları

Aşağıdaki matris, API grep’i ve ilgili UI bileşenlerinin birlikte okunmasına dayanır. `—` hücresi, “bu oturumda ayrı ve güvenilir route/UI bulunmadı” anlamındadır; desteklenmediği kesinlikle iddia edilmeyen yerlerde ayrıca manuel kontrol notu verilmiştir.

| İçerik türü | Create | Edit | Delete | Comment | Like | Save/collect | Report | Share |
|---|---|---|---|---|---|---|---|---|
| Gönderi/post | `/api/user/posts` POST; `post-create-form.tsx` | `/api/projects/[id]` PUT fallback | `/api/projects/[id]` DELETE fallback | `/api/projects/[id]/comment` | `/api/projects/[id]/like` fallback | `/api/post/save`; ana feed kalıcı çağrıyı yalnızca `post-` kimlikte yapıyor | `/api/user/report` `gonderi`; `post-options-menu` | `post-options-menu` native share/clipboard; backend yok |
| Makale | `/api/article` POST | `/api/article` POST `id` ile | `/api/article` DELETE | `/api/article/comments` | `/api/articles/[id]/like` | `/api/article/save` | `/api/user/report` `article` | `post-options-menu`; backend yok |
| Forum başlığı/entry | `/api/forum/create`, `/api/forum/entry` POST | `/api/forum/entry` PUT | `/api/forum/entry` DELETE | Nested comment route yok; entry topic altında cevap rolünde | `/api/forum/entry/like` | `/api/forum/save`; collection | `/api/user/report` `forum_entry`; `entry-list` | Ayrı forum share doğrulanmadı |
| Video | `/api/video` ve `/api/video/presign` | `/api/video` akışı görülüyor; UI bağlantısı sınırlı | `/api/video` DELETE; auth/ownership yok | `/api/video/[id]/comment` | Ayrı `/api/video/[id]/like` route’u bulunmadı; video kartı olmayan route’a çağrı yapıyor | Ayrı video save doğrulanmadı | Video nesnesi report unionında yok; yorum generic `comment` | `main-feed-video-card` native share; video permalink yok |
| Proje | `/api/projects` POST; global create UI | `/api/projects/[id]` PUT | `/api/projects/[id]` DELETE | `/api/projects/[id]/comment`, update comment | `/api/projects/[id]/like` | Generic collection; ayrı project save route yok | `/api/user/report` `project` | Native share/link; backend yok |
| Proje güncellemesi | `/api/projects/[id]/updates` POST | Ayrı update edit route doğrulanmadı | Ayrı update delete route doğrulanmadı | `/api/projects/[id]/updates/[updateId]/comment` | `/api/projects/[id]/updates/[updateId]/like` | Ayrı save doğrulanmadı | Generic comment ile sınırlı; update type yok | Ayrı UI/route doğrulanmadı |
| Kulüp duyuru/etkinlik | `/api/clubs/[slug]/announcements`, `/events` POST | Announcement PUT; event edit doğrulanmadı | Announcement/event DELETE | Ayrı comment doğrulanmadı | Ayrı like doğrulanmadı | Ayrı save doğrulanmadı | `/api/clubs/[slug]/reports`; genel report unionında duyuru/member yok | Ayrı share doğrulanmadı |

## Özellik alanı bulguları

### F-01 — Video like çağrısı API ile eşleşmiyor — Orta/Yüksek

**Etiket: [KOD DOĞRULAMASI]**  
**Şu anki durum:** `src/components/video/main-feed-video-card.tsx:29-44` `/api/video/${video.id}/like` çağırıyor; bu route dosyası API surface’inde bulunmadı. Ana feed `src/app/page.tsx:553-555` videoyu da `/api/projects/${rawId}/like` yönüne taşıyor.

**Bu neye yol açıyor:** Video beğenisi 404 veya yanlış içerik tablosuna gidebilir; kullanıcı kalp ikonuna bastığında UI optimistic değişse bile gerçek sayaç kalıcı olmayabilir.

**Ne yapılmalı:** `video_likes` şeması ve `/api/video/[id]/like` standardı oluşturulmalı veya bütün içerik türlerini güvenli polymorphic interaction service üzerinden yönetilmelidir. UI yalnızca server başarı cevabından sonra kesin state’e geçmelidir.

### F-02 — Post/proje like sayaç tablosu adlandırması şemayla uyuşmuyor — Yüksek

**Etiket: [KOD DOĞRULAMASI]**  
**Kanıt:** `src/app/api/projects/[id]/like/route.ts:35-37,80-84` `gonderiler`/`projeler` hedeflerini seçiyor; `supabase/schema_full.sql` içinde gerçek tablolar `posts` ve `projects` olarak görünüyor. Sayaç update’i await edilmeyen bir blokta hatayı yutuyor.

**Bu neye yol açıyor:** Like kaydı ile sayaç/denormalized counter ayrışabilir; feed ile detay farklı sayı gösterebilir ve hata sessizce kalır.

**Ne yapılmalı:** Canonical tablo/kolon adları tek sözlükte tanımlanmalı, FK/unique constraint ile like idempotency sağlanmalı, sayaçlar DB trigger veya transaction ile güncellenmeli; error swallow edilmemeli.

### F-03 — Forum save INSERT `forum_id`, GET/DELETE `topic_id` kullanıyor — Yüksek

**Etiket: [KOD DOĞRULAMASI]**  
**Kanıt: `src/app/api/forum/save/route.ts:23-28,53-77`; şema `saved_forum_threads.topic_id`.

> ```ts
> .eq('topic_id', forumId)
> // ...
> .insert({ user_id: userId, forum_id: forumId })
> ```

**Bu neye yol açıyor:** Kaydetme INSERT’i kolon hatası verebilir veya kayıt oluşsa bile GET/DELETE aynı kaydı bulamayabilir. Kullanıcı kaydettiğini sanıp tekrar sayfaya geldiğinde state kaybolur.

**Ne yapılmalı:** `topic_id` tek canonical isim olarak seçilmeli, migration ile unique `(user_id, topic_id)` kurulmalı, POST/GET/DELETE sözleşme testi eklenmelidir.

### F-04 — Ana feed save optimistic fakat içerik türlerinin çoğunda kalıcı değil — Orta

**Etiket: [KOD DOĞRULAMASI]**  
**Şu anki durum:** `src/app/page.tsx:594-600` API çağrısını yalnızca `post-` kimliği için yapıyor; article/project/video/forum için optimistic state güncellemesi API ile tamamlanmıyor.

**Bu neye yol açıyor:** Kullanıcı kaydetme ikonuna bastığında aynı oturumda olumlu state görür, ancak refresh sonrası kaydın kaybolması güven duygusunu zedeler.

**Ne yapılmalı:** İçerik türünden bağımsız `save` command/route ve collection item modeline geçilmeli; API cevabı olmadan optimistic state kalıcı kabul edilmemeli.

### F-05 — Forum detay linki, makale detay linki ve proje detail hydration zinciri canlıda kırılabiliyor — Yüksek UX

**Etiket: [HER İKİSİ]**

**Şu anki durum:** Canlı `/forum` sayfasında üç konu listelendi. Listeden `Burs` bağlantısı `https://ideora.com.tr/forum/burs-6556` adresine götürüldü ve 404 `Sayfa Bulunamadı` ekranı döndü. Kaynakta forum detail `src/app/forum/[topic-slug]/page.tsx:80-105` slug’ı `forum_threads.slug` ile arıyor. Canlı `/makale` sayfasında `Veri Bilimi ve Python...` kartı listelendi; kartın detail URL’si açıldığında `Bir Şeyler Ters Gitti` ve `Sayfa yüklenirken beklenmedik bir hata oluştu` mesajı göründü. Proje detail URL’sinde public API/SSR içerik HTML’e ulaşırken screenshot anında görünür client UI spinner olarak kaldı; `src/app/projeler/[id]/proje-detay-client.tsx:414-443,1211-1219` ayrı client fetch/loading katmanıdır.

**Bu neye yol açıyor:** İçerik listesi kullanıcıyı mevcut olmayan veya hata veren detay sayfasına gönderiyor; SEO/organik trafik ve yeni kullanıcı güveni zarar görüyor. Proje sayfasında bot/SSR metni ile gerçek kullanıcı UI’si farklı görünerek hydration/fetch sorunu oluşuyor.

**Ne yapılmalı:** Public route smoke testleri CI’a eklenmeli; listede yayınlanmadan önce detail fetch doğrulanmalı; slug/id canonicalization tek yerde yapılmalı. Proje detail ilk görünür content’i server’dan alıp client’ta tekrar fetch etmek yerine hydration payload ile başlatmalı; timeout/error/empty state ayrı ve kullanıcıya anlaşılır olmalıdır.

### F-06 — Kulüp kartı ham Markdown gösteriyor ve API hatasında loading/empty ayrımı zayıf — Orta

**Etiket: [HER İKİSİ]**

**Şu anki durum:** Canlı `https://ideora.com.tr/kulupler` sayfasında ilk tarayıcı gözleminde `Kulüpler yükleniyor...` kaldı. Headless 768px screenshotında `yapayzeka dönüşümü` kartı göründü; açıklama `yapayzeka dönüşümü **Vizyon:** yapayzeka dönüşümü` biçiminde ham Markdown işaretleri içeriyordu. Kaynak `src/app/kulupler/page.tsx:146-165` API hatasında kullanıcıya hata üretmiyor; `:381-385` vision’ı string olarak basıyor.

**Bu neye yol açıyor:** API yavaş veya hata verdiğinde kullanıcı sonsuz loading görür; veri geldiğinde içerik biçimlendirme kalitesi düşer. Moderasyon/Markdown render sınırı net olmadığı için kullanıcı girdisi ileride HTML/format enjeksiyonu riskine dönüşebilir.

**Ne yapılmalı:** Loading için timeout ve retry; API error için açıklayıcı error-state; empty ile error ayrımı; vision için plain-text alanı veya güvenli Markdown renderer kullanılmalı. Kullanıcı girdisi HTML’e dönüştürülürse shared sanitizer uygulanmalıdır.

### F-07 — AdSense/in-feed implementasyonu kaynakta doğrulanamadı — Orta

**Etiket: [KOD DOĞRULAMASI] + [CANLI SİTE DOĞRULAMASI]**  

**Şu anki durum:** `src/` taramasında `adsense|adsbygoogle|googletag|sponsor|reklam` gerçek placement sonucu bulunmadı; `layout.tsx` yalnızca JSON-LD ve uygulama wrapper’ları içeriyor. Canlı `/`, `/kesfet`, `/makale`, `/projeler`, `/kulupler` gözlemlerinde in-feed reklam kutusu görülmedi.

**Bu neye yol açıyor:** Promptta belirtilen “her üç postta bir gerçek AdSense” ürün gereksinimi mevcut kod ve canlı sayfada doğrulanmıyor. Reklam politikasını planlamak için önce gerçek placement/consent/labeling tasarımı kurulmalı; privacy sayfasındaki “kullanabilir” ifadesi mevcut ve planlanan durumları ayırmalıdır.

**Ne yapılmalı:** Reklamı tek bir consent-aware component ile uygulayın; reklam olmasa sayfadan çıkarın, olacaksa etiket/placement/frequency ve data-flow dokümante edin.

### F-08 — Staged-but-inactive spot modal altyapısı var — Orta

**Etiket: [KOD DOĞRULAMASI]**  
**Kanıt:** `src/components/shared/global-create-modals.tsx:88,209-241` `showSpotModal` state ve `setShowSpotModal(true)` çağrısı var; effect `open-post-modal` ve `open-project-modal` listener’larını kuruyor fakat `open-spot-modal` listener’ı görünmüyor.

**Bu neye yol açıyor:** Kullanıcıya görünmeyen veya yalnızca bazı kod yollarında açılan yarım bir üretim akışı dead code/bug karışımı oluşturuyor; medya yükleme ve video özellikleri arasında beklenti farkı yaratıyor.

**Ne yapılmalı:** Spot akışı gerçekten ürün kapsamındaysa tek event contract, route, auth, upload/presign, moderation, create ve detail zinciriyle tamamlanmalı; değilse state/listener/import temizlenmelidir.

---

# 5. Kullanılabilirlik ve Gerçek UX Bulguları

Aşağıdaki bulgular genel heuristik değil, belirtilen canlı URL’lerde görülen exact metin ve akışlardır.

| Sayfa/akış | Denenen adım | Gerçek gözlem | Kullanıcı etkisi | Etiket |
|---|---|---|---|---|
| `/` | Ana sayfayı açma | Ana içerikte `Akış yükleniyor...`; forum panelinde `Henüz forum konusu yok.` görüldü | İlk ziyaretçi ürünün canlı içerik üretmediğini düşünebilir | [CANLI SİTE DOĞRULAMASI] |
| `/kesfet` | Sayfayı açma, filtre/arama alanlarını gözlemleme | Tümü/Projeler/Gönderiler/Makaleler/Öğrenciler/Kulüpler filtreleri, trend tag’ler ve fakülte select’i var; gözlem anında `Daha fazla içerik yükleniyor...` görüldü | Keşfet vaadi ile içerik yükleme durumu arasında belirsizlik | [CANLI SİTE DOĞRULAMASI] |
| `/forum` | Forum ana sayfasını açma | `Burs`, `Selam`, `Yazılım zor mu` üç konusu, Yeni Konu Aç, Trend Konular ve Forum Kuralları görünür | Ana forum ilk bakışta çalışıyor | [CANLI SİTE DOĞRULAMASI] |
| `/forum` → `Burs` | Listeden canlı linke gitme | `/forum/burs-6556` 404 `Sayfa Bulunamadı` | Liste-detail güveni kırılıyor | [CANLI SİTE DOĞRULAMASI] |
| `/makale` → makale | Liste kartına tıklama | 1 makale listelendi; detay URL’si `Bir Şeyler Ters Gitti` gösterdi | Yayınlanmış içerik okunamıyor; yazar/SEO değeri kayboluyor | [CANLI SİTE DOĞRULAMASI] |
| `/projeler` | Sayfayı açma | Başlık/açıklama `Student Projects` ve İngilizce arama/fakülte placeholder’ları; farklı render anlarında spinner veya tek kart görüldü | Dil tutarlılığı ve veri state’i güven vermiyor | [CANLI SİTE DOĞRULAMASI] |
| `/kulupler` | Sayfayı açma | Türkçe başlık ve açıklama var; `Kulüpler yükleniyor...`; headless render sonrası tek kart ham Markdown ile görüldü | Loading/error/empty ayrımı ve içerik biçimi zayıf | [HER İKİSİ] |
| `/ahmetuzum` | Public profil açma | Profil, fakülte, sekmeler, 0 gönderi/0 takipçi ve empty state görüldü | Public profil kabuğu çalışıyor; içerik sayıları veriyle tutarlı görünse de kişi hesabı özel olarak doğrulanmadı | [CANLI SİTE DOĞRULAMASI] |
| `/ayarlar` | Oturumsuz açma | `/giris-yap`’a yönlendirildi; girişte kullanıcı adı/e-posta, şifre, Şifremi Unuttum, Google login ve kayıt sekmesi var | Hesap silme/consent ayarları oturumsuz test edilemedi | [CANLI SİTE DOĞRULAMASI] + [BELİRSİZ] |
| Proje detail | API’deki public ID ile açma | HTML içerikte VisionEye AI başlığı/açıklaması var; screenshot anında görünür client bölümünde spinner kaldı | SSR/SEO içeriği ile insanın gördüğü UI ayrışıyor | [HER İKİSİ] |
| Cookie banner | Public sayfa açma | Alt bölgede Kabul Et/Reddet ve X var; 768/1440 screenshotlarında footerın üstünü kapatıyor | Kullanıcının footer/legal linklerine erişimi banner kapanana kadar engelleniyor | [CANLI SİTE DOĞRULAMASI] |

## Yeni kullanıcı hunisi

Promptun istediği register → verify → onboarding → keşfet → dört pillar eylemi bu oturumda gerçek e-posta/OTP veya kişisel bilgi kullanmadan tamamlanmadı. Giriş/kayıt ekranı canlı olarak açıldı ve kayıt/giriş seçenekleri görüldü; fakat bir kullanıcı adına e-posta gönderilmesi, OTP tüketilmesi veya sahte bir öğrenci profili oluşturulması izinsiz dış etki ve kişisel veri işleme yaratacağından bu adım **[BELİRSİZ — manuel kontrol gerekli]** bırakıldı. Manuel test hesabıyla şu senaryo ayrıca yürütülmelidir: kayıt → tek kullanımlık OTP → zorunlu fakülte/bölüm onboarding → post oluşturma → yazar başvurusu/article → forum entry → kulüp/proje görüntüleme ve katılım. Her adımın network response, DB row, error state ve refresh sonrası kalıcılığı kaydedilmelidir.

---

# 6. Cihaz ve Görünüm Bulguları

## Test sınırı

Chromium headless ile public sayfalarda 1440, 1280, 768 ve 1024 genişliklerinde screenshot üretimi denendi. Bu, gerçek iPhone Safari veya Android Chrome cihaz testi değildir. iOS safe-area, URL bar’ın `vh` davranışı, gerçek sanal klavye, iOS touch event ve Android back gesture doğrudan çalıştırılmadı; bu hücreler bilinçli olarak **[BELİRSİZ — manuel kontrol gerekli]** etiketlenmiştir. Screenshot kanıtları `/home/ubuntu/ideora_review/device-shots/` altındadır.

### Doğrulanmış screenshot gözlemleri

| Screenshot | Somut gözlem |
|---|---|
| `forum-768.png` | Üst masaüstü navigasyonu 768px’te tek satırda korunuyor; Campus Forum iki satıra düşüyor. Konu listesi tek kolon. Cookie banner alt orta bölgede yaklaşık 670px genişlikte footer metnini kapatıyor. |
| `projeler-768.png` | İngilizce `Student Projects`, `Search people, projects, or articles...`, `All Faculties`; arama/fakülte iki kolonda; tek proje kartı sol tarafta ve sağda geniş boşluk. Cookie banner kartın altını/footerı kapatıyor. |
| `kulupler-768.png` | Tek kulüp kartında `yapayzeka dönüşümü **Vizyon:** yapayzeka dönüşümü` ham Markdown görünüyor. Cookie banner alt bölümü kapatıyor. |
| `forum-1440.png` | İki kolonlu layout dengeli; konu listesi altındaki dikey boşluk geniş; cookie banner footerın üstünü kapatıyor. |
| `ahmetuzum` default live screenshot | Profil kartı ve sekmeler görünür; geniş empty content alanı var. |

## Sayfa × cihaz sınıfı matrisi

| Sayfa | PC — 1440 / 1280 | Tablet — iPad portrait 768 / landscape 1024 | iPhone Safari | Android Chrome |
|---|---|---|---|---|
| `kesfet` feed | 1280 headless render dosyası var; tarayıcı gözleminde loading metni vardı. 1440 render batch’te timeout verdi; exact 1440 layout doğrulanmadı. | 1024 render dosyası var; 768 batch timeout verdi; exact 768 overlap manuel olarak doğrulanmadı. | Gerçek Safari çalıştırılmadı. Kodda fixed CookieConsent için safe-area yok; `100dvh` yok. | Gerçek Android çalıştırılmadı. `public/sw.js` API cache’i nedeniyle stale-content riski var. |
| Forum entry detail | `/forum/burs-6556` default Chromium’da 404; bu route failure width’ten bağımsız görünse de 1440/1280 ayrı render olarak doğrulanmadı. | Aynı URL’nin 768/1024 ayrı canlı width testleri yapılmadı; 404 root route/slug düzeyinde. | Safari ve keyboard/back davranışı doğrulanmadı. | Android back gesture doğrulanmadı; 404 olduğundan modal back senaryosu çalıştırılamadı. |
| Makale detail | Public listeden detail URL’si default Chromium’da error state verdi; 1440/1280 ayrı render batch’te bazı timeoutlar oluştu. | 768/1024 ayrı detail renderı doğrulanmadı; default error state width’ten bağımsız test edilmedi. | Safari/keyboard/comment box doğrulanmadı. | Android back gesture doğrulanmadı. |
| Proje detail | API/SSR içeriği var, görünür client spinner görüldü; desktop screenshot batch’te project listesi 1440/1280 dosyaları var, detail için ayrı güvenilir görsel kanıt yok. | 768/1024 detail ayrı renderı doğrulanmadı; 768 project listesinde kart ve büyük sağ boşluk görüldü. | Safe-area, 100vh, document upload ve keyboard doğrulanmadı. | Back gesture ve service worker stale data doğrulanmadı; kod riski mevcut. |
| `[username]` profil | `https://ideora.com.tr/ahmetuzum` canlıda açıldı; profil kartı/sekme/empty state çalıştı; exact 1440/1280 ayrı test raporlanmadı. | 768/1024 ayrı profil renderı doğrulanmadı; responsive navbar kodu mobil menu içeriyor. | Avatar, tab scroll, safe-area ve keyboard doğrulanmadı. | Back gesture/tab state doğrulanmadı. |
| Post/upload creation modal | Oturumsuz canlı modal açılmadı; login gerektiği için exact desktop render yok. Kod `post-create-form.tsx:881` `max-h-[85vh] sm:max-h-[90vh]` kullanıyor. | Gerçek modal açılmadan 768/1024 overflow doğrulanmadı. | `100dvh`, safe-area ve keyboard focus görünmüyor; gerçek test gerekli. | Modal içi Android back’in modalı mı kapatacağı test edilmedi. |
| `ayarlar` | Oturumsuz URL `/giris-yap`’a yönleniyor; settings layoutı exact desktop test edilmedi. | Auth gerektiği için 768/1024 settings test edilmedi. | Login input keyboard ve safe-area test edilmedi. | Login/back gesture test edilmedi. |
| Legal page `/sozlesmeler/kvkk` | Default browser sayfası açıldı; metin okunabilir. 1440/1280 headless batch’in bazı denemeleri timeout verdi. | 768/1024 ayrı legal renderı doğrulanmadı. | Fixed cookie bannerın safe-area ve legal linklere erişimi test edilmedi. | Back behavior ve stale legal page service worker etkisi test edilmedi. |

**Cihaz bulgularının ortak sonucu:** Doğrudan doğrulanan en belirgin sorun cookie bannerın hem 768 hem 1440 görünümde footerı kapatmasıdır. Kaynakta `CookieConsent.tsx:39-46` fixed bottom ve safe-area inset yoktur. Post modalı `max-h-[85vh]`, video comments modalı `h-[75vh] max-h-[600px]` kullanır; iOS URL bar/keyboard için `100dvh` veya `env(safe-area-inset-bottom)` kullanımına rastlanmadı. Bunlar gerçek Safari/Android exploit veya kesin overflow kanıtı değil, cross-device manuel doğrulama gerektiren kod riskleridir.

---

# 7. Mimari Tutarlılık ve Teknik Borç

## 7.1 Aynı kavram için farklı isim ve veri modeli

`posts`/`gonderiler`, `projects`/`projeler`, forum için `topic_id`/`forum_id`, makale/proje/video için ayrı like/save/report modelleri farklı command sözleşmelerine dönüşmüş durumda. Bu ayrışma F-02 ve F-03’te gerçek bug’a dönüşmüş. Öneri, içerik type enum’larını tek bir shared package/schema ile tanımlamak; route isimlerini REST/command standardına göre tekleştirmek ve DB tablo isimlerini Türkçe/İngilizce karışımından arındırmaktır.

## 7.2 Service-role ağırlığı ve RLS yanlış güven hissi

Privacy page `gizlilik-politikasi/page.tsx:152` “Row Level Security (RLS) uygulanarak bir kullanıcının diğer kullanıcının özel verilerine erişmesi teknik olarak engellenmiştir” diyor. Gerçekte `supabaseAdmin` kullanan 78 route RLS bypass ediyor; bu nedenle RLS’nin varlığı API route sahiplik kontrollerini ikame etmiyor. Metin, RLS’nin hangi public client path’lerinde geçerli olduğunu ve server-role işlemlerindeki erişim sınırını doğru anlatacak şekilde güncellenmeli.

## 7.3 Staged veya dead code

`global-create-modals.tsx` spot state’i ve `setShowSpotModal()` çağrısını tutuyor; fakat `open-spot-modal` event listenerı görünmüyor. Bu, future infrastructure olarak belgelenmeli veya kaldırılmalı. `video/presign` route’u gerçek upload validation zincirine bağlanmıyorsa, ikinci ve daha zayıf upload path’i hâline geliyor. Bu tür route’lar “aktif”, “staged” veya “deprecated” olarak kod ve dokümantasyonda işaretlenmelidir.

## 7.4 Service worker cache

`public/sw.js:47-61` `/api/init-home`, `/api/projects` ve `/api/video` için 24 saat `StaleWhileRevalidate`, HLS `.ts/.m3u8` için 3 gün `CacheFirst` kullanıyor. API mutations sonrasında cache invalidation görünmüyorsa kullanıcı kendi like/comment/delete değişikliğini geç görebilir. Public feed read cache’i ile mutation-sensitive detail data ayrılmalı; service worker versiyonlama ve `skipWaiting/clientsClaim` davranışı Android back/install prompt ile gerçek cihazda test edilmelidir.

## 7.5 Kalite/derleme

`npm run type-check` status 0, yani TypeScript tip kontrolü geçti. `npm run lint` status 0, ancak profil/admin/ayarlar effect dependency ve auth sayfalarında raw `<img>` uyarıları var. `npm run build` optimize production compilation aşamasını geçti; page-data collection, lokal audit ortamında `NEXT_PUBLIC_SUPABASE_URL` veya `SUPABASE_SERVICE_ROLE_KEY` bulunmadığı için `/api/admin/reports` ve ilişkili admin route’larda durdu. Bu son bulgu production secrets configured deployment’ın kesin bozuk olduğunu kanıtlamaz; kurulum/CI’da required env validation eksikliğini gösterir.

---

# 8. Öncelikli Yol Haritası

| Zaman | Öncelik | İş | Etki | Efor |
|---|---|---|---|---|
| İlk 24 saat | P0 | Video DELETE ve upload-delete için auth + resource ownership; editor→admin açığını kapatma; device token TTL; OTP `is_verified=false`/atomic consume | Veri kaybı ve hesap ele geçirme riskini azaltır | Orta |
| İlk 24–72 saat | P0 | Moderasyon fail-closed/karantina; SVG reddi veya rasterize/sanitize; presign staging doğrulaması | Uygunsuz/kötü amaçlı medya riskini azaltır | Orta/Yüksek |
| İlk 72 saat | P0 | Rate-limit schema migration, atomic RPC, hassas endpoint fail policy; report endpoint validation/rate limit | OTP/upload/AI/report abuse yüzeyini kapatır | Orta |
| İlk hafta | P1 | Merkezi `requireActiveUser`, ban enforcement, token revoke, audit log; admin role-change policy | Moderasyon kararının API’de gerçekten uygulanmasını sağlar | Orta |
| İlk hafta | P1 | Like/save/forum schema canonicalization; video like/report route; post/project counter transactionları | Sessiz işlev bozukluklarını ve kullanıcı güven kaybını bitirir | Orta |
| İlk 1–2 hafta | P1 | Forum slug/detail, makale detail error, project client hydration, club error/empty/loading state smoke testleri | Liste-detail kırıklarını ve ana dönüşüm kaybını düzeltir | Orta |
| İlk 2–3 hafta | P1 | Cookie consent manager: non-essential script gating, tercih merkezi, consent log, legal text separation | KVKK/reklam uyum riskini azaltır | Orta/Yüksek |
| İlk 2–4 hafta | P1 | Veri sorumlusu/tüzel kişi, VERBİS kararı, retention/deletion matrix, 5651 notice workflow, 6563 preference/İYS kararı | İdari ve sözleşmesel belirsizliği azaltır | Yüksek |
| 1–2 ay | P2 | Service-role yüzeyini azaltma, RLS policy/test coverage, shared content action service | Uzun vadeli IDOR ve teknik borç riskini düşürür | Yüksek |
| 1–2 ay | P2 | Gerçek iPhone Safari/Android Chrome testleri, keyboard/back/safe-area, 44px target audit | Mobil dönüşüm ve erişilebilirlik güvenini artırır | Orta |
| 1–2 ay | P2 | AdSense gerçekten kullanılacaksa consent-aware/labelled ad component; kullanılmayacaksa metinleri temizleme | Reklam ve gizlilik anlatısını gerçek ürünle eşitler | Orta |

## Kabul kriterleri

İlk üretim büyüme dalgasından önce aşağıdaki kriterler ölçülebilir biçimde karşılanmalıdır: unauthenticated ve wrong-owner video/file DELETE testleri 403 dönmeli; editor admin atayamamalı; OTP tek tüketimli olmalı; device token TTL/revoke çalışmalı; moderation error `pending` veya reject olmalı; rate-limit RPC concurrency testinde limit aşımı kabul edilebilir düzeyde tutulmalı; her içerik türü için create/edit/delete/comment/like/save/report/share sözleşme testleri bulunmalı; forum, makale ve proje public detail smoke testleri CI’da geçmeli; consent reddinde reklam/analitik script request’i görülmemeli; veri sorumlusu, retention, VERBİS ve ticari ileti kararları onaylı dokümana bağlanmalıdır.

---

# 9. Sonuç ve kişisel kanaat

**İdeora’yı bırakmayı önermiyorum.** Kod tabanı, yalnızca bir landing page olmaktan çıkıp feed, makale, forum, proje, kulüp, medya ve profil modelleri olan gerçek bir ürün seviyesine ulaşmış. Ancak bugünkü güvenlik ve uyum profili, “öğrenci hobi projesi” toleransıyla kabul edilebilir olsa da promptta tanımlanan **for-profit ve ölçeklenebilir kampüs platformu** standardıyla kabul edilebilir değildir. Benim teknik kanaatim, ürün fikrinin güçlü olduğu fakat üretim güveninin henüz aynı hızda inşa edilmediğidir: önce P0 güvenlik ve veri yönetişimi borcunu kapatın, ardından canlı route/UX kırıklarını düzeltin, daha sonra AdSense ve büyüme çalışmalarını açın. Bu sırayla ilerlenirse ideora’nın önemli bir ürün olma ihtimali var; ters sırayla ilerlenirse ilk büyüme dalgası güvenlik açığını, moderation borcunu ve hukuki tutarsızlığı büyütür.

---

# Kaynaklar

[1]: https://www.kvkk.gov.tr/Icerik/2033/Aydinlatma-Yukumlulugu- "KVKK Kurumu — Aydınlatma Yükümlülüğü"
[2]: https://www.kvkk.gov.tr/Icerik/8710/veri-sorumlulari-tarafindan-acik-riza-ve-aydinlatma-metinlerinin-ayri-ayri-duzenlenmesi-gerektigi-hakkinda-kisisel-verileri-koruma-kurulunun-18-02-2026-tarihli-ve-2026-347-sayili-ilke-kararina-iliskin-kamuoyu-duyurusu "KVKK Kurumu — 2026/347 açık rıza ve aydınlatma metinlerinin ayrılığı"
[3]: https://www.kvkk.gov.tr/Icerik/8388/KAMUOYU-DUYURUSU "KVKK Kurumu — 2025/1572 VERBİS istisna kriteri duyurusu"
[4]: https://www.kvkk.gov.tr/Icerik/8577/kisisel-verileri-koruma-kurulunun-04-09-2025-tarihli-ve-2025-1572-sayili-kararinin-uygulama-esaslarina-iliskin-kamuoyu-duyurusu "KVKK Kurumu — 2025/2393 uygulama esasları duyurusu"
[5]: https://kayseri.ticaret.gov.tr/yayinlar/tuketici/ticari-iletisim-ve-ticari-elektronik-iletiler-hakkinda-yonetmelik "T.C. Ticaret Bakanlığı Kayseri İl Müdürlüğü — Ticari ileti ve elektronik ileti açıklaması"
[6]: https://cdn.tbmm.gov.tr/KKBSPublicFile/D22/Y5/T1/KanunMetni/51a86785-4bb9-4cbf-83f1-8d08ef582012.html "TBMM — 5651 sayılı Kanun erişilebilir metni"
[7]: https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=5651&MevzuatTur=1&MevzuatTertip=5 "T.C. Mevzuat Bilgi Sistemi — 5651 sayılı Kanun resmî kaydı"
[8]: https://ticaret.gov.tr/tuketici/ticari-reklamlar/reklam-kuruluna-nasil-basvurulur "T.C. Ticaret Bakanlığı — Reklam Kuruluna Nasıl Başvurulur?"
[9]: https://ideora.com.tr/sozlesmeler/kvkk "ideora — KVKK Aydınlatma Metni canlı sayfası"
[10]: https://ideora.com.tr/sozlesmeler/gizlilik-politikasi "ideora — Gizlilik Politikası canlı sayfası"
[11]: https://ideora.com.tr/gizlilik-ve-kvkk "ideora — Gizlilik ve KVKK FAQ canlı sayfası"
[12]: https://ideora.com.tr/kesfet "ideora — Keşfet canlı sayfası"
[13]: https://ideora.com.tr/forum "ideora — Forum canlı sayfası"
[14]: https://ideora.com.tr/makale "ideora — Makaleler canlı sayfası"
[15]: https://ideora.com.tr/projeler "ideora — Projeler canlı sayfası"
[16]: https://ideora.com.tr/kulupler "ideora — Kulüpler canlı sayfası"
[17]: https://ideora.com.tr/ahmetuzum "ideora — Public profil canlı sayfası"
[18]: https://ideora.com.tr/projeler/d20a8cb4-2dfe-44de-9124-e0eea2c63b59 "ideora — VisionEye AI proje detay canlı sayfası"
[19]: https://ideora.com.tr/forum/burs-6556 "ideora — Forum Burs detail test URL’si"
[20]: https://ideora.com.tr/makale/veri-bilimi-ve-python-temel-bir-baslangic-kilavuzu-0965 "ideora — Makale detail test URL’si"
