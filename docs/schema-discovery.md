# Faz 1: Şema Keşif Envanteri (Schema Discovery)

> **Oluşturulma Tarihi:** 2026-08-04  
> **Kaynak:** `src` dizini altındaki tüm TypeScript/JavaScript dosyalarının durağan kod analizi.  
> **Amaç:** `src/types/database.types.ts` dosyasına bağımlı kalmadan, kodda aktif olarak kullanılan tüm Supabase tablolarını, kolonlarını ve ilişkili dosyaları listelemek.

---

## 🔍 Özel İnceleme ve Çözülen Tutarsızlıklar (Bug Fixes)

### 1. `proje_begeniler` vs `projeler_likes`
- **Bulgu:** Beğeni ekleme, çıkarma, sayma ve liste API'lerinin tamamında (`src/app/api/projects/[id]/like/route.ts`, `src/app/api/projects/route.ts`, `src/app/api/init-home/route.ts`, `src/app/api/user/saved/route.ts`) **`proje_begeniler`** kullanılmaktadır.
- **Hata (Bug):** Sadece `src/app/api/projects/[id]/route.ts` dosyasındaki DELETE temizlik adımında yanlışlıkla **`projeler_likes`** ifadesi kalmıştır.
- **Kanonik Karar:** **`proje_begeniler`** kanonik tablodur. `projeler_likes` referansı temizlenecektir.

### 2. `proje_guncelleme_yorumlar` vs `projeler_comments` (ve `proje_yorumlar`)
- **Bulgu:**
  - Projelere yapılan ana yorumlar için **`proje_yorumlar`** kullanılmaktadır (`project_id` kolonu ile).
  - Proje güncellemelerine (güncelleme kartlarına) yapılan yorumlar için **`proje_guncelleme_yorumlar`** kullanılmaktadır (`update_id` kolonu ile).
- **Hata (Bug):** `src/app/api/projects/[id]/route.ts` DELETE adımında **`projeler_comments`** tablosu temizlenmeye çalışılmaktadır; bu tablo kodun hiçbir yerinde var değildir.
- **Kanonik Karar:** Proje yorumları için **`proje_yorumlar`**, proje güncelleme yorumları için **`proje_guncelleme_yorumlar`** kanoniktir. Hayalet `projeler_comments` kaldırılacaktır.

### 3. `kaydedilen_projeler` vs `koleksiyon_ogeleri`
- **Bulgu:** Projeler, makaleler ve forumlar varsayılan/özel koleksiyon mekanizması üzerinden **`koleksiyonlar`** ve **`koleksiyon_ogeleri`** (`oge_tipi = 'project'`) tablolarıyla kaydedilmektedir.
- **Hata (Bug):** `kaydedilen_projeler` sadece `src/app/api/projects/[id]/route.ts` DELETE adımında bir temizlik satırı olarak görünmektedir, uygulama mantığında bağımsız bir tablo olarak kullanılmamaktadır.
- **Kanonik Karar:** Proje kaydetme işlemleri **`koleksiyon_ogeleri`** üzerinden yönetilir. `kaydedilen_projeler` atıl/hayalet bir referanstır.

### 4. `bildirim_okuma_durumu` vs `bildirimler`
- **Bulgu:** Uygulamada satır bazlı statik bildirim tutan bir `bildirimler` ana tablosu **yoktur**. Bildirimler `yazar_takip`, `proje_begeniler`, `proje_yorumlar`, `gonderi_begeniler` vb. sosyal etkileşim tablolarından dinamik olarak türetilmektedir.
- **Yardımcı Tablo:** **`bildirim_okuma_durumu`** tablosu, kullanıcının bildirimler sayfasını en son ne zaman açtığını (`user_id`, `last_read_at`) tutan hafif bir yardımcı tablodur.
- **Kanonik Karar:** `bildirim_okuma_durumu` doğrulanmıştır ve kullanımı uygundur.

---

## 📊 Tablo ve Kolon Envanteri

### 📁 Tablo: `bildirim_okuma_durumu`

> ℹ️ **Not:** Kullanıcının en son bildirim okuma zamanını (`user_id`, `last_read_at`) tutan yardımcı tablodur.

#### Kullanıldığı Dosyalar (2):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/notifications/mark-read/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/notifications/route.ts)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`last_read_at`, `user_id`

