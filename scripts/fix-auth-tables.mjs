import fs from 'fs';
import path from 'path';

const filesToUpdate = [
  'src/app/api/auth/register/route.ts',
  'src/app/api/auth/reset-password-token/route.ts',
  'src/app/api/auth/send-code/route.ts',
  'src/app/api/auth/send-reset-link/route.ts',
  'src/app/api/auth/verify-code/route.ts',
  'src/app/api/auth/link/route.ts',
  'src/app/api/auth/switch/route.ts'
];

for (const relPath of filesToUpdate) {
  const fullPath = path.join(process.cwd(), relPath);
  if (fs.existsSync(fullPath)) {
    let content = fs.readFileSync(fullPath, 'utf-8');
    content = content.replaceAll("from('dogrulama_kodlari')", "from('verification_codes')");
    content = content.replaceAll("from('hesap_baglantilari')", "from('linked_accounts')");
    content = content.replaceAll("'ana_user_id'", "'main_user_id'");
    content = content.replaceAll("'bagli_user_id'", "'linked_user_id'");
    content = content.replaceAll("ana_user_id:", "main_user_id:");
    content = content.replaceAll("bagli_user_id:", "linked_user_id:");
    content = content.replaceAll("l.bagli_user_id", "l.linked_user_id");
    content = content.replaceAll("l.ana_user_id", "l.main_user_id");
    fs.writeFileSync(fullPath, content, 'utf-8');
    console.log(`Updated ${relPath}`);
  }
}
