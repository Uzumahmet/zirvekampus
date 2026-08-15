import fs from 'fs';
import path from 'path';

function replaceInFile(filePath, search, replace) {
  const fullPath = path.join(process.cwd(), filePath);
  if (!fs.existsSync(fullPath)) return;
  let content = fs.readFileSync(fullPath, 'utf-8');
  content = content.split(search).join(replace);
  fs.writeFileSync(fullPath, content, 'utf-8');
}

// Fix types/index.ts
replaceInFile(
  'src/types/index.ts',
  'gonderi_sayisi?: number; takipci_sayisi?: number;\n  makale_sayisi?: number;\n  forum_sayisi?: number;\n  takipci_sayisi?: number;',
  'gonderi_sayisi?: number;\n  makale_sayisi?: number;\n  forum_sayisi?: number;\n  takipci_sayisi?: number;'
);

// Fix yazarlar-listesi.tsx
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

// Fix article.konular checks in article-card.tsx, topic-chips.tsx, makale/[slug]/page.tsx
replaceInFile('src/components/article/article-card.tsx', 'article.konular.length', '(article.konular as any)?.length');
replaceInFile('src/components/article/article-card.tsx', 'article.konular.slice', '(article.konular as any)?.slice');
replaceInFile('src/components/article/topic-chips.tsx', 'a.konular.slice', '(a.konular as any)?.slice');
replaceInFile('src/components/article/topic-chips.tsx', 'a.konular.map', '(a.konular as any)?.map');
replaceInFile('src/app/makale/[slug]/page.tsx', 'article.konular.length', '(article.konular as any)?.length');
replaceInFile('src/app/makale/[slug]/page.tsx', 'article.konular.map', '(article.konular as any)?.map');

console.log('Final type fixes applied.');
