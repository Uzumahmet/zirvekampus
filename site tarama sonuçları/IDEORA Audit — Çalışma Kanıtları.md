# IDEORA Audit — Çalışma Kanıtları

> Bu dosya ara çalışma notudur; nihai rapor yeniden yazılacaktır. Her bulgu doğrudan kod veya canlı gözleme bağlanmalıdır.

## Güvenlik / Mimari kanıtlar

### 1. Video DELETE auth/ownership yok

`src/app/api/video/route.ts:145-166` DELETE metodu yalnızca `id` query parametresini alıyor; token çıkarma, Firebase doğrulama, rol veya video sahibi kontrolü bulunmuyor. `videos` satırı id ile çekiliyor, `extractAndDeleteR2Media(video)` çalıştırılıyor ve ardından `.from('videos').delete().eq('id', videoId)` çağrılıyor. Bu rotaya erişen bir kişi başka bir video id'siyle veri ve ilişkili R2 medyası silmeyi deneyebilir. Canlı destructive test yapılmadı; bulgu kod doğrulamasıdır.

### 2. Upload DELETE sahiplik doğrulaması yok

`src/app/api/upload/delete/route.ts:6-28` geçerli Firebase tokenını kontrol ediyor, fakat tokenın uid'sini kullanmıyor; body'den gelen `fileKey` veya `url` doğrudan `deleteObjectFromR2(targetPath)` fonksiyonuna veriliyor. `src/lib/storage/r2.ts:119-140` gelen anahtarı doğrudan S3 DeleteObject Key olarak kullanıyor. Kullanıcının başka kullanıcıya ait dosya anahtarını bilmesi hâlinde yetki kapsamı ayrıca kanıtlanmıyor. Bu nedenle bulgu kod doğrulaması, gerçek R2 silme etkisi canlı altyapı erişimi olmadan doğrulanamadı.

### 3. Admin/editor başvuru endpoint’inde admin rolü atama

`src/app/api/admin/applications/route.ts:17-25` GET/POST çağıran kişinin `admin` veya `editor` olmasına izin veriyor. `:90-99` body'den `role` alıyor ve `:95` `['author','editor','admin']` kabul ediyor; `:128-133` approved başvurunun kullanıcısına `targetRole` yazıyor. Böylece editor rolündeki kullanıcı doğrudan `role: "admin"` göndererek admin atayabilir. UI bunu gizlese bile endpoint doğrudan çağrılabilir. Bulgu kod doğrulamasıdır ve yüksek/ kritik ayrıcalık yükseltme riskidir.

### 4. Ban enforcement merkezi değil

`src/app/api/admin/users/ban/route.ts:85-99` kullanıcı status/account_status ve ban alanlarını güncelliyor. Buna karşılık API taramasında `account_status`, `banned_until`, `suspended_until` referansları esas olarak `src/app/api/auth/me/route.ts:44-107` ve ban rotasında bulundu; normal içerik/comment/like/upload rotalarının çoğunda ban durumu sorgusu yok. `src/app/providers.tsx` auth/me 403'ünde sign-out yapıyor, fakat daha önce alınmış geçerli Firebase tokenı diğer API rotalarında ayrıca ban durumuna bağlanmıyor. Kod doğrulaması; token revocation/live ban deneyi yapılmadı.

### 5. Rate limit fail-open ve şema uyuşmazlığı

`src/lib/rate-limit.ts:13-25,43-46` Supabase count/insert hatasında `success: true` dönüyor. `:14-36` count-then-insert atomik değil. Ayrıca `src/lib/rate-limit.ts` `rate_limits` tablosunda `identifier` ve `created_at` kullanıyor; `supabase/schema_full.sql:519-525` ise `rate_limits` tablosunu `key`, `count`, `reset_at`, `created_at` alanlarıyla tanımlıyor. `supabase/migrations` altında `rate_limits` oluşturma migrationı bulunamadı. Bu, gerçek üretim şemasında `identifier` yoksa hassas endpoint’lerde rate limitin sürekli fail-open olabileceğini düşündürür; üretim DB sorgusu bu oturumda çalıştırılamadı, dolayısıyla şema sonucu BELİRSİZ — manuel/DB kontrolü gerekli.

