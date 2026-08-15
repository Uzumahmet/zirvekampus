import fs from 'fs';
import path from 'path';

function replaceInFile(filePath, search, replace) {
  const fullPath = path.join(process.cwd(), filePath);
  if (!fs.existsSync(fullPath)) return;
  let content = fs.readFileSync(fullPath, 'utf-8');
  content = content.split(search).join(replace);
  fs.writeFileSync(fullPath, content, 'utf-8');
}

// 1. Fix cv-bilgileri-form.tsx fallbacks
replaceInFile('src/app/ayarlar/cv-bilgileri-form.tsx', 'exp.company', "(exp.company || exp.sirket || '')");
replaceInFile('src/app/ayarlar/cv-bilgileri-form.tsx', 'exp.position', "(exp.position || exp.pozisyon || '')");
replaceInFile('src/app/ayarlar/cv-bilgileri-form.tsx', 'edu.school', "(edu.school || edu.okul || '')");
replaceInFile('src/app/ayarlar/cv-bilgileri-form.tsx', 'edu.department', "(edu.department || edu.bolum || '')");
replaceInFile('src/app/ayarlar/cv-bilgileri-form.tsx', 'cert.issuer', "(cert.issuer || cert.kurum || '')");
replaceInFile('src/app/ayarlar/cv-bilgileri-form.tsx', 'cert.name', "(cert.name || cert.ad || '')");
replaceInFile('src/app/ayarlar/cv-bilgileri-form.tsx', 'lang.name', "(lang.name || lang.ad || '')");

// 2. Fix kesfet page
replaceInFile(
  'src/app/kesfet/page.tsx',
  '((b as any).takipci_sayisi || 0) - ((a as any).takipci_sayisi || 0)',
  '(((b as any).takipci_sayisi ?? 0) - ((a as any).takipci_sayisi ?? 0))'
);

// 3. Fix yazarlar-listesi tab
replaceInFile(
  'src/app/yazarlar/yazarlar-listesi.tsx',
  "if (activeTab === 'yazar')",
  "if ((activeTab as string) === 'yazar')"
);
replaceInFile(
  'src/app/yazarlar/yazarlar-listesi.tsx',
  "if (activeTab === 'kullanici')",
  "if ((activeTab as string) === 'kullanici')"
);

// 4. Fix article.konular in makale/[slug]/page.tsx
replaceInFile(
  'src/app/makale/[slug]/page.tsx',
  'article.konular?.length',
  '(article.konular?.length ?? 0)'
);

// 5. Fix article-card.tsx
replaceInFile(
  'src/components/article/article-card.tsx',
  'article.konular?.length',
  '(article.konular?.length ?? 0)'
);
replaceInFile(
  'src/components/article/article-card.tsx',
  'article.konular?.slice',
  '(article.konular || []).slice'
);

// 6. Fix topic-chips.tsx
replaceInFile(
  'src/components/article/topic-chips.tsx',
  'a.konular?.slice',
  '(a.konular || []).slice'
);
replaceInFile(
  'src/components/article/topic-chips.tsx',
  'a.konular?.map',
  '(a.konular || []).map'
);

console.log('Precise type fixes applied.');
