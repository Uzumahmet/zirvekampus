# 🎓 ideora — Proje Referans Dosyası (proje.md)

> **Bu dosya, projeye yeni başlayan bir geliştirici veya AI agent'ın kodu baştan taramak yerine okuyabileceği teknik haritadır.**
> Vizyon ve tanıtım için `TANITIM.md` dosyasına bakın — bu dosya sadece teknik gerçeklere odaklanır.
> AI agent kuralları ve komutlar için → `FOR_AGENTS.md`

---

## 1. Mimari Kararlar

| Katman | Teknoloji | Not |
|---|---|---|
| Framework | Next.js 14 (App Router) + TypeScript | `npm run dev` / `npm run build` |
| Veritabanı | Supabase (PostgreSQL) | Service Role Key ile sunucu tarafı erişim |
| Kimlik Doğrulama | Firebase Authentication | Google + e-posta/şifre + `@erciyes.edu.tr` kurumsal doğrulama + hesap bağlama |
| Güvenlik | Çift katmanlı: Next.js API + Supabase RLS | Firebase Admin SDK ile token doğrulama, API route'larında rol kontrolu **gerçekten uygulanıyor** (client-side guard'a ek olarak) |
| Nesne Depolama | Cloudflare R2 (S3 uyumlu) | Video/görsel yüklemeleri, presigned URL akışı |
| Video Streaming | HLS.js | R2 presigned URL'leri üzerinden; `lib/video-feed-manager.ts` ile feed yönetimi |
| Editör | TipTap + özel RibbonToolbar | Monaco kod bloğu, Mermaid diyagram, tablo, sayfa sonu, Word/PDF dışa aktarma (`docx`, `html2pdf.js`, `mammoth`) |
| İçerik Moderasyonu | nsfwjs + Gemini 2.5 Flash-Lite | Sunucu tarafında çift katmanlı tarama (`nsfw-checker-server.ts`): Cinsellik + Şiddet/Silah/Kan |
| E-posta | Nodemailer (Gmail SMTP) | Doğrulama kodu, şifre sıfırlama |
| AI | Google Gemini API (`gemini-2.5-flash`) | Günün özet kartı |
| Stil | Tailwind CSS + shadcn/ui + next-themes | Varsayılan koyu tema |
| Animasyon | Framer Motion + Lenis | Smooth scroll, micro-interactions |
| Deploy | Firebase App Hosting | `apphosting.yaml` mevcut, domain: `ideora.com.tr` |

---

## 2. Ortam Değişkenleri

Gerçek kaynak (`process.env.*` referansları) taranarak doğrulanmıştır. Tam liste ve açıklamalar `.env.local.example` dosyasındadır:

- **Supabase:** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- **Firebase (istemci):** `NEXT_PUBLIC_FIREBASE_API_KEY`, `_AUTH_DOMAIN`, `_PROJECT_ID`, `_STORAGE_BUCKET`, `_MESSAGING_SENDER_ID`, `_APP_ID`, `_MEASUREMENT_ID`
- **Firebase (sunucu/admin):** `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`
- **Cloudflare R2:** `CLOUDFLARE_R2_ACCOUNT_ID`, `_ACCESS_KEY_ID`, `_SECRET_ACCESS_KEY`, `_BUCKET_NAME`, `_PUBLIC_URL`
- **Gemini:** `GEMINI_API_KEY`
- **E-posta:** `EMAIL_USER`, `EMAIL_PASS`
- **Genel:** `NEXT_PUBLIC_APP_URL`

---

## 3. Veritabanı — Gerçek Tablo Kullanımı

⚠️ **Şema Güncellemesi:** Tüm veritabanı şeması ve kod tabanı İngilizce `snake_case` standartlarına dönüştürülmüştür. Migration'lar `supabase/migrations/` altında numaralı dosyalar olarak tutulmaktadır.

### Kullanıcı & Kimlik
- `users` — Firebase UID ile eşleşen profil (experiences/educations/certifications/skills JSONB alanları dahil)
- `user_follows`, `user_likes` — takip ve profil beğeni ilişkileri
- `author_applications`, `author_topics` — yazarlık başvuru süreci ve ilgi alanları
- `linked_accounts` — Google ↔ e-posta hesap bağlama
- `verification_codes` — e-posta doğrulama kodları