---

### 📁 Tablo: `club_event_rsvps`

#### Kullanıldığı Dosyalar (1):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/clubs/[slug]/events/route.ts)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`event_id`, `status`, `user_id`

---

### 📁 Tablo: `club_events`

#### Kullanıldığı Dosyalar (2):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/clubs/[slug]/events/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/notifications/route.ts)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`author_id`, `club`, `club_id`, `created_at`, `description`, `event_date`, `fakulte`, `id`, `location`, `name`, `slug`, `title`

---

### 📁 Tablo: `club_handover_approvals`

#### Kullanıldığı Dosyalar (1):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/clubs/[slug]/handover/route.ts)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`handover_id`, `id`, `status`, `user_id`

---

### 📁 Tablo: `club_handovers`

#### Kullanıldığı Dosyalar (1):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/clubs/[slug]/handover/route.ts)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`candidate`, `candidate_id`, `club_id`, `display_name`, `expires_at`, `handover_id`, `id`, `role`, `status`, `user_id`

---

### 📁 Tablo: `club_members`

#### Kullanıldığı Dosyalar (11):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/clubs/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/clubs/[slug]/handover/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/clubs/[slug]/members/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/clubs/[slug]/projects/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/clubs/[slug]/recruitments/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/clubs/[slug]/reports/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/clubs/[slug]/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/clubs/[slug]/teams/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/init-home/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/clubs/route.ts)
- [`page.tsx`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/kesfet/page.tsx)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`"approved`, `avatar_url`, `club`, `club_id`, `created_at`, `description`, `display_name`, `head`, `id`, `leader_id`, `logo_url`, `name`, `president_appointed_at`, `president_id`, `role`, `slug`, `status`, `team_id`, `team_name`, `updated_at`, `user`, `user_id`

---

### 📁 Tablo: `club_projects`

#### Kullanıldığı Dosyalar (1):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/clubs/[slug]/projects/route.ts)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`club_id`, `created_at`, `description`, `display_name`, `id`, `image_urls`, `leader`, `leader_id`, `title`

---

### 📁 Tablo: `club_recruitment_applications`

#### Kullanıldığı Dosyalar (1):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/clubs/[slug]/recruitments/route.ts)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`avatar_url`, `cover_letter`, `created_at`, `display_name`, `email`, `id`, `phone_number`, `recruitment`, `recruitment_id`, `school_email`, `status`, `updated_at`, `user`, `user_id`

---

### 📁 Tablo: `club_recruitments`

#### Kullanıldığı Dosyalar (2):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/clubs/[slug]/recruitments/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/notifications/route.ts)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`author_id`, `club`, `club_id`, `created_at`, `description`, `fakulte`, `id`, `is_active`, `name`, `requirements`, `slug`, `title`

---

### 📁 Tablo: `club_teams`

#### Kullanıldığı Dosyalar (2):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/clubs/[slug]/members/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/clubs/[slug]/teams/route.ts)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`"approved`, `club_id`, `created_at`, `description`, `display_name`, `head`, `id`, `leader`, `leader_id`, `logo_url`, `name`, `status`, `team_id`, `username`

---

### 📁 Tablo: `club_violations`

#### Kullanıldığı Dosyalar (1):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/clubs/[slug]/reports/route.ts)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`club_id`, `description`, `reporter_id`

---

### 📁 Tablo: `clubs`

