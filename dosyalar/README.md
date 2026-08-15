# ideora

Erciyes Üniversitesi öğrencilerini tek bir dijital platformda buluşturan bağımsız öğrenci projesi. Paylaş, keşfet, bağlan.

> ⚠️ Bu bağımsız bir öğrenci projesidir. Üniversite rektörlüğü veya idari birimlerle resmi veya organik hiçbir bağı bulunmamaktadır.

## Teknoloji Yığını

| Katman | Teknoloji |
|---|---|
| Framework | Next.js 14 (App Router), TypeScript |
| Veritabanı | Supabase (PostgreSQL) |
| Kimlik Doğrulama | Firebase Auth (e-posta/şifre + Google + `@erciyes.edu.tr` kurumsal doğrulama) |
| Nesne Depolama | Cloudflare R2 (S3 uyumlu) — video ve görseller |
| Zengin Metin Editörü | TipTap (RibbonToolbar, Mermaid diyagram, Monaco kod bloğu, tablo, Word/PDF dışa aktarma) |
| AI Özet | Google Gemini API (`gemini-2.5-flash`) |
| Video Streaming | HLS.js — presigned R2 URL'leri üzerinden |
| İçerik Denetimi | nsfwjs + Gemini 2.5 Flash-Lite (Sunucuda Çift Katmanlı Moderasyon: Cinsellik + Şiddet/Silah/Kan) |
| E-posta | Nodemailer (Gmail SMTP) |
| Stil & Animasyon | Tailwind CSS + Framer Motion + Lenis Smooth Scroll |

## Özellik Haritası

- **Sosyal Akış:** Metin, görsel, video ve anket gönderileri; beğeni, yorum, repost, mention
- **Profil / LinkedIn Vitrini:** Deneyim, eğitim, sertifika, beceri, dil, sosyal bağlantı alanlarıyla profesyonel profil
- **Makaleler / Yazar Paneli:** TipTap zengin metin editörüyle makale yazma, taslak kaydetme, editör onayı, yayınlama
- **Forum:** Konu açma, anonim veya profilli entry yazma, trend konular
- **Projeler:** Öğrenci projeleri paylaşımı, proje güncellemeleri (milestone), yorum/beğeni
- **Kampüs Spot (Video):** Dikey kısa video paylaşımı, R2 presigned upload, HLS streaming, sunucu taraflı çift katmanlı NSFW/şiddet filtreleme
- **Kulüpler:** LinkedIn şirket sayfası mimarisinde 5 sekmeli kulüp yönetimi (Genel Bakış, Bağlı Projeler, Etkinlikler, Yönetim & Üyeler, Resmi Duyurular)
- **Keşfet & Arama:** Gönderi, kullanıcı, kulüp ve içerik keşfetme; OmniSearch (Cmd+K)
- **Koleksiyonlar:** Makale ve forum içeriklerini kişisel koleksiyonlara kaydetme
- **Bildirimler:** Takip, beğeni ve etkileşim bildirimleri
- **Admin & Editör Panelleri:** Kullanıcı rol yönetimi, başvuru onayları, şikayet raporları, istatistikler
- **Kimlik Doğrulama Akışı:** E-posta doğrulama kodu, şifre sıfırlama, Google ↔ e-posta hesap bağlama, kurumsal mail doğrulama
- **Onboarding:** Yazar rolü kazananlar için zorunlu kurulum akışı

## Kurulum

### Gereksinimler