### Sosyal Akış
- `posts`, `post_likes`, `post_comments` — ana sayfa feed gönderileri
- `saved_posts` — kaydedilen gönderiler
- `reports` — şikayet/rapor sistemi

### Makale/Blog
- `articles`, `topics`, `article_topics`, `article_likes`, `saved_articles`

### Forum
- `forum_threads`, `forum_entries`, `saved_forum_threads`

### Video (Kampüs Spot)
- `videos`, `video_likes`, `video_comments`

### Projeler
- `projects`, `project_likes`, `project_comments`, `project_updates`, `project_update_likes`, `project_update_comments`
- `project_recruitment_listings`, `project_recruitment_applications`, `project_handovers`

### Kulüpler
- `clubs` (banner_url, university, category, website_url, instagram_url, linkedin_url eklendi), `club_announcements` (duyurular/resmi gönderiler), `club_members`, `club_projects`, `club_events`, `club_event_rsvps`, `club_recruitments`, `club_recruitment_applications`, `club_handovers`, `club_handover_approvals`, `club_violations`, `club_teams`

### Koleksiyon & Yardımcılar
- `collections`, `collection_items`
- `notification_read_statuses` — kullanıcının son bildirim okuma zamanı

**Bildirimler hakkında not:** Ayrı bir statik bildirimler ana tablosu bulunmamaktadır. `/api/user/notifications` route'u, bildirimleri `user_follows`, `user_likes`, `project_likes`, `project_comments`, `posts`, `post_likes`, `post_comments`, `articles` gibi tablolardan **anlık (on-the-fly) hesaplayarak** üretir.

**Rol sistemi:** `user_role` ENUM (`anonymous → user → author → editor → admin`)

### Öneri
`npx supabase gen types typescript --project-id <id> > src/types/database.types.ts` komutuyla tip dosyasını gerçek şemadan otomatik yeniden üretmek doğru olur — elle bakımı zor ve şu an geride kalmış durumda.

---

## 4. Dosya Yapısı (Doğrulanmış, Tam)

