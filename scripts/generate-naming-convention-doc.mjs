import fs from 'fs';
import path from 'path';

let doc = `# Faz 2: İsimlendirme Kuralları ve Şema Haritası (Naming Convention & Schema Mapping)

> **Oluşturulma Tarihi:** ${new Date().toISOString().split('T')[0]}  
> **Amaç:** Supabase veritabanı üzerindeki tüm Türkçe/karışık tablo ve kolon isimlerinin tutarlı, İngilizce, snake_case Standart Naming Convention kurallarına göre eşlenmesi.

---

## 📜 Genel İsimlendirme Kuralları (Standard Rules)

1. **Dil & Yazım Biçimi:** Bütün tablo ve kolon isimleri **İngilizce** ve **snake_case** formatında olacaktır.
2. **Tablo İsimleri:** Çoğul (\`plural\`) formatta olacaktır (örn. \`users\`, \`projects\`, \`posts\`, \`articles\`).
3. **Standart Tablo Kolonları:**
   - \`id\`: \`uuid PRIMARY KEY DEFAULT gen_random_uuid()\` (Veya Firebase Auth entegrasyonlu metin/UUID).
   - \`created_at\`: \`timestamptz DEFAULT now() NOT NULL\`
   - \`updated_at\`: \`timestamptz DEFAULT now() NOT NULL\` (Değişebilen kayıtlar için)
4. **Foreign Key Kolonları:** \`<tekil_varlık>_id\` deseni uygulanacaktır (örn. \`user_id\`, \`project_id\`, \`author_id\`, \`post_id\`).
5. **Boolean Kolonlar:** Mantıksal alanlar \`is_\` veya \`has_\` öneki alacaktır:
   - \`fakulte_gizli\` → \`is_faculty_hidden\`
   - \`onboarded\` → \`is_onboarded\`
   - \`allow_mentions\` → \`is_mention_allowed\`
   - \`is_public\` → \`is_public\`
   - \`is_active\` → \`is_active\`
   - \`is_featured\` → \`is_featured\`
6. **Enum / Durum Tipleri:** Serbest metin (\`TEXT\`) yerine Postgres ENUM tipleri tanımlanacaktır:
   - \`user_role\` (\`'anonymous'\`, \`'user'\`, \`'author'\`, \`'editor'\`, \`'admin'\`)
   - \`article_status\` (\`'draft'\`, \`'published'\`, \`'archived'\`)
   - \`application_status\` (\`'pending'\`, \`'approved'\`, \`'rejected'\`)
   - \`report_status\` (\`'pending'\`, \`'resolved'\`, \`'dismissed'\`)
   - \`report_content_type\` (\`'article'\`, \`'project'\`, \`'post'\`, \`'forum_entry'\`, \`'comment'\`)
   - \`club_member_role\` (\`'president'\`, \`'board_member'\`, \`'team_leader'\`, \`'member'\`)
   - \`collection_item_type\` (\`'article'\`, \`'project'\`, \`'post'\`, \`'forum_topic'\`)
7. **Sosyal Etkileşim ve İlişki Tabloları:**
   - Beğeniler: \`<varlık>_likes\` (örn. \`project_likes\`, \`post_likes\`, \`article_likes\`, \`project_update_likes\`, \`video_likes\`, \`user_likes\`)
   - Yorumlar: \`<varlık>_comments\` (örn. \`project_comments\`, \`post_comments\`, \`project_update_comments\`, \`video_comments\`)
   - Kaydedilenler: \`saved_<varlık>s\` (örn. \`saved_articles\`, \`saved_forum_topics\`, \`saved_posts\`)
   - Takip: \`user_follows\` (\`follower_id\`, \`author_id\`)
8. **JSONB Alan Yapıları (Veri Dönüşümü Kuralları):**
   - \`experiences\` (\`deneyimler\`): \`[{ id, company, position, employment_type, start_date, end_date, description, location }]\`
   - \`educations\` (\`egitimler\`): \`[{ id, school, department, degree, start_year, end_year, grade, description }]\`
   - \`certificates\` (\`sertifikalar\`): \`[{ id, issuer, name, issue_date, expiry_date, credential_url, credential_id }]\`
   - \`languages\` (\`diller\`): \`[{ id, name, proficiency }]\`
   - \`social_links\` (\`sosyal_baglantilar\`): \`{ linkedin, github, twitter, website, instagram, youtube }\`

---

## 🔄 Tablo ve Kolon Dönüşüm Haritası (Migration Map)

| Eski Tablo Adı (TR / Karışık) | Yeni Tablo Adı (EN / Snake_case) | Eski Kolon -> Yeni Kolon Eşleşmeleri |
| :--- | :--- | :--- |
| **kullanicilar** | **users** | \`fakulte\` → \`faculty\`<br>\`fakulte_gizli\` → \`is_faculty_hidden\`<br>\`onboarded\` → \`is_onboarded\`<br>\`deneyimler\` → \`experiences\`<br>\`egitimler\` → \`educations\`<br>\`sertifikalar\` → \`certificates\`<br>\`diller\` → \`languages\`<br>\`beceriler\` → \`skills\`<br>\`sosyal_baglantilar\` → \`social_links\` |
| **yazar_basvurulari** | **author_applications** | \`user_id\` → \`user_id\`<br>\`status\` → \`status\` (\`application_status\` enum)<br>\`reviewer_id\` → \`reviewer_id\`<br>\`review_notes\` → \`review_notes\` |
| **sikayetler** | **reports** | \`reporter_id\` → \`reporter_id\`<br>\`content_type\` → \`content_type\` (\`report_content_type\` enum)<br>\`content_id\` → \`content_id\`<br>\`description\` → \`description\`<br>\`status\` → \`status\` (\`report_status\` enum) |
| **makaleler** | **articles** | \`author_id\` → \`author_id\`<br>\`title\` → \`title\`<br>\`slug\` → \`slug\`<br>\`content\` → \`content\`<br>\`status\` → \`status\` (\`article_status\` enum) |
| **projeler** | **projects** | \`author_id\` → \`author_id\`<br>\`title\` → \`title\`<br>\`description\` → \`description\`<br>\`fakulte\` → \`faculty\`<br>\`github_url\` → \`github_url\`<br>\`figma_url\` → \`figma_url\`<br>\`demo_url\` → \`demo_url\`<br>\`tech_stack\` → \`tech_stack\`<br>\`contributors\` → \`contributors\`<br>\`cover_image_url\` → \`cover_image_url\`<br>\`banner_image_url\` → \`banner_image_url\` |
| **gonderiler** | **posts** | \`author_id\` → \`author_id\`<br>\`description\` → \`content\`<br>\`media_urls\` → \`media_urls\` |
| **proje_yorumlar** | **project_comments** | \`project_id\` → \`project_id\`<br>\`author_id\` → \`author_id\`<br>\`content\` → \`content\` |
| **gonderi_yorumlar** | **post_comments** | \`post_id\` → \`post_id\`<br>\`author_id\` → \`author_id\`<br>\`content\` → \`content\` |
| **proje_guncelleme_yorumlar** | **project_update_comments** | \`update_id\` → \`project_update_id\`<br>\`author_id\` → \`author_id\`<br>\`content\` → \`content\` |
| **proje_begeniler** | **project_likes** | \`kullanici_id\` → \`user_id\`<br>\`project_id\` → \`project_id\` |
| **gonderi_begeniler** | **post_likes** | \`kullanici_id\` → \`user_id\`<br>\`post_id\` → \`post_id\` |
| **proje_guncelleme_begeniler** | **project_update_likes** | \`kullanici_id\` → \`user_id\`<br>\`update_id\` → \`project_update_id\` |
| **proje_guncellemeler** | **project_updates** | \`project_id\` → \`project_id\`<br>\`author_id\` → \`author_id\`<br>\`is_featured\` → \`is_featured\` |
| **kaydedilen_makaleler** | **saved_articles** | \`kullanici_id\` → \`user_id\`<br>\`makale_id\` → \`article_id\` |
| **kaydedilen_forumlar** | **saved_forum_topics** | \`kullanici_id\` → \`user_id\`<br>\`forum_id\` → \`topic_id\` |
| **kaydedilen_gonderiler** | **saved_posts** | \`kullanici_id\` → \`user_id\`<br>\`gonderi_id\` → \`post_id\` |
| **yazar_takip** | **user_follows** | \`takipci_id\` → \`follower_id\`<br>\`yazar_id\` → \`author_id\` |
| **yazar_begeni** | **user_likes** | \`kullanici_id\` → \`user_id\`<br>\`yazar_id\` → \`author_id\` |
| **yazar_konulari** | **author_topics** | \`yazar_id\` → \`author_id\`<br>\`konu_id\` → \`topic_id\` |
| **makale_konulari** | **article_topics** | \`makale_id\` → \`article_id\`<br>\`konu_id\` → \`topic_id\` |
| **konular** | **topics** | \`ad\` → \`name\`<br>\`slug\` → \`slug\` |
| **makale_begeni** | **article_likes** | \`kullanici_id\` → \`user_id\`<br>\`makale_id\` → \`article_id\` |
| **koleksiyonlar** | **collections** | \`user_id\` → \`user_id\`<br>\`is_public\` → \`is_public\` |
| **koleksiyon_ogeleri** | **collection_items** | \`koleksiyon_id\` → \`collection_id\`<br>\`oge_id\` → \`item_id\`<br>\`oge_tipi\` → \`item_type\` (\`collection_item_type\` enum) |
| **forum_basliklari** | **forum_topics** | \`author_id\` → \`author_id\`<br>\`title\` → \`title\`<br>\`slug\` → \`slug\` |
| **forum_entryleri** | **forum_entries** | \`topic_id\` → \`topic_id\`<br>\`author_id\` → \`author_id\`<br>\`content\` → \`content\` |
| **proje_ekip_ilanlari** | **project_recruitment_listings** | \`project_id\` → \`project_id\`<br>\`author_id\` → \`author_id\`<br>\`is_active\` → \`is_active\` |
| **proje_ekip_basvurulari** | **project_recruitment_applications** | \`listing_id\` → \`listing_id\`<br>\`user_id\` → \`user_id\` |
| **proje_devir_talepleri** | **project_handovers** | \`project_id\` → \`project_id\`<br>\`owner_id\` → \`owner_id\`<br>\`candidate_id\` → \`candidate_id\` |
| **bildirim_okuma_durumu** | **notification_read_statuses** | \`user_id\` → \`user_id\`<br>\`last_read_at\` → \`last_read_at\` |
| **sistem_ayarlari** | **system_settings** | \`key\` → \`key\`<br>\`value\` → \`value\` |
| **projeler_likes** | *(Kaldırıldı)* | \`proje_begeniler\` tablosuna birleştirildi. |
| **projeler_comments** | *(Kaldırıldı)* | \`proje_yorumlar\` tablosuna birleştirildi. |
| **kaydedilen_projeler** | *(Kaldırıldı)* | \`koleksiyon_ogeleri\` yapısına devredildi. |

---

## 🚫 Eski / Hayalet Tablolar ve Hata Düzeltme Listesi

1. **\`projeler_likes\`** kaldırıldı → Yerine **\`project_likes\`** kullanılacak.
2. **\`projeler_comments\`** kaldırıldı → Yerine **\`project_comments\`** kullanılacak.
3. **\`kaydedilen_projeler\`** kaldırıldı → Yerine **\`collection_items\`** kullanılacak.
`;

const docsDir = path.join(process.cwd(), 'docs');
fs.writeFileSync(path.join(docsDir, 'schema-naming-convention.md'), doc, 'utf-8');
console.log('Generated docs/schema-naming-convention.md successfully!');