- Node.js 22
- Bir [Supabase](https://supabase.com) projesi
- Bir [Firebase](https://console.firebase.google.com) projesi (Auth + Admin SDK)
- Bir [Cloudflare R2](https://developers.cloudflare.com/r2/) bucket'ı (video/görsel depolama)
- Bir [Google AI Studio](https://aistudio.google.com) Gemini API anahtarı
- Gmail hesabı + Uygulama Şifresi (e-posta gönderimi için)

### Adımlar

```bash
# 1. Bağımlılıkları yükle
npm install

# 2. Ortam değişkenlerini kopyala
cp .env.local.example .env.local

# 3. .env.local dosyasını kendi anahtarlarınla doldur
#    (Supabase, Firebase, Cloudflare R2, Gemini, Gmail bilgileri)

# 4. Geliştirme sunucusunu başlat
npm run dev
```

Site varsayılan olarak `http://localhost:3000` adresinde açılır.

### Ortam Değişkenleri

Tüm gerekli değişkenlerin listesi ve nereden alınacakları `.env.local.example` dosyasında açıklamalarıyla birlikte yer alır. Özet:

| Grup | Değişkenler |
|---|---|
| Supabase | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` |
| Firebase (İstemci) | `NEXT_PUBLIC_FIREBASE_*` (7 değişken) |
| Firebase (Sunucu / Admin SDK) | `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` |
| Cloudflare R2 | `CLOUDFLARE_R2_ACCOUNT_ID`, `CLOUDFLARE_R2_ACCESS_KEY_ID`, `CLOUDFLARE_R2_SECRET_ACCESS_KEY`, `CLOUDFLARE_R2_BUCKET_NAME`, `CLOUDFLARE_R2_PUBLIC_URL` |
| Gemini | `GEMINI_API_KEY` |
| E-posta | `EMAIL_USER`, `EMAIL_PASS` |
| Genel | `NEXT_PUBLIC_APP_URL` |

**Not:** `.env.local` dosyasını asla Git'e commit etme — `.gitignore` içinde olduğundan emin ol.

## Komutlar

```bash
npm run dev          # Geliştirme sunucusu
npm run build         # Production build
npm run start          # Production sunucusunu çalıştır (build sonrası)
npm run lint            # ESLint kontrolü
npm run type-check       # TypeScript tip kontrolü (derleme yapmadan)
```

## Proje Yapısı

```
src/
├── app/                  # Next.js App Router sayfaları ve API route'ları
│   ├── api/              # Backend API — auth, article, forum, post, projects,
│   │                     # clubs, collection, video, user, users, admin, search,
│   │                     # topics, ai-summary, init-home, upload
│   ├── (auth)/           # Giriş/kayıt/şifre sıfırlama (route grubu)
│   ├── [username]/       # Kullanıcı profili
│   ├── admin-paneli/     # Yönetici paneli
│   ├── editor-paneli/    # Editör onay paneli
│   ├── yazar-paneli/     # Makale yazma/taslak yönetimi
│   ├── editor-demo/      # ⚠️ Dev-only (production'da 404)
│   ├── makale/           # Makale okuma (ISR)
│   ├── forum/            # Forum başlıkları + entry
│   ├── projeler/         # Proje listesi
│   ├── gonderi/[id]/     # Gönderi detay
│   ├── kulup/ kulupler/  # Kulüp detay ve liste
│   ├── kesfet/           # İçerik keşfet
│   ├── yazarlar/         # Yazar listesi
│   ├── koleksiyon/       # Koleksiyonlar
│   ├── bildirimler/      # Bildirim merkezi
│   ├── ayarlar/          # Profil & hesap ayarları
│   ├── basvuru/          # Yazarlık başvurusu
│   ├── onboarding/       # Zorunlu kurulum akışı
│   ├── cv/               # CV sayfası
│   └── ...               # hakkimizda, iletisim, sss, gizlilik-ve-kvkk, sozlesmeler…
├── components/
│   ├── layout/           # Navbar, Footer, Sidebar, LenisProvider
│   ├── shared/           # PostCreateForm, PostDetailModal, OmniSearch, AiSummaryCard,
│   │                     # GlobalCreateModals, MentionTextarea, ReportModal, RepostModal…
│   ├── article/          # ArticleCard, TipTap Editör, ReadingProgressBar, TopicChips
│   ├── editor/           # RichTextEditor + RibbonToolbar (Mermaid, CodeCanvas, Table…)
│   ├── forum/            # EntryForm, EntryList, ForumKaydetButonu
│   ├── video/            # HlsPlayer, FeedVideo, VideoCommentsModal
│   ├── author/           # YazarKart
│   └── auth/             # GoogleSetPasswordModal
├── lib/
│   ├── firebase/         # clientApp.ts, admin.ts (verifyFirebaseToken)
│   ├── supabase/         # client.ts (anon), server.ts (service role — sadece server)
│   ├── storage/          # r2.ts (Cloudflare R2 + presigned URL)
│   ├── moderation/       # nsfw-checker.ts (CDN TF.js yükleme)
│   ├── i18n/             # LanguageContext.tsx, dictionaries.ts (TR/EN)
│   ├── constants/        # Uygulama sabitleri
│   ├── mail.ts, sanitize.ts, rate-limit.ts, utils.ts
│   ├── upload-helper.ts  # Görsel yükleme yardımcısı
│   ├── video-feed-manager.ts
│   └── video-thumbnail.ts
├── context/              # modal-context.tsx
├── hooks/                # use-debounce.ts
├── styles/               # globals.css
└── types/
    ├── database.types.ts # Supabase tablo tipleri (⚠️ manuel, CLI değil)
    ├── index.ts
    └── video.ts

dev-tools/                # Yalnızca geliştirme araçları (production'a dahil değil)
public/                   # Statik dosyalar (logo, og-image, manifest)
scripts/                  # Yardımcı scriptler
```

## Mimari Notlar

- **Kimlik doğrulama** istemci tarafında Firebase Client SDK ile, korumalı sayfa erişimleri `AuthProvider` ve sayfa seviyesi guard'larla yönetilir.
- **Tüm hassas API işlemleri** sunucu tarafında `verifyFirebaseToken` ile ayrıca doğrulanır — client-side kontroller tek başına yeterli görülmez.
- **Rol tabanlı yetkilendirme** (`anonim → kullanici → yazar → editor → admin`) hem client hem server tarafında kontrol edilir.
- **Supabase RLS aktif.** API route güvenliğine ek olarak Supabase row-level security politikaları da uygulanmaktadır.
- **Video streaming** HLS.js ile Cloudflare R2 presigned URL'leri üzerinden yapılır. Video yükleme akışı: istemci `/api/video/presign` → R2 presigned URL → direkt R2'ye yükleme.
- **Sunucu Tarafı Çift Katmanlı Moderasyon**: Yüklenen görsel ve videolar R2'ye kaydedilmeden önce sunucuda (`/api/upload`) süzgeçten geçirilir: 1. Katman `nsfwjs` (müstehcenlik/çıplaklık), 2. Katman `gemini-2.5-flash-lite` AI Vision (silah/kan/şiddet).

## Bilinen Eksikler / Sonraki Adımlar

- [ ] Otomatik test altyapısı yok (Vitest önerilir) — özellikle auth ve rol yönetimi akışları için öncelikli
- [ ] `database.types.ts` Supabase CLI ile yeniden üretilmeli (`npx supabase gen types typescript`)
- [ ] Boş durum (empty state) deneyimi için gerçek/örnek içerikle seed data planlanmalı

## Lisans / Katkı

Bu proje şu an bağımsız bir öğrenci girişimi olarak geliştirilmektedir. Katkı süreci henüz tanımlanmamıştır.