### 6. Rate limit uid+IP değil ve x-forwarded-for’a güveniyor

`src/app/api/upload/route.ts:16,29-30` tokenlı isteklerde `rateLimit(decodedToken.uid || ip, ...)` kullanıyor; uid mevcut olduğundan IP anahtara eklenmiyor. Aynı yaklaşım `src/app/api/video/presign/route.ts:14,28-30` içinde var. Birçok endpoint `x-forwarded-for` değerini doğrudan client request headerından alıyor (`send-code:8-9`, `send-reset-link:16-17`, `ai-summary:17-18`, `admin/email:15-16`). Proxy’nin headerı güvenilir biçimde overwrite ettiği doğrulanmadı; dağıtım yapılandırmasına bağlı belirsizlik vardır.

### 7. Moderasyon fail-open ve SVG bypass yolu

`src/lib/moderation/nsfw-checker-server.ts:91-95` Gemini anahtarı yoksa `{isSafe:true}`; `:136-140` Gemini hatasında true; `:157-167` NSFW model yükleme hatasında true; `:233-239` genel görüntü tarama hatasında true; `:350-356` video hatasında true dönüyor. `src/app/api/upload/route.ts:84-92` SVG’yi yalnızca ilk 500 byte içinde `<svg`/`<?xml` arayarak kabul ediyor; `:101-104` file.type image/svg+xml olduğu için classifyImageServer çağrılıyor, fakat server classifier SVG’yi JPEG/PNG gibi decode edemeyip hata yolundan true döndürebiliyor. SVG içerik depoya gitmeden önce sanitizasyon/rastrizasyon yapılmıyor. Bu bulgu kod doğrulamasıdır; gerçek yükleme deneyi yapılmadı.

### 8. Upload klasörü calling context’e bağlanmıyor

`src/app/api/upload/route.ts:128-135` kullanıcıdan gelen `folder` değeri videos, posts, thumbnails, spot, avatars, covers, article, clubs, projects arasından seçiliyor; çağıran UI/route bağlamı veya kullanıcının kaynak sahipliğiyle server-side eşleştirme yok. Kimliği doğrulanmış bir kullanıcı, upload endpointini doğrudan çağırarak farklı klasöre yazma talebi gönderebilir. Bu, tek başına başka kullanıcının dosyasını overwrite etmeyi zorlaştıran rastgele key üretimi (`:138-143`) nedeniyle sınırlı olsa da veri sınıflandırması/policy bypass riskidir.

### 9. Video presign client-supplied limitleri güveniyor

`src/app/api/video/presign/route.ts:59-80` `fileSize` ve `durationSeconds` body’den geliyor. `fileSize` yoksa boyut kontrolü atlanıyor; `durationSeconds` sunucu tarafında gerçek dosya görülmeden sadece request alanı olarak doğrulanıyor. `:82-86` `videoType === 'project'` seçimine göre R2 klasörü üretiliyor. Presigned URL sonrası doğrudan R2’ye gönderilen dosyada bu endpoint içinde içerik/gerçek boyut/süre doğrulaması yok. Bulgu kod doğrulamasıdır.

### 10. Device token süresiz doğrulanıyor

`src/app/api/auth/device-session/route.ts:7-11` imzalı tokena timestamp ekliyor. Ancak `src/app/api/auth/device-login/route.ts:7-22` tokenı doğrularken timestampin yaşı/expiry kontrol edilmiyor; yalnızca HMAC ve targetUid eşleşmesi kontrol ediliyor. Tokenı elde eden kişi onu süresiz biçimde kullanarak `generateCustomToken` çağırabilir. Custom tokenın bir saatlik expiry’si olsa da device tokenın yeniden üretimi sınırsızdır. Kod doğrulaması.

### 11. Verification code replay ve zayıf kod üretimi

`src/app/api/auth/send-code/route.ts:100-113` 6 haneli kodu `Math.random()` ile üretip 1 saat geçerli kaydediyor. `src/app/api/auth/verify-code/route.ts:35-43` sorguda `is_verified=false` koşulu yok; `:60-64` kodu doğrulanmış olarak işaretlese de `:35-43` sonraki çağrılar aynı kaydı yeniden bulabiliyor. Aynı kod expiry bitene kadar tekrar kullanılabilir. Kod doğrulaması.