```
src/
├── app/
│   ├── api/                  # Backend API route'ları
│   │   ├── auth/             # me, register, register-check, send-code, verify-code,
│   │   │                     # send-reset-link, reset-password-token, link, resolve, switch
│   │   ├── user/             # update, notifications, saved, clubs, posts,
│   │   │                     # onboarding, connections, suggestions, topics, repost, report
│   │   ├── admin/            # applications, email, reports, stats, users
│   │   ├── article/          # CRUD + article/save
│   │   ├── articles/         # Liste/filtreleme
│   │   ├── forum/            # Başlık & entry CRUD
│   │   ├── post/             # Gönderi CRUD + post/save
│   │   ├── projects/         # CRUD + [id]/ + like/
│   │   ├── video/            # CRUD + [id]/ + presign/
│   │   ├── upload/           # Görsel yükleme
│   │   ├── clubs/            # CRUD + [slug]/
│   │   ├── collection/       # Koleksiyon yönetimi
│   │   ├── topics/           # Konu listesi
│   │   ├── author/           # Yazar profil
│   │   ├── search/           # OmniSearch
│   │   ├── users/            # users/kesfet, users/search
│   │   ├── ai-summary/       # Gemini özet (rate-limited)
│   │   └── init-home/        # Anasayfa başlangıç verisi
│   │
│   ├── (auth)/               # giris-yap, kayit-ol, sifre-sifirla
│   ├── [username]/           # Kullanıcı/yazar profili (SSR)
│   ├── admin-paneli/         # Admin yönetim paneli
│   ├── editor-paneli/        # Editör onay paneli
│   ├── yazar-paneli/         # Makale yazma + TipTap editör
│   ├── editor-demo/          # ⚠️ Dev-only (production'da notFound())
│   ├── makale/[slug]/        # Makale okuma (ISR)
│   ├── forum/                # Başlık listesi + [topic-slug]/ + yeni/
│   ├── projeler/             # Proje listesi
│   ├── gonderi/[id]/         # Gönderi detay sayfası
│   ├── kulupler/             # Kulüp listesi
│   ├── kulup/[slug]/         # Kulüp detay
│   ├── kesfet/               # Filtrelenmiş içerik akışı
│   ├── yazarlar/             # Yazar listesi
│   ├── koleksiyon/[id]/      # Koleksiyon detay
│   ├── bildirimler/          # Bildirim merkezi
│   ├── ayarlar/              # Profil & hesap ayarları + hesaplar/
│   ├── basvuru/              # Yazarlık başvurusu
│   ├── onboarding/           # Zorunlu yazar kurulum akışı
│   ├── cv/                   # CV sayfası
│   ├── hakkimizda/           # Hakkımızda
│   ├── iletisim/             # İletişim
│   ├── sss/                  # Sık sorulan sorular
│   ├── gizlilik-ve-kvkk/     # Gizlilik politikası
│   ├── sozlesmeler/          # Hizmet şartları
│   ├── nasil-uye-olunur/     # Üyelik rehberi
│   ├── zirve-kampus-nedir/   # Platform tanıtımı
│   ├── sitemap.ts / robots.ts # SEO
│   └── layout.tsx, page.tsx, providers.tsx, error.tsx, loading.tsx, not-found.tsx
│
├── components/
│   ├── ui/           # shadcn/ui atomik bileşenler
│   ├── layout/       # navbar.tsx, navbar-wrapper.tsx, footer.tsx, sidebar-forum.tsx, lenis-provider.tsx
│   ├── shared/       # post-create-form.tsx, post-detail-modal.tsx, global-create-modals.tsx,
│   │                 # omni-search.tsx, ai-summary-card.tsx, mention-textarea.tsx,
│   │                 # koleksiyona-ekle-butonu.tsx, follow-suggestions.tsx,
│   │                 # report-modal.tsx, repost-modal.tsx, post-options-menu.tsx,
│   │                 # author-required-modal.tsx, about-account-modal.tsx,
│   │                 # media-protection.tsx, post-description.tsx, custom-dialogs.tsx
│   ├── article/      # article-card.tsx, editor-tiptap.tsx, reading-progress-bar.tsx,
│   │                 # topic-chips.tsx, makale-kaydet-butonu.tsx
│   ├── editor/       # RichTextEditor + RibbonToolbar + özel node'lar
│   │                 # (Mermaid, CodeCanvas, Image, PageBreak, vb.)
│   ├── forum/        # entry-form.tsx, entry-list.tsx, forum-kaydet-butonu.tsx
│   ├── video/        # hls-player.tsx, feed-video.tsx, main-feed-video-card.tsx,
│   │                 # video-comments-modal.tsx
│   ├── author/       # yazar-kart.tsx
│   └── auth/         # google-set-password-modal.tsx
│
├── lib/
│   ├── firebase/         # clientApp.ts, admin.ts (verifyFirebaseToken)
│   ├── supabase/         # client.ts (anon key), server.ts (service role — sadece server)
│   ├── storage/          # r2.ts (Cloudflare R2 S3 istemcisi + presign)
│   ├── moderation/       # nsfw-checker.ts (CDN'den dinamik TF.js/nsfwjs yükleme)
│   ├── i18n/             # LanguageContext.tsx, dictionaries.ts (TR/EN)
│   ├── constants/        # Uygulama sabitleri
│   ├── mail.ts           # Nodemailer (Gmail SMTP)
│   ├── sanitize.ts       # DOMPurify tabanlı HTML temizleme
│   ├── rate-limit.ts     # In-memory rate limiter
│   ├── utils.ts          # cn(), slugify(), yardımcılar
│   ├── upload-helper.ts  # Görsel yükleme yardımcısı
│   ├── video-feed-manager.ts
│   └── video-thumbnail.ts
│
├── context/          # modal-context.tsx (global modal yönetimi)
├── hooks/            # use-debounce.ts
├── styles/           # globals.css
└── types/
    ├── database.types.ts  # ⚠️ Manuel yazılmış, CLI değil — gerçek şemayı yansıtmıyor olabilir
    ├── index.ts
    └── video.ts

dev-tools/            # Yalnızca geliştirici araçları (production'a dahil değil)
public/               # Statik dosyalar (logo, og-image, manifest)
scripts/              # Yardımcı scriptler
```

**Kök dizindeki önemli dosyalar:** `apphosting.yaml`, `firebase.json`, `.firebaserc`, `storage.rules`, `next.config.js`, `tailwind.config.ts`, `gitguncelleme.bat`, `guncelle.bat`, `host.bat`, `zip_project.bat`.

---

## 5. Özellik Modülleri (Kısa Referans)

