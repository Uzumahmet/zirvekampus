import fs from 'fs';
import path from 'path';

function replaceInFile(filePath, replacements) {
  const fullPath = path.join(process.cwd(), filePath);
  if (!fs.existsSync(fullPath)) return;
  let content = fs.readFileSync(fullPath, 'utf-8');
  const original = content;

  for (const [search, replace] of replacements) {
    if (typeof search === 'string') {
      content = content.split(search).join(replace);
    } else {
      content = content.replace(search, replace);
    }
  }

  if (content !== original) {
    fs.writeFileSync(fullPath, content, 'utf-8');
    console.log(`Fixed: ${filePath}`);
  }
}

// Fix cv imports
replaceInFile('src/app/ayarlar/cv-bilgileri-form.tsx', [
  ["import { Deneyim, Egitim, Sertifika, Dil } from '@/types/database.types';", "import type { Deneyim, Egitim, Sertifika, Dil } from '@/types';"]
]);
replaceInFile('src/app/cv/[username]/cv-templates.tsx', [
  ["import type { Deneyim, Egitim, Sertifika, Dil } from '@/types/database.types';", "import type { Deneyim, Egitim, Sertifika, Dil } from '@/types';"]
]);

// Fix role checks across codebase
const roleReplacements = [
  [/=== 'yazar'/g, "=== 'author'"],
  [/!== 'yazar'/g, "!== 'author'"],
  [/=== 'kullanici'/g, "=== 'user'"],
  [/!== 'kullanici'/g, "!== 'user'"],
  [/=== 'anonim'/g, "=== 'anonymous'"],
  [/!== 'anonim'/g, "!== 'anonymous'"]
];

const filesToFixRoles = [
  'src/app/[username]/profil-ana-icerik.tsx',
  'src/app/onboarding/page.tsx',
  'src/app/providers.tsx',
  'src/app/yazarlar/yazarlar-listesi.tsx',
  'src/components/author/yazar-kart.tsx',
  'src/components/layout/navbar.tsx'
];

for (const f of filesToFixRoles) {
  replaceInFile(f, roleReplacements);
}

// Fix select fields in routes
replaceInFile('src/app/api/article/route.ts', [
  ['author:users!articles_author_id_fkey(username, display_name, avatar_url, faculty)', 'author:users!articles_author_id_fkey(username, display_name, avatar_url, faculty)'],
  ['fakulte', 'faculty']
]);

replaceInFile('src/app/api/user/suggestions/route.ts', [
  ['fakulte', 'faculty']
]);

replaceInFile('src/app/kulup/[slug]/yonetim/page.tsx', [
  ['fakulte', 'faculty']
]);

replaceInFile('src/app/projeler/[id]/proje-detay-client.tsx', [
  ["'fakulte'", "'faculty'"]
]);

replaceInFile('src/app/basvuru/page.tsx', [
  ['reason', 'review_notes']
]);

replaceInFile('src/components/shared/about-account-modal.tsx', [
  ['fakulte', 'faculty']
]);

replaceInFile('src/components/shared/follow-suggestions.tsx', [
  ['fakulte', 'faculty']
]);

replaceInFile('src/components/article/article-card.tsx', [
  ['cover_image', 'cover_image_url'],
  ['excerpt', 'summary']
]);

replaceInFile('src/app/page.tsx', [
  ['cover_image', 'cover_image_url'],
  ['excerpt', 'summary']
]);

console.log('Finished type issue fixes script.');