#### Kullanıldığı Dosyalar (12):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/clubs/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/clubs/[slug]/events/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/clubs/[slug]/handover/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/clubs/[slug]/members/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/clubs/[slug]/projects/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/clubs/[slug]/recruitments/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/clubs/[slug]/reports/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/clubs/[slug]/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/clubs/[slug]/teams/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/init-home/route.ts)
- [`page.tsx`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/kesfet/page.tsx)
- [`sitemap.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/sitemap.ts)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`club_id`, `created_at`, `description`, `display_name`, `event_date`, `founder`, `founder_id`, `head`, `id`, `leader`, `logo_url`, `name`, `president`, `president_appointed_at`, `president_id`, `role`, `slug`, `status`, `updated_at`, `user_id`, `username`, `vision`

---

### 📁 Tablo: `dogrulama_kodlari`

#### Kullanıldığı Dosyalar (5):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/auth/register/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/auth/reset-password-token/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/auth/send-code/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/auth/send-reset-link/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/auth/verify-code/route.ts)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`code`, `created_at`, `email`, `expires_at`, `id`, `is_verified`, `type`

---

### 📁 Tablo: `etiketler`

#### Kullanıldığı Dosyalar (6):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/article/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/search/tags/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/topics/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/posts/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/topics/route.ts)
- [`page.tsx`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/makale/page.tsx)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`id`, `name`, `slug`, `tags`

---

### 📁 Tablo: `forum_basliklari`

#### Kullanıldığı Dosyalar (9):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/collection/detail/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/forum/create/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/init-home/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/saved/route.ts)
- [`page.tsx`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/forum/page.tsx)
- [`page.tsx`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/forum/[topic-slug]/page.tsx)
- [`page.tsx`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/koleksiyon/[id]/page.tsx)
- [`sitemap.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/sitemap.ts)
- [`page.tsx`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/[username]/page.tsx)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`author`, `avatar_url`, `created_at`, `created_by`, `creator`, `display_name`, `entry_count`, `founder`, `id`, `logo_url`, `name`, `president`, `slug`, `title`, `topic_id`, `username`

---

### 📁 Tablo: `forum_entryleri`

#### Kullanıldığı Dosyalar (7):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/admin/reports/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/forum/create/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/forum/entry/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/notifications/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/saved/route.ts)
- [`page.tsx`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/forum/[topic-slug]/page.tsx)
- [`page.tsx`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/yazarlar/page.tsx)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`author`, `author_id`, `avatar_url`, `content`, `created_at`, `display_name`, `id`, `is_anonymous`, `supabaseAdmin`, `topic`, `topic_id`, `updated_at`, `user_id`, `username`, `yazar_id`

---

### 📁 Tablo: `gonderi_begeniler`

#### Kullanıldığı Dosyalar (5):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/init-home/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/[id]/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/notifications/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/saved/route.ts)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`author`, `created_at`, `display_name`, `gonderi_id`, `head`, `kullanici_id`, `let likedByMe = false;`, `liker`, `makale_id`, `post`, `post_id`, `proje_id`, `user_id`, `video_id`

---

### 📁 Tablo: `gonderi_yorumlar`

#### Kullanıldığı Dosyalar (6):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/admin/reports/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/[id]/comment/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/[id]/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/notifications/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/saved/route.ts)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`author_id`, `commenter`, `content`, `created_at`, `display_name`, `gonderi_id`, `head`, `id`, `kullanicilar`, `let likedByMe = false;`, `post_id`, `proje_id`, `status`, `updated_at`

---

### 📁 Tablo: `gonderiler`

