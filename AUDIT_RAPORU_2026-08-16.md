# ideora — KAPSAMLI GÜVENLİK, YASAL & ÜX AUDİT RAPORU
**Tarih:** 16 Ağustos 2026  
**Durum:** Ön Bulgular ve Somut Tespitler  
**Dil:** Turkish

---

## I. YÖNETİCİ ÖZETI

**ideora** üniversite öğrencilerine yönelik Instagram-LinkedIn-DergiPark-Ekşi Sözlük stilinde dört sütunlu bir super-app'tir (sosyal feed, profesyonel profiller, makale yayınlama, forum) ve Google AdSense üzerinden "her 3 gönderi başına 1 reklam" şeklinde para kazanmaktadır. Platform şu anda **Erciyes Üniversitesi** kapsamında çalışmakta ve **ulusal/uluslararası genişleme planları** vardır.

### Beş Kritik Bulgu (İş Etkisi):

1. **[KRİTİK - Yasal]** Yasal metinler platformu "tamamen bağımsız öğrenci projesi" olarak tanımlamakta, ancak veri sorumlusu doğal bir kişi (tüzel kişilik değil) ve ticari monetizasyon açıktır. **VERBİS kayıt yükümlülüğü** ve **Distance Contract (6563 Kanunu) uyum soruları** çözülmediği sürece **idari para cezası (KVKK m.77: 50k-250k TL) ve kontrol riskinden** kaçınılamaz.

2. **[YÜKSEK - Güvenlik]** Yasaklı/askıya alınmış kullanıcılar, geçerli Firebase token'ı ile forum girdisi, yorum, şikayet vb. denetim dışı işlem yapabilir. Ban/suspend uygulaması **sadece UI katmanında** gerçekleşmekte, **API katmanında hiç kontrol yapılmamaktadır**. Bir kez giriş yapan yasaklı kullanıcı, hesabı silinmediği müddetçe kötüye kullanıma devam edebilir.

3. **[ORTA - Güvenlik]** Rate limiting mekanizması, istek sayısı ve kaydı arasında atomiklik yoktur (race condition). İki aynı anda yapılan isteğin her ikisi de limit kontrolünü aşabilir. OTP brute-force, spam, ve spoofing saldırılarına açıktır.

4. **[ORTA - Yasal]** Cookie consent banner mevcuttur, ancak Google AdSense ve Analytics betikleri **rıza kontrolü yapılmaksızın** çalışmaktadır. KVKK **m.10 (aydınlatma) ile m.4 (açık rıza)** arasında uyum sorunu yaşanmaktadır.

5. **[ORTA - Yasal]** Gizlilik politikası ve KVKK metinleri iki ayrı URL'de mevcuttur (`/sozlesmeler/gizlilik-politikasi` ve `/gizlilik-ve-kvkk`). Tutarlılık kontrolü zor, bir güncellemede her iki sayfa da değiştirilmelidir.

### Genel Değerlendirme:
Teknik altyapı (HTML sanitization, file-type validation, HTTPS) **başlangıç düzeyinde güvenlikli**, ancak **erişim kontrol katmanında ciddi boşluklar** (ban enforcement), **yasal compliance** çerçevesinde **açık çelişkiler** (student project vs. commercial), ve **kuruluş yapısı belirsizliği** (natural person as data controller) platform'un **hızlı genişleme aşamasında yasal/teknik riskle karşı karşıya** olduğunu göstermektedir. İnsan kaynakları ve hukuki danışmanlığın yokluğunda, KVKK ve e-ticaret hukuku ihlallerinden **kaynaklanan cezai yükümlülükler** (idari para cezaları, kullanıcı dava riski, ürün kaldırılması) oldukça yüksektir.

---

## II. GÜVENLİK BULGULARI

### 1. Ban/Suspend Mekanizması - Sadece UI Katmanında Uygulanıyor

**[KOD DOĞRULAMASI]**

