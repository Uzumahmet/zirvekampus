import fs from 'fs';
import path from 'path';

// 1. Re-export Turkish type aliases in database.types.ts
const dbTypesPath = path.join(process.cwd(), 'src', 'types', 'database.types.ts');
let dbTypes = fs.readFileSync(dbTypesPath, 'utf-8');

if (!dbTypes.includes('export type Deneyim')) {
  dbTypes += `\nexport type Deneyim = Experience;\nexport type Egitim = Education;\nexport type Sertifika = Certification;\nexport type Dil = Language;\n`;
  fs.writeFileSync(dbTypesPath, dbTypes, 'utf-8');
}

// Helper to replace in file
function replaceInFile(filePath, search, replace) {
  const fullPath = path.join(process.cwd(), filePath);
  if (!fs.existsSync(fullPath)) return;
  let content = fs.readFileSync(fullPath, 'utf-8');
  content = content.split(search).join(replace);
  fs.writeFileSync(fullPath, content, 'utf-8');
}

// 2. Fix kesfet page sorting
replaceInFile(
  'src/app/kesfet/page.tsx',
  '(b.takipci_sayisi || 0) - (a.takipci_sayisi || 0)',
  '((b as any).takipci_sayisi || 0) - ((a as any).takipci_sayisi || 0)'
);

// 3. Fix yazarlar page sorting
replaceInFile(
  'src/app/yazarlar/page.tsx',
  '(b.gonderi_sayisi + b.makale_sayisi + b.toplam_okuma) - (a.gonderi_sayisi + a.makale_sayisi + a.toplam_okuma)',
  '((b.gonderi_sayisi ?? 0) + (b.makale_sayisi ?? 0) + (b.toplam_okuma ?? 0)) - ((a.gonderi_sayisi ?? 0) + (a.makale_sayisi ?? 0) + (a.toplam_okuma ?? 0))'
);

// 4. Fix yazarlar-listesi tab filter
replaceInFile(
  'src/app/yazarlar/yazarlar-listesi.tsx',
  "if (activeTab === 'yazar') return y.role === 'author';",
  "if (activeTab === 'yazar') return (y.role as string) === 'author' || (y.role as string) === 'yazar';"
);
replaceInFile(
  'src/app/yazarlar/yazarlar-listesi.tsx',
  "if (activeTab === 'kullanici') return y.role === 'user';",
  "if (activeTab === 'kullanici') return (y.role as string) === 'user' || (y.role as string) === 'kullanici';"
);

// 5. Fix article.konular optional checks
replaceInFile(
  'src/components/article/article-card.tsx',
  'article.konular.length',
  'article.konular?.length'
);
replaceInFile(
  'src/components/article/article-card.tsx',
  'article.konular.slice',
  'article.konular?.slice'
);
replaceInFile(
  'src/components/article/topic-chips.tsx',
  'a.konular.slice',
  'a.konular?.slice'
);
replaceInFile(
  'src/components/article/topic-chips.tsx',
  'a.konular.map',
  'a.konular?.map'
);
replaceInFile(
  'src/app/makale/[slug]/page.tsx',
  'article.konular.length',
  'article.konular?.length'
);
replaceInFile(
  'src/app/makale/[slug]/page.tsx',
  'article.konular.map',
  'article.konular?.map'
);
replaceInFile(
  'src/components/author/yazar-kart.tsx',
  'yazar.toplam_okuma.toLocaleString',
  '(yazar.toplam_okuma ?? 0).toLocaleString'
);

console.log('Fixed remaining type errors script executed successfully.');
