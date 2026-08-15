import fs from 'fs';
import path from 'path';

const discoveryData = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'scripts', 'discovery-output.json'), 'utf-8'));

let doc = `# Faz 1: Şema Keşif Envanteri (Schema Discovery)

> **Oluşturulma Tarihi:** ${new Date().toISOString().split('T')[0]}  
> **Kaynak:** \`src\` dizini altındaki tüm TypeScript/JavaScript dosyalarının durağan kod analizi.  
> **Amaç:** \`src/types/database.types.ts\` dosyasına bağımlı kalmadan, kodda aktif olarak kullanılan tüm Supabase tablolarını, kolonlarını ve ilişkili dosyaları listelemek.

---

## 🔍 Özel İnceleme ve Çözülen Tutarsızlıklar (Bug Fixes)

### 1. \`proje_begeniler\` vs \`projeler_likes\`
- **Bulgu:** Beğeni ekleme, çıkarma, sayma ve liste API'lerinin tamamında (\`src/app/api/projects/[id]/like/route.ts\`, \`src/app/api/projects/route.ts\`, \`src/app/api/init-home/route.ts\`, \`src/app/api/user/saved/route.ts\`) **\`proje_begeniler\`** kullanılmaktadır.
- **Hata (Bug):** Sadece \`src/app/api/projects/[id]/route.ts\` dosyasındaki DELETE temizlik adımında yanlışlıkla **\`projeler_likes\`** ifadesi kalmıştır.
- **Kanonik Karar:** **\`proje_begeniler\`** kanonik tablodur. \`projeler_likes\` referansı temizlenecektir.

### 2. \`proje_guncelleme_yorumlar\` vs \`projeler_comments\` (ve \`proje_yorumlar\`)
- **Bulgu:**
  - Projelere yapılan ana yorumlar için **\`proje_yorumlar\`** kullanılmaktadır (\`project_id\` kolonu ile).
  - Proje güncellemelerine (güncelleme kartlarına) yapılan yorumlar için **\`proje_guncelleme_yorumlar\`** kullanılmaktadır (\`update_id\` kolonu ile).
- **Hata (Bug):** \`src/app/api/projects/[id]/route.ts\` DELETE adımında **\`projeler_comments\`** tablosu temizlenmeye çalışılmaktadır; bu tablo kodun hiçbir yerinde var değildir.
- **Kanonik Karar:** Proje yorumları için **\`proje_yorumlar\`**, proje güncelleme yorumları için **\`proje_guncelleme_yorumlar\`** kanoniktir. Hayalet \`projeler_comments\` kaldırılacaktır.

### 3. \`kaydedilen_projeler\` vs \`koleksiyon_ogeleri\`
- **Bulgu:** Projeler, makaleler ve forumlar varsayılan/özel koleksiyon mekanizması üzerinden **\`koleksiyonlar\`** ve **\`koleksiyon_ogeleri\`** (\`oge_tipi = 'project'\`) tablolarıyla kaydedilmektedir.
- **Hata (Bug):** \`kaydedilen_projeler\` sadece \`src/app/api/projects/[id]/route.ts\` DELETE adımında bir temizlik satırı olarak görünmektedir, uygulama mantığında bağımsız bir tablo olarak kullanılmamaktadır.
- **Kanonik Karar:** Proje kaydetme işlemleri **\`koleksiyon_ogeleri\`** üzerinden yönetilir. \`kaydedilen_projeler\` atıl/hayalet bir referanstır.

### 4. \`bildirim_okuma_durumu\` vs \`bildirimler\`
- **Bulgu:** Uygulamada satır bazlı statik bildirim tutan bir \`bildirimler\` ana tablosu **yoktur**. Bildirimler \`yazar_takip\`, \`proje_begeniler\`, \`proje_yorumlar\`, \`gonderi_begeniler\` vb. sosyal etkileşim tablolarından dinamik olarak türetilmektedir.
- **Yardımcı Tablo:** **\`bildirim_okuma_durumu\`** tablosu, kullanıcının bildirimler sayfasını en son ne zaman açtığını (\`user_id\`, \`last_read_at\`) tutan hafif bir yardımcı tablodur.
- **Kanonik Karar:** \`bildirim_okuma_durumu\` doğrulanmıştır ve kullanımı uygundur.

---

## 📊 Tablo ve Kolon Envanteri

`;

const sortedTables = Object.keys(discoveryData).sort();

for (const tableName of sortedTables) {
  const info = discoveryData[tableName];
  doc += `### 📁 Tablo: \`${tableName}\`\n\n`;

  // Status notes
  if (tableName === 'projeler_likes') {
    doc += `> ⚠️ **Şüpheli / Hata Notu:** Bu tablo kodda sadece \`src/app/api/projects/[id]/route.ts\` DELETE adımında geçiyor. Kanonik tablo **\`proje_begeniler\`** olmalıdır.\n\n`;
  } else if (tableName === 'projeler_comments') {
    doc += `> ⚠️ **Şüpheli / Hata Notu:** Bu tablo kodda sadece \`src/app/api/projects/[id]/route.ts\` DELETE adımında geçiyor. Kanonik tablo **\`proje_yorumlar\`** olmalıdır.\n\n`;
  } else if (tableName === 'kaydedilen_projeler') {
    doc += `> ⚠️ **Şüpheli / Hata Notu:** Kodda kaydedilen projeler **\`koleksiyon_ogeleri\`** tablosu üzerinden tutulmaktadır. Bu tablo referansı atıldır.\n\n`;
  } else if (tableName === 'bildirim_okuma_durumu') {
    doc += `> ℹ️ **Not:** Kullanıcının en son bildirim okuma zamanını (\`user_id\`, \`last_read_at\`) tutan yardımcı tablodur.\n\n`;
  }

  doc += `#### Kullanıldığı Dosyalar (${info.files.length}):\n`;
  for (const f of info.files) {
    doc += `- [\`${path.basename(f)}\`](file:///${path.join(process.cwd(), f).replace(/\\/g, '/')})\n`;
  }
  doc += `\n`;

  doc += `#### Tespit Edilen Kolonlar ve Sorgu Parametreleri:\n`;
  const cleanCols = info.columns.filter(c => !c.includes('{') && !c.includes('\'') && !c.includes(')'));
  if (cleanCols.length > 0) {
    doc += cleanCols.map(c => `\`${c}\``).join(', ') + '\n';
  } else {
    doc += `*Dinamik veya \`*\` ile çağrılmış.*\n`;
  }
  doc += `\n---\n\n`;
}

const docsDir = path.join(process.cwd(), 'docs');
if (!fs.existsSync(docsDir)) {
  fs.mkdirSync(docsDir, { recursive: true });
}

const docPath = path.join(docsDir, 'schema-discovery.md');
fs.writeFileSync(docPath, doc, 'utf-8');
console.log(`Generated ${docPath} successfully!`);