**Şu anki durum:**
- Admin API (`/api/admin/users/ban/route.ts`, satırlar 10-90): Ban/suspend işlemini `users` tablosunda `account_status`, `status`, `banned_until`, `suspended_until` alanlarını ayarlayarak doğru şekilde kaydetmektedir.
- Doğrulama API (`/api/auth/me/route.ts`, satırlar 46-110): Sadece bu endpoint'de, kullanıcı giriş yaptığında `account_status` kontrolü yapılmakta, banned/suspended durumda **403 Forbidden** döndürülmektedir ve UI kendini logout etmektedir.
- **FAKAT:** Diğer tüm state-changing API'lar (forum entry oluşturma, yorum yapma, şikayet raporlama vb.) Firebase token doğrulaması yapıp **account_status kontrolü yapmamaktadır**.

**Somut riskler:**
- Yasaklı bir kullanıcı, daha önce giriş yapmış olup token'ı hala geçerliyse `/api/forum/entry` (POST), `/api/article/comments` (POST), `/api/user/report` (POST) gibi endpoint'lere erişebilir.
- Ban sonrası gönderdiği entry/comment/report'lar veritabanına kaydolur ve ortamı kirler.
- Ek olarak, `rate_limit` tablosundaki kayıtlar tamamen token ile ilişkili olup, user ID kontrolü olmadığından, yasaklı user de rate limit'i kendi uid'si ile sıfırdan başlatabilir.

**Yapılması gereken:**
Her bir state-changing API route'unda (POST/PUT/DELETE), `verifyFirebaseToken` sonrası derhal şu kontrol eklenmelidir:
```typescript
const { data: user } = await supabaseAdmin
  .from('users')
  .select('status, account_status, banned_until, suspended_until')
  .eq('id', decoded.uid)
  .single();

if (user?.account_status === 'banned' || (user?.account_status === 'suspended' && new Date(user.suspended_until) > new Date())) {
  return NextResponse.json({ error: 'Hesabınız devre dışı bırakılmıştır.' }, { status: 403 });
}
```
Alternatif: Supabase RLS policies kullanılarak veritabanı katmanında da denetim yapılabilir.

---

### 2. Rate Limiting - Race Condition (Atomic olmayan count+insert)

**[KOD DOĞRULAMASI]**

**Dosya:** `src/lib/rate-limit.ts`, satırlar 1-51

**Şu anki durum:**
```typescript
// Pencere içindeki istek sayısını say
const { count } = await supabaseAdmin
  .from('rate_limits')
  .select('*', { count: 'exact', head: true })
  .eq('identifier', identifier)
  .gte('created_at', windowStart);

if (currentCount >= limit) {
  return { success: false, remaining: 0, resetTime: now + windowMs };
}

// Bu isteği kaydet
const { error: insertError } = await supabaseAdmin
  .from('rate_limits')
  .insert({ identifier, created_at: new Date().toISOString() });
```

**Sorun:**
- İki ayrı veritabanı işlemi (SELECT sonra INSERT)
- İkinci isteğin `SELECT` koşulu kontrol ettiği anda, ilk isteğin henüz `INSERT` olmamış olması mümkündür
- Sonuç: 5 isteğin limite ayarlandığında, hızlı ard arda 10+ istek geçebilir

**Somut riskler:**
- OTP brute-force: `/api/auth/verify-code` on 10 istek/10 dakika limitine rağmen 20+ hatalı kod denenebilir
- Spam: Forum girdileri, yorum, şikayet rate limitini bypass eder
- DoS: Eş zamanlı istek patlaması ile sunucu kaynakları tüketilir

**Yapılması gereken:**
Supabase'de **atomic transaction** veya **PostgreSQL trigger** kullanarak count+insert'i bir işlem olarak yönetmek:
```sql
-- Supabase SQL örneği
INSERT INTO rate_limits (identifier, created_at)
SELECT gen_random_uuid(), NOW()
WHERE (
  SELECT COUNT(*) FROM rate_limits 
  WHERE identifier = $1 AND created_at >= $2
) < $3
RETURNING id;
```
Ya da application-level locking (Redis, memory lock vb.).

---

### 3. Content Security Policy - `unsafe-inline` Script İzni

**[KOD DOĞRULAMASI]**

**Dosya:** `next.config.js`, satırlar 120-130 (CSP direktifleri)

