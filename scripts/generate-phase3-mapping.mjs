import fs from 'fs';
import path from 'path';

let doc = `# Faz 3: Türkçe → İngilizce Veritabanı Şema Eşleme Dokümanı (Schema Migration Mapping)

> **Oluşturulma Tarihi:** ${new Date().toISOString().split('T')[0]}  
> **Amaç:** Faz 1 (Keşif) bulguları ve Faz 2 (İsimlendirme Kuralları) doğrultusunda, tüm Türkçe/karışık Supabase veritabanı tablolarının, kolonlarının ve ENUM değerlerinin İngilizce karşılıklarının netleştirilmesi.

---

## 📋 1. Tablo Düzeyinde Eşleme (Table Level Mapping)

| Mevcut Tablo Adı (TR) | Yeni Tablo Adı (EN) | Durum / Faz 1 Düzeltme Notu |
| :--- | :--- | :--- |
| **kullanicilar** | **users** | JSONB alan adları ve enum değerleri dönüştürülecek. |
| **yazar_konulari** | **author_topics** | Aktif tablo. |
| **yazar_takip** | **user_follows** | Kullanıcı/Yazar takip ilişkisi. |
| **yazar_begeni** | **author_likes** | Profil beğeni ilişkisi. |
| **yazar_basvurulari** | **author_applications** | Yazar başvuru kayıtları. |
| **hesap_baglantilari** | **linked_accounts** | Çoklu giriş bağlantıları. |
| **dogrulama_kodlari** | **verification_codes** | E-posta doğrulama kodları. |
| **gonderiler** | **posts** | Sosyal gönderiler. |
| **gonderi_begeniler** | **post_likes** | Gönderi beğenileri. |
| **gonderi_yorumlar** | **post_comments** | Gönderi yorumları. |
| **kaydedilen_gonderiler** | **saved_posts** | Kaydedilen sosyal gönderiler. |
| **makaleler** | **articles** | Makaleler. |
| **makale_konulari** | **article_topics** | Makale konu ilişkisi. |
| **makale_begeni** / **makale_begenileri** | **article_likes** | Makale beğenileri. |
| **kaydedilen_makaleler** | **saved_articles** | Kaydedilen makaleler. |
| **konular** / **etiketler** | **topics** / **tags** | Konu/etiket tanımları. |
| **forum_basliklari** | **forum_threads** | Forum başlıkları / konuları. |
| **forum_entryleri** | **forum_entries** | Forum yorum/entry kayıtları. |
| **kaydedilen_forumlar** | **saved_forum_threads** | Kaydedilen forum konuları. |
| **projeler** | **projects** | Projeler. |
| **proje_begeniler** (*projeler_likes*) | **project_likes** | **[Çözüldü]** Hayalet \`projeler_likes\` kaldırıldı, \`project_likes\` kanonik yapıldı. |
| **proje_yorumlar** (*projeler_comments*) | **project_comments** | **[Çözüldü]** Hayalet \`projeler_comments\` kaldırıldı, \`project_comments\` kanonik yapıldı. |
| **proje_guncellemeler** | **project_updates** | Proje güncelleme kartları. |
| **proje_guncelleme_begeniler** | **project_update_likes** | Proje güncelleme beğenileri. |
| **proje_guncelleme_yorumlar** | **project_update_comments** | Proje güncelleme yorumları. |
| *kaydedilen_projeler* | *(Kaldırıldı)* | **[Çözüldü]** Proje kaydetme \`collection_items\` ile yönetildiği için atıl referans kaldırıldı. |
| **koleksiyonlar** | **collections** | Özel/Varsayılan koleksiyonlar. |
| **koleksiyon_ogeleri** | **collection_items** | Koleksiyon içi öğeler. |
| **sikayetler** | **reports** | İçerik ve kullanıcı şikayetleri. |
| **proje_ekip_ilanlari** | **project_recruitment_listings** | Proje ekip ilanı. |
| **proje_ekip_basvurulari** | **project_recruitment_applications** | Proje ekip başvuruları. |
| **proje_devir_talepleri** | **project_handovers** | Proje devir talepleri. |
| **bildirim_okuma_durumu** | **notification_read_states** | Bildirim okunma zaman damgaları. |
| **sistem_ayarlari** | **system_settings** | Sistem ayarları. |
| **videos**, **video_likes**, **video_comments** | **videos**, **video_likes**, **video_comments** | Zaten İngilizce, yapısı korundu. |
| **clubs**, **club_members**, **club_events**, **club_event_rsvps**, **club_recruitments**, **club_recruitment_applications**, **club_handovers**, **club_handover_approvals**, **club_violations**, **club_teams** | *(İngilizce Tablolar)* | Zaten İngilizce, yapısı korundu. |
| **rate_limits**, **project_handover_requests**, **media**, **reposts** | *(İngilizce Tablolar)* | Zaten İngilizce, yapısı korundu. |

---

## 👤 2. \`kullanicilar\` → \`users\` Kolon Eşleşmeleri

| Mevcut Kolon Adı (TR) | Yeni Kolon Adı (EN) | Veri Tipi / Format |
| :--- | :--- | :--- |
| \`id\` | \`id\` | \`text\` / \`uuid\` (Firebase UID) |
| \`email\` | \`email\` | \`text\` |
| \`username\` | \`username\` | \`text\` |
| \`display_name\` | \`display_name\` | \`text\` |
| \`avatar_url\` | \`avatar_url\` | \`text\` |
| \`bio\` | \`bio\` | \`text\` |
| \`role\` | \`role\` | \`user_role\` ENUM |
| \`onboarded\` | \`is_onboarded\` | \`boolean\` |
| \`fakulte\` | \`faculty\` | \`text\` |
| \`fakulte_gizli\` | \`is_faculty_hidden\` | \`boolean\` |
| \`base_email\` | \`base_email\` | \`text\` |
| \`school_email\` | \`school_email\` | \`text\` |
| \`phone_number\` | \`phone_number\` | \`text\` |
| \`deneyimler\` | \`experiences\` | \`jsonb\` |
| \`egitimler\` | \`educations\` | \`jsonb\` |
| \`sertifikalar\` | \`certifications\` | \`jsonb\` |
| \`diller\` | \`languages\` | \`jsonb\` |
| \`beceriler\` | \`skills\` | \`text[]\` |
| \`sosyal_baglantilar\` | \`social_links\` | \`jsonb\` |
| \`allow_mentions\` | \`is_mention_allowed\` | \`boolean\` |
| \`created_at\` | \`created_at\` | \`timestamptz\` |
| \`updated_at\` | \`updated_at\` | \`timestamptz\` |

---

## 🔠 3. ENUM Değer Dönüşümleri (Enum Value Translations)

### \`user_role\` ENUM Dönüşümü:
- \`anonim\` → \`anonymous\`
- \`kullanici\` → \`user\`
- \`yazar\` → \`author\`
- \`editor\` → \`editor\`
- \`admin\` → \`admin\`

### \`article_status\` ENUM Dönüşümü:
- \`draft\` → \`draft\`
- \`published\` → \`published\`
- \`archived\` → \`archived\`

### \`application_status\` ENUM Dönüşümü:
- \`pending\` → \`pending\`
- \`approved\` → \`approved\`
- \`rejected\` → \`rejected\`

---

## 📦 4. JSONB İç Yapı Dönüşüm Şeması (Phase 5 İçin Hazırlık)

- **\`experiences\` (\`deneyimler\`):**  
  \`sirket\` → \`company\`, \`pozisyon\` → \`position\`, \`istihdam_turu\` → \`employment_type\`, \`baslangic\` → \`start_date\`, \`bitis\` → \`end_date\`, \`aciklama\` → \`description\`, \`konum\` → \`location\`
- **\`educations\` (\`egitimler\`):**  
  \`okul\` → \`school\`, \`bolum\` → \`department\`, \`derece\` → \`degree\`, \`baslangic\` → \`start_year\`, \`bitis\` → \`end_year\`, \`not\` → \`grade\`, \`aciklama\` → \`description\`
- **\`certifications\` (\`sertifikalar\`):**  
  \`kurum\` → \`issuer\`, \`ad\` → \`name\`, \`tarih\` → \`issue_date\`, \`son_gecerlilik\` → \`expiry_date\`, \`url\` → \`credential_url\`, \`kimlik_no\` → \`credential_id\`
- **\`languages\` (\`diller\`):**  
  \`ad\` → \`name\`, \`seviye\` → \`proficiency\`
- **\`social_links\` (\`sosyal_baglantilar\`):**  
  \`linkedin\`, \`github\`, \`twitter\`, \`website\`, \`instagram\`, \`youtube\` (değişmedi)
`;

const docsDir = path.join(process.cwd(), 'docs');
fs.writeFileSync(path.join(docsDir, 'schema-migration-mapping.md'), doc, 'utf-8');
console.log('Generated docs/schema-migration-mapping.md successfully!');