### 12. AI özet anonim ve maliyet abuse riski

`src/app/api/ai-summary/route.ts:16-24` Firebase auth istemeden yalnızca IP tabanlı rate limit kullanıyor. `:64-79` her kabul edilen istekte Gemini çağrısı yapıyor. Rate limit fail-open veya x-forwarded-for spoof edilebilir ise API maliyeti ve hizmet tüketimi artabilir. Canlı Gemini çağrısı yapılmadı.

### 13. CSP gevşek

`next.config.js:120-135` CSP `script-src 'self' 'unsafe-inline' 'unsafe-eval'` içeriyor; ayrıca Google/CDN/Cloudflare alanlarına izin veriyor. `style-src` de `unsafe-inline`. `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'` olumlu. `unsafe-inline` ve `unsafe-eval`, bir XSS/DOM injection açığı bulunması hâlinde CSP’nin savunma değerini azaltıyor. Bu, sanitize katmanının doğru olmasını gereksiz kılmaz; iki katman ayrı risklerdir. Kod doğrulaması.

### 14. Sanitizer durumu ve yerel doğrulama

`src/lib/sanitize.ts:11-55` isomorphic-dompurify ve explicit whitelist kullanıyor. Gerçek whitelist ile yerel testte `<script>` ve event handler temizlendi, `javascript:` href kaldırıldı, SVG tamamen kaldırıldı. Ancak `style` attribute izinli olduğu için testte `background-image:url(javascript:alert(1))` style değeri olduğu gibi kaldı; etkili tarayıcı davranışı ayrıca değerlendirilmelidir. Makale renderı `src/app/makale/[slug]/page.tsx:369` `sanitizeHtml(renderArticleContent(...))` kullanıyor. Kalibrasyon gereği custom regex sanitizer iddiası desteklenmiyor.

### 15. RLS/service role mimarisi

`src/lib/supabase/server.ts:4-30` service-role istemcinin RLS bypass ettiği açıkça belirtiliyor. API route taramasında 78 route `supabaseAdmin` kullanıyor. `supabase/migrations/0003_enable_rls_policies.sql:4-34` bazı tabloları RLS ile açıyor; `:37-65` public read/owner write policyleri tanımlıyor. Migration listesinde videos, video_comments, club çoğu tablo, reports için write policyler ve rate_limits görünür değil. Service-role kullanan API’lerde API kontrolü tek erişim sınırı hâline geliyor.

## Canlı site kanıtları

- `https://ideora.com.tr/`: ana sayfa başlığı `ideora — Kampüsün Dijital Buluşma Noktası`; ana içerikte gözlem sırasında `Akış yükleniyor...`, forum panelinde `Henüz forum konusu yok.` görüldü. Footer bağımsız öğrenci projesi ve üniversiteyle resmi/organik bağ olmadığı uyarısını tekrar ediyor. Çerez bannerı `Kabul Et`/`Reddet` ile görünüyor.
- `https://ideora.com.tr/sozlesmeler/kvkk`: sayfa `17 Temmuz 2026` güncelleme tarihi gösteriyor; `tamamen bağımsız bir öğrenci projesi`, Ahmet Can Üzüm’ün gerçek kişi veri sorumlusu olduğu, Google Firebase/AdSense, Supabase, Cloudflare aktarımı ve 2 yıl trafik logu ifadeleri canlı metinde mevcut.
- `https://ideora.com.tr/sozlesmeler/gizlilik-politikasi`: zorunlu/güvenlik, tercih, analiz, reklam/hedefleme cookie sınıfları ve Google AdSense ortaklarının cookie kullanımı anlatılıyor.
- `https://ideora.com.tr/gizlilik-ve-kvkk`: kısa FAQ sayfası, Firebase/Supabase/Cloudflare/Google AdSense servis sağlayıcılarını ve veri simsarı satışının olmadığını söylüyor; ayrıntıları iki ana legal sayfaya yönlendiriyor.

## Hukuk kaynakları

