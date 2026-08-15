import fs from 'fs';
import path from 'path';

// 1. Update database.types.ts with optional fallbacks on JSONB types
const dbTypesPath = path.join(process.cwd(), 'src', 'types', 'database.types.ts');
let dbTypes = fs.readFileSync(dbTypesPath, 'utf-8');

dbTypes = dbTypes.replace(
  /export type Experience = \{[\s\S]*?\};/,
  `export type Experience = {
  id: string;
  company?: string;
  position?: string;
  employment_type?: string;
  start_date?: string;
  end_date?: string | null;
  description?: string;
  location?: string;
  sirket?: string;
  pozisyon?: string;
  istihdam_turu?: string;
  baslangic?: string;
  bitis?: string | null;
  aciklama?: string;
  konum?: string;
};`
);

dbTypes = dbTypes.replace(
  /export type Education = \{[\s\S]*?\};/,
  `export type Education = {
  id: string;
  school?: string;
  department?: string;
  degree?: string;
  start_year?: string;
  end_year?: string | null;
  grade?: string;
  description?: string;
  okul?: string;
  bolum?: string;
  derece?: string;
  baslangic?: string;
  bitis?: string | null;
  not?: string;
  aciklama?: string;
};`
);

dbTypes = dbTypes.replace(
  /export type Certification = \{[\s\S]*?\};/,
  `export type Certification = {
  id: string;
  issuer?: string;
  name?: string;
  issue_date?: string;
  expiry_date?: string | null;
  credential_url?: string;
  credential_id?: string;
  kurum?: string;
  ad?: string;
  tarih?: string;
  son_gecerlilik?: string | null;
  url?: string;
  kimlik_no?: string;
};`
);

dbTypes = dbTypes.replace(
  /export type Language = \{[\s\S]*?\};/,
  `export type Language = {
  id: string;
  name?: string;
  proficiency?: string;
  ad?: string;
  seviye?: string;
};`
);

fs.writeFileSync(dbTypesPath, dbTypes, 'utf-8');
console.log('Updated database.types.ts JSONB compatibility fields.');

// 2. Fix optional chaining in profil-ana-icerik.tsx, kesfet/page.tsx, yazarlar/page.tsx, makale/[slug]/page.tsx
function replaceInFile(filePath, search, replace) {
  const fullPath = path.join(process.cwd(), filePath);
  if (!fs.existsSync(fullPath)) return;
  let content = fs.readFileSync(fullPath, 'utf-8');
  content = content.split(search).join(replace);
  fs.writeFileSync(fullPath, content, 'utf-8');
}

replaceInFile('src/app/[username]/profil-ana-icerik.tsx', 'makale.konular[0]', 'makale.konular?.[0]');
replaceInFile('src/app/yazarlar/yazarlar-listesi.tsx', "activeTab === 'author'", "activeTab === 'yazar'");
replaceInFile('src/app/yazarlar/yazarlar-listesi.tsx', "activeTab === 'user'", "activeTab === 'kullanici'");
replaceInFile('src/app/yazarlar/yazarlar-listesi.tsx', "(y.role === 'author')", "(y.role === 'author')");

console.log('Fixed optional chaining & filter tab issues.');