#### Kullanıldığı Dosyalar (18):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/admin/reports/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/admin/stats/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/clubs/[slug]/events/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/clubs/[slug]/recruitments/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/init-home/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/like/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/[id]/comment/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/[id]/like/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/[id]/recruitment/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/[id]/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/notifications/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/posts/route.ts)
- [`page.tsx`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/gonderi/[id]/page.tsx)
- [`page.tsx`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/kesfet/page.tsx)
- [`sitemap.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/sitemap.ts)
- [`page.tsx`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/yazarlar/page.tsx)
- [`page.tsx`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/[username]/page.tsx)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`aspect_ratio`, `author`, `author_id`, `avatar_url`, `comment_count`, `contributors`, `created_at`, `description`, `display_name`, `fakulte`, `head`, `id`, `image_urls`, `kullanici_id`, `liker`, `likes_count`, `makale_konulari`, `mentions`, `name`, `post_id`, `status`, `supabaseAdmin`, `tags`, `updated_at`, `user_id`, `username`, `yazar_id`

---

### 📁 Tablo: `hesap_baglantilari`

#### Kullanıldığı Dosyalar (2):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/auth/link/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/auth/switch/route.ts)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`ana_user_id`, `bagli_user_id`, `id`

---

### 📁 Tablo: `kaydedilen_forumlar`

#### Kullanıldığı Dosyalar (3):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/forum/save/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/saved/route.ts)
- [`page.tsx`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/[username]/page.tsx)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`created_at`, `creator`, `forum`, `forum_id`, `kullanici_id`, `slug`, `title`

---

### 📁 Tablo: `kaydedilen_gonderiler`

#### Kullanıldığı Dosyalar (3):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/post/save/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/[id]/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/saved/route.ts)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`author`, `created_at`, `description`, `display_name`, `gonderi`, `gonderi_id`, `id`, `image_urls`, `kullanici_id`, `likes_count`, `post_id`, `proje_id`, `views_count`

---

### 📁 Tablo: `kaydedilen_makaleler`

#### Kullanıldığı Dosyalar (4):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/article/save/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/notifications/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/saved/route.ts)
- [`page.tsx`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/[username]/page.tsx)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`author`, `cover_image`, `created_at`, `creator`, `display_name`, `excerpt`, `forum_id`, `kullanici_id`, `makale`, `makale_id`, `saver`, `slug`, `title`, `views_count`

---

### 📁 Tablo: `kaydedilen_projeler`

> ⚠️ **Şüpheli / Hata Notu:** Kodda kaydedilen projeler **`koleksiyon_ogeleri`** tablosu üzerinden tutulmaktadır. Bu tablo referansı atıldır.

#### Kullanıldığı Dosyalar (1):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/[id]/route.ts)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`id`, `post_id`, `proje_id`

---

### 📁 Tablo: `koleksiyon_ogeleri`

#### Kullanıldığı Dosyalar (6):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/collection/detail/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/collection/item/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/repost/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/saved/route.ts)
- [`page.tsx`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/koleksiyon/[id]/page.tsx)
- [`page.tsx`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/[username]/page.tsx)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`author`, `cover_image`, `created_at`, `excerpt`, `id`, `koleksiyon_id`, `oge_id`, `oge_tipi`, `quote_text`, `slug`, `title`, `views_count`

---

### 📁 Tablo: `koleksiyonlar`

#### Kullanıldığı Dosyalar (8):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/collection/create/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/collection/detail/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/collection/item/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/repost/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/saved/route.ts)
- [`page.tsx`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/koleksiyon/[id]/page.tsx)
- [`sitemap.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/sitemap.ts)
- [`page.tsx`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/[username]/page.tsx)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`created_at`, `creator`, `description`, `display_name`, `id`, `is_public`, `koleksiyon_id`, `name`, `oge_id`, `oge_tipi`, `user_id`

---

### 📁 Tablo: `kullanicilar`

#### Kullanıldığı Dosyalar (36):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/admin/applications/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/admin/email/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/admin/reports/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/admin/stats/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/admin/users/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/article/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/auth/link/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/auth/me/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/auth/register/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/auth/register-check/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/auth/resolve/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/auth/send-code/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/auth/send-reset-link/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/auth/switch/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/forum/entry/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/[id]/comment/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/[id]/handover/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/[id]/recruitment/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/[id]/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/[id]/updates/[updateId]/comment/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/[id]/updates/[updateId]/feature/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/search/users/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/connections/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/notifications/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/onboarding/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/saved/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/suggestions/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/update/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/users/kesfet/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/users/search/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/video/presign/route.ts)
- [`page.tsx`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/cv/[username]/page.tsx)
- [`page.tsx`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/kesfet/page.tsx)
- [`sitemap.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/sitemap.ts)
- [`page.tsx`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/yazarlar/page.tsx)
- [`page.tsx`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/[username]/page.tsx)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`allow_mentions`, `ana_user_id`, `author_id`, `avatar_url`, `bagli_user_id`, `base_email`, `bio`, `commenter`, `content`, `contributors`, `created_at`, `display_name`, `email`, `expires_at`, `fakulte`, `head`, `id`, `onboarded`, `project_id`, `role`, `school_email`, `status`, `takipci_id`, `updated_at`, `username`, `yazar_id`

---

### 📁 Tablo: `makale_begenileri`

#### Kullanıldığı Dosyalar (2):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/articles/[id]/like/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/init-home/route.ts)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`await supabaseAdmin`, `head`, `id`, `kullanici_id`, `likes_count`, `makale_id`

---

### 📁 Tablo: `makale_konulari`

#### Kullanıldığı Dosyalar (2):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/search/tags/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/onboarding/route.ts)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`id`, `konu_id`, `makale_id`, `onboarded`

---

### 📁 Tablo: `makaleler`

#### Kullanıldığı Dosyalar (19):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/admin/reports/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/admin/stats/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/ai-summary/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/article/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/articles/[id]/like/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/collection/detail/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/init-home/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/notifications/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/onboarding/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/saved/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/suggestions/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/users/kesfet/route.ts)
- [`page.tsx`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/kesfet/page.tsx)
- [`page.tsx`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/koleksiyon/[id]/page.tsx)
- [`page.tsx`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/makale/page.tsx)
- [`page.tsx`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/makale/[slug]/page.tsx)
- [`sitemap.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/sitemap.ts)
- [`page.tsx`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/yazarlar/page.tsx)
- [`page.tsx`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/[username]/page.tsx)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`author`, `author_id`, `avatar_url`, `content`, `cover_image`, `created_at`, `creator`, `display_name`, `entry_count`, `excerpt`, `fakulte`, `head`, `id`, `konular`, `kullanici_id`, `likes_count`, `makale_id`, `makale_konulari`, `name`, `saver`, `slug`, `status`, `supabaseAdmin`, `title`, `updated_at`, `username`, `views_count`, `yazar_id`

