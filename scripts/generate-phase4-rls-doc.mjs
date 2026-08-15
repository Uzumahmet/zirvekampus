import fs from 'fs';
import path from 'path';

let doc = `# Faz 4: RLS, Kısıtlama ve İndeks Standartları Dokümanı (RLS & Constraint Standards)

> **Oluşturulma Tarihi:** ${new Date().toISOString().split('T')[0]}  
> **Amaç:** Yenilenen Supabase veritabanı şemasındaki tüm tablolar için Row Level Security (RLS) politikalarının, Foreign Key silme davranışlarının (\`ON DELETE CASCADE / SET NULL / RESTRICT\`) ve performans indekslerinin standartlaştırılması.

---

## 🔒 1. Row Level Security (RLS) Politikaları ve Şablonları

Tüm yeni veritabanı tablolarında **\`ALTER TABLE <table_name> ENABLE ROW LEVEL SECURITY;\`** komutu zorunludur.

### RLS Kategori Şablonları:

1. **Public Read / Owner Write (Genel Okuma / Sahip Yazma):**
   - *Uygulandığı Tablolar:* \`users\`, \`articles\`, \`projects\`, \`posts\`, \`forum_threads\`, \`topics\`, \`collections\`, \`videos\`
   - **SELECT:** Herkes görebilir (\`true\`).
   - **INSERT / UPDATE / DELETE:** Yalnızca verinin sahibi (\`auth.uid() = author_id\` veya \`auth.uid() = user_id\`) veya Service Role.

2. **Social Interaction & User Activity (Sosyal Etkileşim ve Kullanıcı Etkinliği):**
   - *Uygulandığı Tablolar:* \`project_likes\`, \`post_likes\`, \`article_likes\`, \`project_update_likes\`, \`video_likes\`, \`user_likes\`, \`user_follows\`, \`saved_articles\`, \`saved_posts\`, \`saved_forum_threads\`
   - **SELECT:** Herkes veya ilgili kullanıcı görebilir.
   - **INSERT:** \`auth.uid() = user_id\`
   - **DELETE:** \`auth.uid() = user_id\`

3. **User Private / System Helper (Özel Kullanıcı Verileri ve Sistem Yardımcıları):**
   - *Uygulandığı Tablolar:* \`notification_read_states\`, \`verification_codes\`, \`linked_accounts\`, \`rate_limits\`
   - **SELECT / INSERT / UPDATE:** Yalnızca verinin sahibi (\`auth.uid() = user_id\`) veya Service Role.

4. **Moderation & Admin Only (Moderasyon ve Admin Tabloları):**
   - *Uygulandığı Tablolar:* \`reports\`, \`author_applications\`, \`system_settings\`, \`club_violations\`
   - **SELECT / UPDATE:** Yalnızca admin kullanıcılar veya Service Role.

---

## 🔗 2. Foreign Key (FK) Silme Davranışları Matrix & Gerekçeleri

| Tablo Adı | FK Kolonu | Hedef Tablo | ON DELETE | Gerekçe / Rasyonel |
| :--- | :--- | :--- | :--- | :--- |
| **author_applications** | \`user_id\` | \`users(id)\` | **CASCADE** | Kullanıcı silindiğinde başvuruları da silinir. |
| **author_applications** | \`reviewer_id\` | \`users(id)\` | **SET NULL** | İnceleyen admin silinse bile başvuru kaydı kalır. |
| **articles** | \`author_id\` | \`users(id)\` | **CASCADE** | Yazar hesabı silinirse içerikleri de temizlenir. |
| **projects** | \`author_id\` | \`users(id)\` | **CASCADE** | Proje sahibi silinirse proje temizlenir. |
| **posts** | \`author_id\` | \`users(id)\` | **CASCADE** | Gönderi sahibi silindiğinde gönderi silinir. |
| **project_comments** | \`project_id\` | \`projects(id)\` | **CASCADE** | Proje silindiğinde ilgili tüm yorumlar silinir. |
| **project_comments** | \`author_id\` | \`users(id)\` | **CASCADE** | Yorum yazan silindiğinde yorum silinir. |
| **post_comments** | \`post_id\` | \`posts(id)\` | **CASCADE** | Gönderi silindiğinde tüm yorumları silinir. |
| **post_comments** | \`author_id\` | \`users(id)\` | **CASCADE** | Yorum sahibi silindiğinde yorum silinir. |
| **project_updates** | \`project_id\` | \`projects(id)\` | **CASCADE** | Proje silindiğinde güncelleme kartları silinir. |
| **project_update_comments** | \`project_update_id\` | \`project_updates(id)\` | **CASCADE** | Güncelleme kartı silindiğinde yorumları silinir. |
| **project_likes** | \`project_id\` | \`projects(id)\` | **CASCADE** | Proje silindiğinde beğeniler temizlenir. |
| **project_likes** | \`user_id\` | \`users(id)\` | **CASCADE** | Kullanıcı silindiğinde beğenileri temizlenir. |
| **post_likes** | \`post_id\` | \`posts(id)\` | **CASCADE** | Gönderi silindiğinde beğeniler temizlenir. |
| **post_likes** | \`user_id\` | \`users(id)\` | **CASCADE** | Kullanıcı silindiğinde beğenileri temizlenir. |
| **collections** | \`user_id\` | \`users(id)\` | **CASCADE** | Kullanıcı silindiğinde koleksiyonları silinir. |
| **collection_items** | \`collection_id\` | \`collections(id)\` | **CASCADE** | Koleksiyon silindiğinde öğeleri temizlenir. |
| **forum_threads** | \`author_id\` | \`users(id)\` | **CASCADE** | Yazar silindiğinde açtığı forum konusu silinir. |
| **forum_entries** | \`topic_id\` | \`forum_threads(id)\` | **CASCADE** | Konu silindiğinde entryler silinir. |
| **forum_entries** | \`author_id\` | \`users(id)\` | **CASCADE** | Yazar silindiğinde entryleri silinir. |
| **reports** | \`reporter_id\` | \`users(id)\` | **SET NULL** | Raporlayan kullanıcı silinse de şikayet incelenmek üzere kalır. |
| **notification_read_states** | \`user_id\` | \`users(id)\` | **CASCADE** | Kullanıcı silindiğinde okunma durumu silinir. |

---

## ⚡ 3. Performans İndeksleme Stratejisi (Indexing)

Tüm sık sorgulanan Foreign Key, durum (\`status\`), yayın zamanı (\`created_at\`) ve tekil identifier (\`slug\`, \`username\`) kolonlarında B-Tree indeksleri oluşturulacaktır.

### Standart İndeks Oluşturma SQL Kalıpları:
- \`CREATE INDEX idx_users_username ON users(username);\text{\`}\`
- \`CREATE INDEX idx_projects_author_id ON projects(author_id);\text{\`}\`
- \`CREATE INDEX idx_projects_status_created ON projects(status, created_at DESC);\text{\`}\`
- \`CREATE INDEX idx_articles_slug ON articles(slug);\text{\`}\`
- \`CREATE INDEX idx_project_comments_project ON project_comments(project_id);\text{\`}\`
- \`CREATE INDEX idx_post_likes_post_user ON post_likes(post_id, user_id);\text{\`}\`
- \`CREATE INDEX idx_collection_items_col ON collection_items(collection_id);\text{\`}\`
`;

const docsDir = path.join(process.cwd(), 'docs');
fs.writeFileSync(path.join(docsDir, 'schema-rls-and-constraints.md'), doc, 'utf-8');
console.log('Generated docs/schema-rls-and-constraints.md successfully!');
