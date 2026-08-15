# Migration Değişiklik Günlüğü (Migration Changelog)

> **Tarih:** 2026-08-04  
> **Branch:** `feat/english-schema-rewrite`  
> **Açıklama:** Supabase veritabanı şemasının ve tüm kod tabanının Türkçe/karışık yapıdan modern English snake_case standartlarına taşınması.

---

## 📁 1. Migration Dosyaları (`supabase/migrations/`)

1. [`0001_drop_legacy_schema.sql`](file:///c:/Users/ASUS/projeler/siteler/İdeora/supabase/migrations/0001_drop_legacy_schema.sql):
   - Eski Türkçe tablolar (`kullanicilar`, `makaleler`, `projeler`, `gonderiler`, `proje_begeniler` vb.) ve atıl hayalet tablolar (`projeler_likes`, `projeler_comments`, `kaydedilen_projeler`) kaldırıldı.
2. [`0002_create_english_schema.sql`](file:///c:/Users/ASUS/projeler/siteler/İdeora/supabase/migrations/0002_create_english_schema.sql):
   - 28 adet yeni İngilizce snake_case tablo, 5 adet Postgres ENUM tipi (`user_role`, `article_status`, `application_status`, `report_status`, `collection_item_type`), Foreign Key ilişkileri (`ON DELETE CASCADE / SET NULL`) ve B-Tree indeksleri tanımlandı.
3. [`0003_enable_rls_policies.sql`](file:///c:/Users/ASUS/projeler/siteler/İdeora/supabase/migrations/0003_enable_rls_policies.sql):
   - Tüm yeni tablolarda Row Level Security (RLS) aktifleştirildi ve Public Read / Owner Write politikaları uygulandı.

---

## 🔄 2. Tablo ve Kolon Dönüşüm Özet Tablosu

| Eski Tablo (TR) | Yeni Tablo (EN) | Değişen Kolonlar & Tipler |
| :--- | :--- | :--- |
| `kullanicilar` | `users` | `fakulte` → `faculty`<br>`fakulte_gizli` → `is_faculty_hidden`<br>`onboarded` → `is_onboarded`<br>`allow_mentions` → `is_mention_allowed`<br>`deneyimler` → `experiences`<br>`egitimler` → `educations`<br>`sertifikalar` → `certifications`<br>`diller` → `languages`<br>`beceriler` → `skills`<br>`sosyal_baglantilar` → `social_links` |
| `yazar_basvurulari` | `author_applications` | `user_id`, `status` (`application_status`), `reviewer_id`, `review_notes` |
| `sikayetler` | `reports` | `reporter_id`, `content_type`, `content_id`, `description`, `status` |
| `makaleler` | `articles` | `author_id`, `title`, `slug`, `content`, `summary`, `status` (`article_status`) |
| `projeler` | `projects` | `author_id`, `title`, `description`, `faculty`, `tech_stack`, `contributors` |
| `gonderiler` | `posts` | `author_id`, `content`, `media_urls` |
| `proje_yorumlar` | `project_comments` | `project_id`, `author_id`, `content` |
| `gonderi_yorumlar` | `post_comments` | `post_id`, `author_id`, `content` |
| `proje_guncellemeler` | `project_updates` | `project_id`, `author_id`, `title`, `content`, `is_featured` |
| `proje_guncelleme_yorumlar` | `project_update_comments` | `update_id`, `author_id`, `content` |
| `proje_begeniler` | `project_likes` | `user_id`, `project_id` |
| `gonderi_begeniler` | `post_likes` | `user_id`, `post_id` |
| `proje_guncelleme_begeniler` | `project_update_likes` | `user_id`, `update_id` |
| `kaydedilen_makaleler` | `saved_articles` | `user_id`, `article_id` |
| `kaydedilen_forumlar` | `saved_forum_threads` | `user_id`, `topic_id` |
| `kaydedilen_gonderiler` | `saved_posts` | `user_id`, `post_id` |
| `yazar_takip` | `user_follows` | `follower_id`, `author_id` |
| `yazar_begeni` | `user_likes` | `user_id`, `author_id` |
| `yazar_konulari` | `author_topics` | `author_id`, `topic_id` |
| `makale_konulari` | `article_topics` | `article_id`, `topic_id` |
| `konular` / `etiketler` | `topics` / `tags` | `name`, `slug` |
| `makale_begeni` | `article_likes` | `user_id`, `article_id` |
| `koleksiyonlar` | `collections` | `user_id`, `title`, `is_public` |
| `koleksiyon_ogeleri` | `collection_items` | `collection_id`, `item_id`, `item_type` (`collection_item_type`) |
| `forum_basliklari` | `forum_threads` | `author_id`, `title`, `slug` |
| `forum_entryleri` | `forum_entries` | `topic_id`, `author_id`, `content` |
| `proje_ekip_ilanlari` | `project_recruitment_listings` | `project_id`, `author_id`, `is_active` |
| `proje_ekip_basvurulari` | `project_recruitment_applications` | `listing_id`, `user_id`, `status` |
| `proje_devir_talepleri` | `project_handovers` | `project_id`, `owner_id`, `candidate_id` |
| `bildirim_okuma_durumu` | `notification_read_statuses` | `user_id`, `last_read_at` |

---

## 🛠️ 3. Kod Tabanında Güncellenen Dosyalar (76+ Dosya)

- **Veritabanı Tipleri:**
  - [`src/types/database.types.ts`](file:///c:/Users/ASUS/projeler/siteler/İdeora/src/types/database.types.ts)
  - [`src/types/index.ts`](file:///c:/Users/ASUS/projeler/siteler/İdeora/src/types/index.ts)
- **API Rotaları (Bütün `src/app/api/**/route.ts` dosyaları):**
  - Tüm `.from('...')` sorguları yeni İngilizce tablo adlarına dönüştürüldü.
  - Foreign key join etiketleri (`!projects_author_id_fkey`, `!user_follows_follower_id_fkey` vb.) güncellendi.
  - Hayalet tablolar (`projeler_likes`, `projeler_comments`, `kaydedilen_projeler`) kaldırıldı.
- **Bileşenler ve Sayfalar (`src/app/` ve `src/components/`):**
  - Profil, forum, makale, proje detay, arama ve yönetim paneli bileşenlerindeki alan adları (`faculty`, `is_faculty_hidden`, `is_onboarded`, `experiences`, `educations`, `certifications`, `languages`, `skills`, `social_links`) güncellendi.
  - Rol kontrolleri (`role === 'author'`, `role === 'user'`) ENUM değerleriyle eşlendi.

---

## ✅ 4. Doğrulama
- `npm run type-check`: **0 hata (PASSED)**
- `npm run build`: **0 hata (PASSED)**