---

### 📁 Tablo: `media`

#### Kullanıldığı Dosyalar (1):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/upload/route.ts)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
*Dinamik veya `*` ile çağrılmış.*

---

### 📁 Tablo: `proje_begeniler`

#### Kullanıldığı Dosyalar (5):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/init-home/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/[id]/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/notifications/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/saved/route.ts)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`author`, `created_at`, `display_name`, `head`, `kullanici_id`, `let projectLikedByMe = false;`, `liker`, `post_id`, `project`, `project_id`, `user_id`, `video_id`

---

### 📁 Tablo: `proje_guncelleme_begeniler`

#### Kullanıldığı Dosyalar (2):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/[id]/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/[id]/updates/[updateId]/like/route.ts)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`// Kullanıcı beğendi mi?`, `head`, `kullanici_id`, `let likedByMe = false;`, `update_id`

---

### 📁 Tablo: `proje_guncelleme_yorumlar`

#### Kullanıldığı Dosyalar (4):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/admin/reports/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/[id]/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/[id]/updates/[updateId]/comment/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/saved/route.ts)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`author`, `author_id`, `content`, `content_id`, `created_at`, `display_name`, `id`, `kullanicilar`, `project_id`, `status`, `update_id`, `updated_at`

---

### 📁 Tablo: `proje_guncellemeler`

#### Kullanıldığı Dosyalar (4):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/[id]/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/[id]/updates/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/[id]/updates/[updateId]/feature/route.ts)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`author`, `author_id`, `content`, `created_at`, `display_name`, `id`, `image_urls`, `is_featured`, `project_id`, `title`

---

### 📁 Tablo: `proje_yorumlar`

#### Kullanıldığı Dosyalar (4):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/admin/reports/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/[id]/comment/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/notifications/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/saved/route.ts)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`author_id`, `commenter`, `content`, `created_at`, `display_name`, `id`, `kullanicilar`, `project_id`, `status`, `updated_at`

---

### 📁 Tablo: `project_handover_requests`

#### Kullanıldığı Dosyalar (2):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/[id]/handover/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/notifications/route.ts)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`created_at`, `display_name`, `expires_at`, `from_user`, `from_user_id`, `id`, `project`, `project_id`, `responded_at`, `status`, `to_user`, `to_user_id`, `username`

---

### 📁 Tablo: `projeler`