| Modül | Route | Durum |
|---|---|---|
| Sosyal Akış | `/` (page.tsx) | ✅ Çalışıyor — metin/görsel/video/anket gönderi, beğeni/yorum/repost/mention |
| Profil | `/[username]` | ✅ LinkedIn tarzı: deneyim, eğitim, sertifika, beceri, dil, sosyal bağlantı |
| Makaleler | `/makale`, `/yazar-paneli`, `/editor-paneli` | ✅ TipTap + RibbonToolbar editör, taslak/yayın akışı, editör onayı |
| Forum | `/forum`, `/forum/yeni` | ✅ Başlık + entry, anonim/profilli yazım |
| Projeler | `/projeler` | ✅ CRUD, güncelleme (milestone) akışı, yorum/beğeni |
| Kampüs Spot | Ana feed içinde video kartları | ✅ HLS streaming, R2 presigned upload, NSFW moderasyon |
| Kulüpler | `/kulupler`, `/kulup/[slug]` | ✅ Üyelik, takım, etkinlik, alım ilanı, devir teslim |
| Keşfet / Arama | `/kesfet`, OmniSearch (Cmd+K) | ✅ Kullanıcı + içerik keşfet ve arama route'ları |
| Admin Paneli | `/admin-paneli` | ✅ Server-side rol kontrolü doğrulandı |
| Editör Paneli | `/editor-paneli` | ✅ Makale başvuru onay/red |
| Bildirimler | `/bildirimler` | ✅ Anlık hesaplanıyor (kalıcı tablo yok, bkz. Bölüm 3) |
| Koleksiyonlar | `/koleksiyon/[id]` | ✅ |
| Ayarlar | `/ayarlar`, `/ayarlar/hesaplar` | ✅ Profil, hesap bağlama |
| Onboarding | `/onboarding` | ✅ Yazar rolü için zorunlu kurulum |
| CV | `/cv` | ✅ |
| Auth Akışı | `/(auth)/` | ✅ E-posta doğrulama kodu, şifre sıfırlama, Google bağlama |

---

## 6. Kodlama Kuralları (Mevcut Kod Tabanından Gözlemlenen Standartlar)

1. **TypeScript zorunlu**, `any` kullanımından kaçınılmalı.
2. **Direkt Supabase erişimi client component'lerden yapılmaz** — her işlem API route veya server tarafı üzerinden.
3. **Firebase token doğrulaması zorunlu:** Korumalı API route'larında `Authorization: Bearer <idToken>` header'ı `lib/firebase/admin.ts` ile doğrulanır.
4. **Rol kontrolü** her hassas API route'unda `role` alanı sorgulanarak yapılır.
5. **HTML sanitizasyonu:** Kullanıcıdan gelen zengin metin içerik `lib/sanitize.ts` ile temizlenir.
6. **Rate limiting:** Hassas uçlar (`auth/send-code`, `auth/send-reset-link`, `article/save`, `ai-summary`, `admin/email`, `user/update`) `lib/rate-limit.ts` ile korunuyor.
7. **Çoklu dil:** UI metinleri `lib/i18n/dictionaries.ts` sözlüğünden çekilir (TR/EN).
8. **İçerik moderasyonu:** Video/görsel yüklemelerinde nsfwjs kontrolü var; model tarayıcıda CDN'den yükleniyor.
9. **Video yükleme akışı:** İstemci `/api/video/presign` → R2 presigned URL → direkt R2'ye PUT.
10. **`prefers-reduced-motion`** medya sorgusu animasyon bileşenlerinde dikkate alınır.

---

## 7. Bilinen Teknik Eksikler (Kod Taramasından)

- `database.types.ts` gerçek şemayla tam senkron değil — Supabase CLI ile yeniden üretilmeli (`npx supabase gen types typescript`).
- Otomatik test (unit/integration) yok.
- `editor-demo` route'u yalnızca dev ortamında aktif (production'da `notFound()` döner).
- Bildirimler kalıcı tabloda saklanmıyor — ileride `bildirimler` tablosu eklenmesi ölçeklenebilirlik için önerilir.

---

## 8. Doğrulama Notları

Bu dosya, `src/app/`, `src/app/api/`, `src/components/`, `src/lib/`, `src/types/` ve `package.json` dosyaları gerçek kod taramasıyla kontrol edilerek güncellenmiştir. Gelecekte bu dosyayı güncelleyen kişi/agent, iddiaları yazmadan önce ilgili API route'unu (`grep -rn ".from('tablo_adı')" src/app/api`) kontrol etmeli.