- KVKK Kurumu, Aydınlatma Yükümlülüğü sayfası: https://www.kvkk.gov.tr/Icerik/2033/Aydinlatma-Yukumlulugu- — m.10 için veri sorumlusu kimliği, işleme amacı, aktarım alıcıları ve amaçları, toplama yöntemi/hukuki sebep ve m.11 haklarını sayıyor; açık rıza veya başka hukuki şart olsa da aydınlatmanın devam ettiğini belirtiyor.
- KVKK Kurumu VERBİS duyurusu: https://www.kvkk.gov.tr/Icerik/8426/Sorularla-Veri-Sorumlulari-Sicil-Bilgi-Sistemi-VERBIS-ve-Veri-Sorumlulari-Sicil-Bilgi-Sistemi-VERBIS-Kilavuzu-Guncellendi — 7 Ekim 2025 duyurusu, 6698 m.16 kapsamındaki kayıt/bildirim yükümlülüğü ve güncel kılavuzu belirtiyor; tek başına eşik rakamı vermiyor.
- T.C. Ticaret Bakanlığı Kayseri İl Müdürlüğü: https://kayseri.ticaret.gov.tr/yayinlar/tuketici/ticari-iletisim-ve-ticari-elektronik-iletiler-hakkinda-yonetmelik — yönetmeliğin gerçek/tüzel kişilerin mal/hizmet/işletme tanıtımı ve pazarlamasına yönelik ticari iletişimi kapsadığını açıklıyor.
- T.C. Cumhurbaşkanlığı Mevzuat Bilgi Sistemi 5651: https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=5651&MevzuatTur=1&MevzuatTertip=5 — resmî kanun kaydı açıldı; sayfa metin çıkarımı bu oturumda kanun maddelerini göstermedi, tam madde karşılaştırması için PDF/DOC bağlantısının ayrıca okunması gerekiyor.

### Derleme/kalite sonuçları

- `npm run type-check`: status 0; `tsc --noEmit` başarılı.
- `npm run lint`: status 0; Next lint başarılı ancak React Hook dependency ve `<img>` optimizasyonu uyarıları var. Örnek uyarılar: `src/app/[username]/profil-ana-icerik.tsx:793,869`, `src/app/admin-paneli/page.tsx:219,223`, `src/app/ayarlar/hesaplar/hesaplar-merkezi.tsx:67`, auth sayfalarında `@next/next/no-img-element`.
- `npm run build`: optimize production compilation succeeded, but page-data collection failed because local audit environment lacks `NEXT_PUBLIC_SUPABASE_URL` or `SUPABASE_SERVICE_ROLE_KEY`; failure logged at `/api/admin/reports` and related admin routes. This is a reproducibility/configuration finding, not proof that production deployment fails with configured secrets.

### Responsive/modal/service worker kanıtları

`src/components/shared/post-create-form.tsx:881` modal yüksekliğini `max-h-[85vh] sm:max-h-[90vh]` ile sınırlıyor; `100dvh` veya safe-area inset kullanımı bu dosyada görünmedi. `src/components/video/video-comments-modal.tsx:101-106` fixed modalda `h-[75vh] max-h-[600px]` kullanıyor; iOS URL bar/keyboard için `100dvh`, `env(safe-area-inset-bottom)` veya focus-scroll mekanizması görünmüyor. `CookieConsent.tsx:39-46` fixed bottom bannerdır ve safe-area inset kullanmaz.

`src/components/shared/global-create-modals.tsx:209-241` `showSpotModal` state/listener altyapısını içeriyor, ancak effect yalnızca `open-post-modal` ve `open-project-modal` eventlerini kaydediyor; `open-spot-modal` listenerı görünmüyor. Buna karşın `setShowSpotModal(true)` çağrısı mevcut. Bu, spot/video modalının staged-but-inactive veya kopuk altyapı olabileceğini gösterir.

`public/sw.js:47-61` `/api/init-home`, `/api/projects` ve `/api/video` yanıtlarını 24 saat `StaleWhileRevalidate` cache’inde tutuyor; HLS `.ts`/`.m3u8` dosyaları 3 gün CacheFirst. Bu, like/comment/silme gibi mutasyon yanıtları için route kapsamına bağlı olarak bayat içerik riski doğurabilir. `ServiceWorkerRegister` yalnızca production’da `/sw.js` kaydeder.