#### Kullanıldığı Dosyalar (15):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/admin/reports/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/admin/stats/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/init-home/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/[id]/handover/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/[id]/recruitment/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/[id]/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/[id]/updates/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/[id]/updates/[updateId]/feature/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/search/tags/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/notifications/route.ts)
- [`page.tsx`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/kesfet/page.tsx)
- [`page.tsx`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/projeler/[id]/page.tsx)
- [`sitemap.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/sitemap.ts)
- [`page.tsx`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/[username]/page.tsx)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`author`, `author_id`, `avatar_url`, `comment_count`, `contributors`, `created_at`, `description`, `display_name`, `fakulte`, `head`, `id`, `image_urls`, `konu_id`, `kullanici_id`, `liker`, `likes_count`, `project_id`, `responded_at`, `role`, `status`, `tags`, `title`, `updated_at`, `username`, `views_count`

---

### 📁 Tablo: `projeler_comments`

> ⚠️ **Şüpheli / Hata Notu:** Bu tablo kodda sadece `src/app/api/projects/[id]/route.ts` DELETE adımında geçiyor. Kanonik tablo **`proje_yorumlar`** olmalıdır.

#### Kullanıldığı Dosyalar (1):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/[id]/route.ts)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`gonderi_id`, `id`, `post_id`, `proje_id`

---

### 📁 Tablo: `projeler_likes`

> ⚠️ **Şüpheli / Hata Notu:** Bu tablo kodda sadece `src/app/api/projects/[id]/route.ts` DELETE adımında geçiyor. Kanonik tablo **`proje_begeniler`** olmalıdır.

#### Kullanıldığı Dosyalar (1):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/[id]/route.ts)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`gonderi_id`, `post_id`, `proje_id`

---

### 📁 Tablo: `rate_limits`

#### Kullanıldığı Dosyalar (1):
- [`rate-limit.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/lib/rate-limit.ts)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`created_at`, `identifier`

---

### 📁 Tablo: `reposts`

#### Kullanıldığı Dosyalar (1):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/[id]/route.ts)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`id`, `post_id`

---

### 📁 Tablo: `sikayetler`

#### Kullanıldığı Dosyalar (3):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/admin/reports/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/admin/stats/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/report/route.ts)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`content_id`, `content_type`, `created_at`, `description`, `display_name`, `head`, `id`, `reporter`, `reporter_id`, `status`, `updated_at`

---

### 📁 Tablo: `video_comments`

#### Kullanıldığı Dosyalar (1):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/video/[id]/comment/route.ts)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`author`, `avatar_url`, `content`, `created_at`, `display_name`, `id`, `user_id`, `username`, `video_id`

---

### 📁 Tablo: `video_likes`

#### Kullanıldığı Dosyalar (1):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/init-home/route.ts)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`kullanici_id`, `makale_id`, `user_id`, `video_id`

---

### 📁 Tablo: `videos`

#### Kullanıldığı Dosyalar (3):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/init-home/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/projects/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/video/route.ts)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`author`, `avatar_url`, `category`, `created_at`, `description`, `display_name`, `duration_seconds`, `fakulte`, `project_id`, `related_project`, `title`, `user_id`, `username`, `video_type`, `video_url`

---

### 📁 Tablo: `yazar_basvurulari`

#### Kullanıldığı Dosyalar (4):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/admin/applications/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/admin/stats/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/author/apply/reset/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/author/apply/route.ts)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`created_at`, `head`, `id`, `review_notes`, `reviewer_id`, `status`, `updated_at`, `user_id`

---

### 📁 Tablo: `yazar_begeni`

#### Kullanıldığı Dosyalar (6):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/author/like/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/notifications/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/users/kesfet/route.ts)
- [`page.tsx`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/kesfet/page.tsx)
- [`page.tsx`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/yazarlar/page.tsx)
- [`page.tsx`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/[username]/page.tsx)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`created_at`, `display_name`, `kullanici_id`, `liker`, `yazar_id`

---

### 📁 Tablo: `yazar_konulari`

#### Kullanıldığı Dosyalar (5):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/auth/me/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/onboarding/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/topics/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/update/route.ts)
- [`page.tsx`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/[username]/page.tsx)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`konu_id`, `name`, `yazar_id`

---

### 📁 Tablo: `yazar_takip`

#### Kullanıldığı Dosyalar (8):
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/author/follow/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/connections/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/notifications/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/user/suggestions/route.ts)
- [`route.ts`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/api/users/kesfet/route.ts)
- [`page.tsx`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/kesfet/page.tsx)
- [`page.tsx`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/yazarlar/page.tsx)
- [`page.tsx`](file:///C:/Users/ASUS/projeler/siteler/İdeora/src/app/[username]/page.tsx)

#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:
`author_id`, `avatar_url`, `bio`, `created_at`, `display_name`, `follower`, `head`, `kullanicilar`, `status`, `supabaseAdmin`, `takipci_id`, `username`, `yazar_id`

---

