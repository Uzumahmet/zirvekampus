import fs from 'fs';
import path from 'path';

function replaceInFile(filePath, search, replace) {
  const fullPath = path.join(process.cwd(), filePath);
  if (!fs.existsSync(fullPath)) return;
  let content = fs.readFileSync(fullPath, 'utf-8');
  content = content.split(search).join(replace);
  fs.writeFileSync(fullPath, content, 'utf-8');
}

// Fix makale/[slug]/page.tsx
replaceInFile(
  'src/app/makale/[slug]/page.tsx',
  '(article.konular?.length ?? 0) > 0 ? article.konular[0].name : undefined',
  'article.konular?.[0]?.name'
);
replaceInFile(
  'src/app/makale/[slug]/page.tsx',
  'article.konular.map',
  'article.konular?.map'
);

// Fix yazarlar-listesi.tsx
replaceInFile(
  'src/app/yazarlar/yazarlar-listesi.tsx',
  "if (activeTab === 'yazar') return y.role === 'author';",
  "if ((activeTab as string) === 'yazar') return (y.role as string) === 'author' || (y.role as string) === 'yazar';"
);
replaceInFile(
  'src/app/yazarlar/yazarlar-listesi.tsx',
  "if (activeTab === 'kullanici') return y.role === 'user';",
  "if ((activeTab as string) === 'kullanici') return (y.role as string) === 'user' || (y.role as string) === 'kullanici';"
);

// Fix article-card.tsx & topic-chips.tsx optional chaining
replaceInFile(
  'src/components/article/article-card.tsx',
  'article.konular[0]',
  'article.konular?.[0]'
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

console.log('Fixed small type checks script executed.');
