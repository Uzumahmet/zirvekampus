import fs from 'fs';
import path from 'path';

function replaceInFile(filePath, search, replace) {
  const fullPath = path.join(process.cwd(), filePath);
  if (!fs.existsSync(fullPath)) return;
  let content = fs.readFileSync(fullPath, 'utf-8');
  content = content.split(search).join(replace);
  fs.writeFileSync(fullPath, content, 'utf-8');
}

// 1. Fix cv-bilgileri-form.tsx setters
replaceInFile('src/app/ayarlar/cv-bilgileri-form.tsx', 'setExpSirket(exp.sirket);', "setExpSirket(exp.company || exp.sirket || '');");
replaceInFile('src/app/ayarlar/cv-bilgileri-form.tsx', 'setExpPozisyon(exp.pozisyon);', "setExpPozisyon(exp.position || exp.pozisyon || '');");
replaceInFile('src/app/ayarlar/cv-bilgileri-form.tsx', 'setEduOkul(edu.okul);', "setEduOkul(edu.school || edu.okul || '');");
replaceInFile('src/app/ayarlar/cv-bilgileri-form.tsx', 'setEduBolum(edu.bolum);', "setEduBolum(edu.department || edu.bolum || '');");
replaceInFile('src/app/ayarlar/cv-bilgileri-form.tsx', 'setCertKurum(cert.kurum);', "setCertKurum(cert.issuer || cert.kurum || '');");
replaceInFile('src/app/ayarlar/cv-bilgileri-form.tsx', 'setCertAd(cert.ad);', "setCertAd(cert.name || cert.ad || '');");
replaceInFile('src/app/ayarlar/cv-bilgileri-form.tsx', 'setLangAd(lang.ad);', "setLangAd(lang.name || lang.ad || '');");

// 2. Fix kesfet sorting
replaceInFile(
  'src/app/kesfet/page.tsx',
  '(((b as any).takipci_sayisi ?? 0) - ((a as any).takipci_sayisi ?? 0))',
  '(((b as any).takipci_sayisi || 0) - ((a as any).takipci_sayisi || 0))'
);
replaceInFile(
  'src/app/kesfet/page.tsx',
  '.sort((a, b) => b.takipci_sayisi - a.takipci_sayisi)',
  '.sort((a: any, b: any) => (b.takipci_sayisi || 0) - (a.takipci_sayisi || 0))'
);

// 3. Fix yazarlar-listesi tab
replaceInFile(
  'src/app/yazarlar/yazarlar-listesi.tsx',
  "if (activeTab === 'yazar')",
  "if ((activeTab as string) === 'yazar' || (activeTab as string) === 'author')"
);
replaceInFile(
  'src/app/yazarlar/yazarlar-listesi.tsx',
  "if (activeTab === 'kullanici')",
  "if ((activeTab as string) === 'kullanici' || (activeTab as string) === 'user')"
);

// 4. Fix article.konular in makale/[slug]/page.tsx & article-card.tsx & topic-chips.tsx
replaceInFile(
  'src/app/makale/[slug]/page.tsx',
  '{article.konular && (article.konular?.length ?? 0) > 0 && (',
  '{article.konular && article.konular.length > 0 && ('
);

// 5. Update MakaleWithAuthor in types to make konular optional array
const typesIndexPath = path.join(process.cwd(), 'src', 'types', 'index.ts');
let typesIndex = fs.readFileSync(typesIndexPath, 'utf-8');
typesIndex = typesIndex.replace('konular?: Konu[];', 'konular?: Konu[];');
typesIndex = typesIndex.replace('gonderi_sayisi?: number;', 'gonderi_sayisi?: number; takipci_sayisi?: number;');
fs.writeFileSync(typesIndexPath, typesIndex, 'utf-8');

console.log('CV form setters and types updated.');
