import fs from 'fs';
import path from 'path';

function getFiles(dir, fileList = []) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const filePath = path.join(dir, file);
    if (fs.statSync(filePath).isDirectory()) {
      getFiles(filePath, fileList);
    } else if (filePath.endsWith('.ts') || filePath.endsWith('.tsx') || filePath.endsWith('.js') || filePath.endsWith('.jsx')) {
      fileList.push(filePath);
    }
  }
  return fileList;
}

const files = getFiles(path.join(process.cwd(), 'src'));

const fieldReplacements = [
  [/\.fakulte\b/g, '.faculty'],
  [/\.fakulte_gizli\b/g, '.is_faculty_hidden'],
  [/\.deneyimler\b/g, '.experiences'],
  [/\.egitimler\b/g, '.educations'],
  [/\.sertifikalar\b/g, '.certifications'],
  [/\.diller\b/g, '.languages'],
  [/\.beceriler\b/g, '.skills'],
  [/\.sosyal_baglantilar\b/g, '.social_links'],
  [/\buser\.onboarded\b/g, 'user.is_onboarded'],
  [/\bdbUser\.onboarded\b/g, 'dbUser.is_onboarded'],
  [/\bexistingUser\.onboarded\b/g, 'existingUser.is_onboarded'],
  [/\brole === 'yazar'\b/g, "role === 'author'"],
  [/\brole === 'kullanici'\b/g, "role === 'user'"],
  [/\brole === 'anonim'\b/g, "role === 'anonymous'"],
  [/\brole !== 'yazar'\b/g, "role !== 'author'"],
  [/\brole !== 'kullanici'\b/g, "role !== 'user'"]
];

let updatedCount = 0;
for (const file of files) {
  let content = fs.readFileSync(file, 'utf-8');
  const original = content;

  for (const [regex, replacement] of fieldReplacements) {
    content = content.replace(regex, replacement);
  }

  if (content !== original) {
    fs.writeFileSync(file, content, 'utf-8');
    updatedCount++;
  }
}

console.log(`Updated ${updatedCount} files with UI property renames.`);