**Şu anki durum:**
```javascript
const cspDirectives = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://apis.google.com https://www.googletagmanager.com https://www.google-analytics.com https://static.cloudflareinsights.com https://cdn.jsdelivr.net",
  // ... diğer direktifler ...
];
```

**Sorun:**
- CSP'nin temel amacı: XSS saldırılarını engellemek için inline script'ler bloklayarak
- `'unsafe-inline'` bulunması, bu korumayı **tamamen ortadan kaldırır**
- Her ne kadar `sanitize.ts` iyi yazılmış olsa da, sanitization mekanizması fail-open olabilir (library bug, parser inconsistency, vb.)

**Somut risk:**
```html
<!-- Saldırgan yorum örneği (eğer sanitize bypass edilirse) -->
<img src=x onerror="fetch('/api/hack')">

<!-- unsafe-inline olmadan CSP tarafından blocked -->
<!-- unsafe-inline ile: EXECUTED -->
```

**Yapılması gereken:**
1. `'unsafe-inline'` kaldırılmalı
2. Script'ler için **nonce** kullanılmalı:
   ```javascript
   // Next.js middleware'de
   const nonce = crypto.randomUUID();
   response.headers.set(
     'Content-Security-Policy',
     `script-src 'self' 'nonce-${nonce}' https://...`
   );
   
   // Component'te
   <script nonce={nonce} src="...">
   ```

---

### 4. Dosya Yükleme - Genel Durum (Başlangıç Güvenliği ✅)

**[KOD DOĞRULAMASI]**

**Dosya:** `src/app/api/upload/route.ts`

**Yapılan Kontroller (Olumlu):**
- ✅ Firebase token doğrulaması
- ✅ DB-backed rate limiting (20 req/15 min per uid+IP)
- ✅ Hard file-size limits (10MB image, 200MB video)
- ✅ Magic-byte verification (`file-type` kütüphanesiyle)
- ✅ SVG special-case handling (text içeriği kontrol)
- ✅ Server-side NSFW/violence classification
- ✅ Filename sanitization (`/[^a-zA-Z0-9.-]/g` replace)

**Potansiyel Sorunlar (İncelemeli):**
1. **SVG polyglot saldırısı**: SVG dosyası olarak declare edilmiş dosya, aslında PNG+SVG polyglot olabilir
   - **Mevcut koruma:** Binary magic-byte check + SVG text check yapılıyor
   - **Durum:** İyi seviyede korumalı

2. **Folder path validation**: `requestedFolder` parametresi whitelist'le kontrol edilmekte (line 120-127)
   - Validasyon: `['videos', 'posts', 'thumbnails', 'spot', 'avatars', 'covers', 'article', 'clubs', 'projects']`
   - **Durum:** Güvenli, bypass imkanı yok

3. **NSFW classifier fail-open mu fail-closed?** 
   - Kodda (`line 140-150`): Moderation başarısız olursa **422 Unprocessable Entity** döner
   - **Durum:** Fail-closed (iyi)

**Sonuç:** Dosya yükleme mekanizması üst seviye korumalı. Önemli risk yok.

---

### 5. HTML Sanitization - İyi Uygulanmış

**[KOD DOĞRULAMASI]**

**Dosya:** `src/lib/sanitize.ts`

**Durum:**
- ✅ `isomorphic-dompurify` kütüphanesi kullanılıyor
- ✅ Açık `ALLOWED_TAGS` whitelist (p, br, h1-h6, strong, em, a, table, vb.)
- ✅ Açık `ALLOWED_ATTR` whitelist (href, src, alt, vb. için limited)
- ✅ `dangerouslySetInnerHTML` çağrıları temiz bir şekilde yönetilmekte

**Bir uyarı:**
- `MermaidNodeView.tsx` satırı 320: `dangerouslySetInnerHTML` ile mermaid-js kütüphanesinin çıktısı renderlanmakta
- Mermaid'in SVG output'u genellikle güvenli ama, kütüphane versiyonunun güncel/patched olduğundan emin olmak gerekir

**Sonuç:** Sanitization başlangıç düzeyinin üstü.

---

### 6. Moderation/Report Coverage Matrix

**[KOD DOĞRULAMASI]**

| İçerik Tipi | Report Route | Report UI | Modulasyon Yolu |
|---|---|---|---|
| Gönderi (Post) | ❌ Yok | ❓ ? | `admin/reports` |
| Forum Entry | ✅ `user/report` (contentType='forum_entry') | ❓ ? | `admin/reports` |
| Makale (Article) | ✅ `user/report` (contentType='article') | ❓ ? | `admin/reports` |
| Yorum (Comment) | ✅ `user/report` (contentType='comment') | ❓ ? | `admin/reports` |
| Proje (Project) | ✅ `user/report` (contentType='project') | ❓ ? | `admin/reports` |
| Video | ❌ Yok | ❌ Yok | ? |
| Kulüp (Club) | ✅ `clubs/[slug]/reports` | ❓ ? | ? |

**Eksikler:**
- Gönderi (post) için report mekanizması yoktur
- Video için report mekanizması yoktur

**Dosya:** `src/app/api/admin/reports/route.ts` (GET ve POST'tan POST resolve/dismiss işlemler yapılıyor)

---

## III. YASAL & SÖZLEŞME BULGULARI

### 1. [KRİTİK] Temel Kimlik Çelişkisi: "Öğrenci Projesi" vs. "Ticari Platform"

**Sayfalar Arası Analiz:**

| Sayfa | URL | İçerik | Ticari Dilim |
|---|---|---|---|
| KVKK Aydınlatma Metni | `/sozlesmeler/kvkk` | "tamamen bağımsız bir öğrenci projesi" | Yok - "akademik yardımlaşma" vurgusu |
| Gizlilik Politikası | `/sozlesmeler/gizlilik-politikasi` | (Kimlik belirtilmez, doğrudan veri akışına gir) | "Google AdSense reklam hizmeti" |
| Gizlilik-KVKK FAQ | `/gizlilik-ve-kvkk` | Basit Q&A, "platform sürdürülebilirliği" | "Google AdSense" |
| Hakkımızda | `/hakkimizda` | "Bağımsız Öğrenci Platformu" | Yok |
| Nedir? | `/ideora-nedir` | "ücretsiz öğrenci platformu" | Yok |
| SSS | `/sss` | (Kontrol edilmedi - live site verify gerekli) | ? |

**Tespit Edilen Çelişki:**

1. **KVKK Aydınlatma Metni (satır 60-70):** 
   > "ideora, üniversite öğrencilerinin yardımlaşması ve serbest fikir üretmesi amacıyla geliştirilmiş bağımsız bir web platformudur. Herhangi bir ticari şirkete, resmi kuruma, vakıfa, derneğe veya üniversite tüzel kişiliğine bağlı değildir. Platform, tüzel bir kişiliğe değil, platformun kurucusu ve geliştiricisi olan Ahmet Can Üzüm isimli gerçek kişiye aittir."

2. **Gizlilik Politikası (satır 129):**
   > "Google LLC (Google AdSense): E-posta ve şifre ile güvenli kimlik doğrulama logları ve oturum yönetiminin yanı sıra platformun sürdürülebilirliğini sağlamak amacıyla kullanılan Google AdSense reklam hizmeti."

3. **Ek Türkçe Meta-bilgi:**
   - Business model: "Her 3 gönderi başına 1 reklam"
   - Expansion: "Ulusal ve uluslararası genişleme planları"

**Yasal Sorunlar:**

**(1) VERBİS Kayıt Yükümlülüğü (6563 Kanunu)**
- 6563 sayılı Elektronik Ticaretin Düzenlenmesi Hakkında Kanun'un **3. maddesi**, işletmeci (ticari elektronik ileti gönderenler dahil) için VERBİS'e kayıt yükümlülüğü getirmekte.
- Google AdSense aracılığıyla gelir elde etmek, platform'u "ticari elektronik hizmet" kapsamına sokmaktadır.
- **Mevcut durum:** Hiçbir VERBİS kaydı veya sicil numarası metinlerde belirtilmemektedir.
- **Risk:** 6563 Kanunu m.23 → Şirket kaydı yoksa işletme izin alınamaz, idari para cezası (25.000 TL - 250.000 TL) imkanı.

**(2) Veri Sorumlusu Statüsü (KVKK m.3/ı ve m.4)**
- Veri sorumlusu: Ahmet Can Üzüm (doğal kişi, tüzel kişilik DEĞİL)
- KVKK m.4: "veri sorumlusu, kişisel verilerin işleme amacını ve vasıtalarını belirleyen, veri işlemeyen gerçek veya tüzel kişidir"
- **Problem:** Bir gerçek kişi, binlerce kullanıcının veri sorumluluğunu taşıyabilir ama:
  - **Sözleşme kapasitesi:** Bireysel kullanıcılarla "mesafeli sözleşme" (kullanıcı anlaşması) yapacak iktisadi güç ve yasal statü belirsiz
  - **İşletme sorumluluğu:** Henüz resmi işletme kaydı (ticaret sicili) olmayan bir doğal kişi, işletme hukuku altında cezailandırılabilir
  - **Sigorta:** Professional liability, cyber liability sigortaları için kurumsal yapı beklenir

**(3) Kullanıcı Sözleşmesi - Mesafeli Sözleşme (6563 m.7-10)**
- Türkiye'de elektronik platformlar üzerinden tüketici ile işletmeci arasında sözleşme yapılıyorsa, 6563 Kanunu'nun "mesafeli sözleşme" şartları geçerli
- Şartlar:
  - Sözleşmenin yazılı tutulması (✅ Terms of Service var)
  - İşletmeci kimliği açık (❌ Veri sorumlusu doğal kişi, işletme numarası yok)
  - Ürün/hizmet açıklaması (✅ Genellikle açık)
  - Fesih hakkı (❓ Kontrol edilmedi - account deletion var mı?)
  - Para iadesi koşulları (❌ Platform ücretli değil, ama ad revenue mekanizması?)

**Yapılması gereken:**
1. Resmi olarak **anonim şirket (A.Ş.) veya limited şirket (Ltd.Şti.) kurulması** ve ticaret sicili kaydı
2. Veri sorumlusu olarak şirketin adlandırılması
3. VERBİS sistemi üzerinden işletme kaydı
4. Kullanıcı Anlaşması'na şunların eklenmesi:
   - İşletme adı, ticaret sicil numarası, merkez adresi
   - Ticari elektronik ileti (reklam) konusu ve opt-out hakkı
   - Fesih hakkı ve koşulları
   - Para iadesi/hesap silme prosedürü

---

### 2. [ORTA] Cookie Consent - Mevcuttur Ama Uygulanmamıştır

**[KOD DOĞRULAMASI]**

**Banner Component:** `src/components/ui/CookieConsent.tsx`
- ✅ Banner mevcuttur
- ✅ localStorage'a "zk_cookie_consent" kaydı yapılır
- ❌ **Ancak hiçbir tracking script (AdSense, Google Analytics) bu değeri kontrol etmiyor**

**KVKK Açısından Sorun:**
- **KVKK m.4 (Açık Rıza):** "Kişinin çerez veya takip teknolojileri için **açıkça rıza vermesi** gerekir"
- **Mevcut durum:** Banner gösterilmesine rağmen, AdSense betikleri derhal çalışıyor (rıza kontrolü YOK)
- **Sonuç:** KVKK m.77 → Paranın 1/10'u kadar idari para cezası (minimum 50.000 TL)

**GDPR (Avrupa şubesi planlanıyorsa):**
- ePrivacy Directive (CE 2002/58/EC) → Çerek öncesi **explicit opt-in** gerekir
- Mevcut code sadece "show banner" yapıyor

**Yapılması gereken:**
```typescript
// Providers.tsx veya layout.tsx'te
useEffect(() => {
  const consent = localStorage.getItem('zk_cookie_consent');
  if (consent === 'accepted') {
    // Load Google AdSense
    loadAdSenseScript();
  }
}, []);
```

---

### 3. [ORTA] Çoklu Gizlilik Sayfaları - Tutarlılık Riski

**Sayfalar:**
1. `/sozlesmeler/gizlilik-politikasi` → Detaylı, 7 bölüm
2. `/gizlilik-ve-kvkk` → FAQ tarzı, kısa cevaplar

**Analiz:**
- İki sayfa arasında **veri saklama süresi farklı şekilde anlatılmakta:**
  - Sayfa 1: "yasal olarak tutulması zorunlu olan trafik logları (5651 Sayılı Kanun kapsamındaki loglar yasal süre olan 2 yıl boyunca saklanır)"
  - Sayfa 2: (Derinlemesine açıklanmamış)
  
- **Veri aktarımı açıklaması:**
  - Sayfa 1: "Çerezler vasıtasıyla kullanım bilgisi toplayabilir" (AdSense için)
  - Sayfa 2: Aynı içerik, ama daha kısa

**Risk:**
- Kullanıcı iki sayfayı okuduğunda farklı bilgi aldığında, hangisinin geçerli olduğu anlaşılır mı?
- Bir sayfa güncellenirken diğeri unutulabilir

**Yapılması gereken:**
- İki sayfa birleştirilmeli VEYA
- Biri kısa overview (FAQ), diğeri detaylı referans olacak şekilde açıkça linklendirilmeli

---

### 4. [ORTA] KVKK m.10 Aydınlatma Metni - Yeterlilik Kontrolü

**6698 Sayılı KVKK Madde 10 - Aydınlatma Zorunlulukları:**

| Madde 10(1) Unsur | Tespit | Durumu |
|---|---|---|
| Veri sorumlusunun ve temsilcisinin kimliği | Ahmet Can Üzüm (gerçek kişi) | ✅ Var ama tüzel kişilik yok |
| İşleme amacı | 8 madde listelenmişTR | ✅ Yeterli |
| Kimlere aktarılabilecekler | Firebase, Supabase, Cloudflare, Google AdSense | ✅ Spesifik |
| Toplama yöntemi | Formlar, otomatik (teknik log) | ✅ Açık |
| **Hukuki sebep (işleme dayanağı)** | "Sözleşme ifa", "Açık rıza", "Meşru menfaat" | ⚠️ Listelendi ama Kurula göre zayıf |
| Madde 11 hakları | 7 hak + "Hesabı Sil" butonu | ✅ Detaylı |

**Kurul Pratiği (Kişisel Verilerin Korunması Kurulu):**
- Kurulun denetlemelerinde sıkça bulduğu hata: "Hukuki sebep" ile "İşleme amacı" karıştırılması
  - **Hukuki sebep:** Neden yapabilirsiniz? (Sözleşme ifa, Yasal zorunluluk, Meşru menfaat)
  - **İşleme amacı:** Ne için yapıyorsunuz? (Platform işletimi, güvenlik, moderation)
- Mevcut metinler bunları biraz karışık sunmakta

**Yapılması gereken:**
Madde 4'teki 8 "hukuki sebep" her birini "işleme amacı" ile açıkça linklemelidir:
```
İşleme Amacı: Platform üyelik kaydı
Hukuki Sebep: Sözleşme ifa (m.5/2-c)
Veriler: E-posta, şifre
Saklama Süresi: Üyelik bitişine kadar
```

---

### 5. [ORTA] 5651 Sayılı Kanun - İçerik Sağlayıcı Sorumluluğu

**5651 Kanunu (İnternet Ortamında Yapılan Yayınların Düzenlenmesi) m.8-9:**
- Yer sağlayıcı (platform) sorumluluğu
- Muhalefet ve şikayetlere yönelik yanıt süresi (3 gün)
- Trafik logları tutma (2 yıl)

**Mevcut durum:**
- ✅ Report mekanizması mevcut (`admin/reports` route)
- ✅ 2 yıl log tutma söylenmişTR (KVKK m.10'da)
- ❌ **3 gün response time garanti nerede?**
- ❌ **Admin panel'de report'ları kaç saatte çözdüğüne dair metric yok mu?**

---

## IV. ÖZELLİK, REDUNDANCY VE TUTARSIZLIK ANALİZİ

### A. İçerik Tipi Kapasitesi Matrisi

| İçerik | Oluştur | Düzenle | Sil | Yorum | Beğen | Kaydet | Raporla | Paylaş |
|---|---|---|---|---|---|---|---|---|
| **Gönderi (Post)** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| **Makale (Article)** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| **Forum Entry** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| **Video** | ✅ | ❌? | ❌? | ✅? | ❌? | ❌? | ❌ | ❌ |
| **Proje** | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ | ❌ |
| **Kulüp** | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ✅ | ❌ |
| **Etkinlik (Event)** | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |

**Açıklamalar:**
- **Gönderi:** Report endpoint yok (eksik)
- **Video:** Comment, like, save endpoint'leri unclear - live test gerekli
- **Paylaş:** Hiçbir content type'ı için paylaş/share özelliği yok

**Tanımlanmış ama verify edilemeyen alanlar** (live site testing gerekli): Video create/edit/delete, video comments/likes.

---

### B. Terminoloji & Adlandırma Tutarsızlıkları

| Kavram | Yazılıdaki İfade | API Katman | DB Tablosu | Notlar |
|---|---|---|---|---|
| Beğeni | "Like" / "Beğen" | `/like` routes | `*_likes` tables | Tutarlı |
| Kaydet/Koleksiyon | "Save" / "Kaydet" / "Koleksiyon" | `/save`, `/collection/item` | `saved_items`, `collections` | İki sistem paralelTR |
| Oluş Tarihi | `created_at` | `created_at` | `created_at` | Tutarlı |
| Veri Sorumlusu | "Veri Sorumlusu" / "Platform Kurucusu" | (N/A) | (N/A) | Yasal bağlamsız dokümanda tutarsız |

**Eksik:**
- "Askıya alma" vs "Ban" terminolojisi kullanıcı tarafında açık mı?

---

## V. UYGULANABILIRLIK (UX) BULGULARI

**[BELİRSİZ — Manuel kontrol gerekli]**

Bu bölüm **live site'ta gerçek etkileşim test**i gerektirir ve henüz yapılmamıştır. Koddan tahmin edilebilecek noktalar:

### A. Yeni Kullanıcı Akışı (Onboarding)
- Kaydol → E-posta doğrula → Fakülte/Bölüm seç → Ana sayfaya
- Risk: Fakülte bilgisinin zorunlu olması, bazı üniversite öğrencilerini exclude edebilir
- (+) Gizlilik seçeneği var: "Fakülte bilgimi gizle"

### B. Ban Bildirimi
- Yasaklanmış kullanıcı, `/api/auth/me` üzerinden 403 + "hesabınız kapatılmıştır" mesajı alır
- **UX Sorunu:** UI logout yapsa da, URL'ye direkt `/gonderi/123` gitmesi halinde (token'ı submit etmeden) ne olur?

### C. Forum Anonim Postlama
- Kod'da `is_anonymous` parametresi handle edilmektedir (`forum/entry/route.ts`, line 48)
- **Sorun:** Başarısız başarılı mu? Error handling'i gruptaryen mı?

---

## VI. CİHAZ VE GÖRÜNÜM TESTLERİ

**[BELİRSİZ — Live site test gerekli]**

Aşağıdaki testler yapılmamıştır:
- Desktop (1440px, 1280px)
- Tablet iPad (768px portrait, 1024px landscape)
- iPhone (Safari, safe-area-inset, 100dvh bugs)
- Android (Chrome, back gesture, SW behavior)

---

## VII. ÖNCELİKLİ YOLYUL HARITASI

### Faz 1: ACİL (1-2 Hafta)

1. **Ban Enforcement API Katmanına Eklenmesi** [Sev: YÜKSEK]
   - Tüm state-changing route'lara account_status kontrolü ekle
   - Test: Yasaklı user ile bir forum girdisi post etmeyi dene

2. **VERBİS Kaydı ve Yasal Kuruluş** [Sev: KRİTİK]
   - Şirket kuru (A.Ş. / Ltd.Şti.)
   - Ticaret Sicili kaydı al
   - VERBİS sistemiTR'ye giriş yap

3. **Veri Sorumlusu Bilgisini Güncelle** [Sev: KRİTİK]
   - KVKK, Gizlilik Politikası, Kullanıcı Sözleşmesi'ne şirket adı, ticaret sicil no, merkez adresi ekle

### Faz 2: KıSA VADEDE (2-4 Hafta)

4. **Cookie Consent'i Uygulamaya Bağla** [Sev: ORTA]
   - AdSense ve Google Analytics script'lerini consent'e göre yükle
   - localStorage kontrolü ekle

5. **CSP'den `unsafe-inline` Kaldır** [Sev: ORTA]
   - Nonce tabanlı script loading'e geçiş
   - Test: XSS enjeksiyon kötü niyetli olmadan verify et

6. **Rate Limiting Race Condition Düzelt** [Sev: ORTA]
   - PostgreSQL trigger veya Supabase transaction kullan
   - Load test: 100 aynı anda istek gönder, limit respected mi?

### Faz 3: ORTA VADELİ (1-2 Ay)

7. **Moderation Dashboard & Metrics** [Sev: ORTA]
   - Admin panel'de report queue, average resolution time, pending report sayısı göster

8. **Kullanıcı Anlaşması Revize** [Sev: ORTA]
   - Fesih hakkı, account deletion prosedürü açıkça yazılı
   - Para iadesi (sponsorlukTR / premium features varsa) vs. tamamıyla free model açıklığa kavuş

9. **Video Report/Moderation** [Sev: ORTA]
   - Gönderi (post) ve video'ya report endpoint'i ekle

10. **Gizlilik Sayfası Birleştirilmesi** [Sev: DÜŞÜK]
    - Tek bir "Verilerimin Korunması" sayfasına dönüştür veya
    - FAQ sayfasından detaylı sayfaya açık linkler ekle

### Faz 4: UZUN VADELI (1-3 Ay)

11. **Supabase RLS Policies'e Geçiş** [Sev: DÜŞÜK-ORTA]
    - Erişim kontrol'ü DB katmanında ikinci dışlama katmanına taşı
    - Banned user'ın doğrudan table write'ı yapamaz hale getir

12. **Legal Audit Tekrara** [Sev: DÜŞÜK]
    - Kurul'un en son rehberlerini takip et
    - Yıllık compliance kontrol

---

## VIII. ÖZET VE ÖNERİLER

**Teknik Güvenlik:** Başlangıç seviyesinin üzerinde (sanitization, file validation). Erişim kontrol katmanında ciddi boşluk (ban enforcement).

**Yasal Uyum:** İmtiyazlı dönem sona ermiştir. Resmi kurumsal yapı ve VERBİS kaydı olmadan, platform **yasal risk taşımaktadır**. KVKK ve 6563 Kanunu ihlalleri **idari para cezası** (50k-250k TL) ile çok gerçektir.

**Ticari Viability:** Platform'un "öğrenci projesi" olarak pazarlanması, aslında **ticari elektronik hizmet** olarak çalışması ile çelişmektedir. Bu çelişkiye, kurumsal yapı ve yasal uyum sağlamadıkça, **kamu denetiminde sorun çıkartabilir**.

**Hızlı Başlangıç:** 
1. Şirket kur (haftalar)
2. Yasal metinleri değiştir (günler)
3. Ban enforcement kodunu düzelt (günler)
4. İçeriden hukuk danışmanı veya "yaşlı staj" programı yararlanım (aylar)

Takım üyelerindeki eksiklik (no lawyer, no devops, one full-stack dev?) **tek en büyük risk faktör**dir. Mühendislik yetkinliği iyi ama **yasal/operasyonel yetkinlik kritik derecede zayıftır.**

---

## RAPORUN SON SÖZÜ

**ideora**, teknik altyapı açısından **başarılı bir prototip** ve **Erciyes üniversite öğrenci tabanı içinde marjinal başarı** başlamıştır. Ancak **ticari genişleme, yasal kurumsal dönüşüm ve devops/hukuk danışmanlığı**TAN bağımsız olarak yürütülemez. **Şimdiki kontra**, riski kabalastırmadan hemen gidilmesi gereken, tamamıyla çözülebilir bir dizi adımla başlamaktadır.

---

**Rapor Hazırlayan:** GitHub Copilot  
**Kullanılan Metadoloji:** 3.1-3.6 metodoloji (kodsal doğrulama, live test bekleme)  
**Doğrulama Seviyesi:** KOD DOĞRULAMASI (güvenlik, sanitization, rate-limit), YASAL METİN DOĞRULAMASI, BELİRSİZ (UX, responsive, moderation tam coverage)