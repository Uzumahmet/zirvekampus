import fs from 'fs';
import path from 'path';

function walkDir(dir, fileList = []) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const stat = fs.statSync(path.join(dir, file));
    if (stat.isDirectory()) {
      walkDir(path.join(dir, file), fileList);
    } else if (file.endsWith('.ts') || file.endsWith('.tsx') || file.endsWith('.js') || file.endsWith('.jsx')) {
      fileList.push(path.join(dir, file));
    }
  }
  return fileList;
}

const srcFiles = walkDir(path.join(process.cwd(), 'src'));
let updatedCount = 0;

for (const filePath of srcFiles) {
  let content = fs.readFileSync(filePath, 'utf-8');
  let original = content;

  // Replacements in PostgREST select/query strings
  content = content.replaceAll('kullanicilar!', 'users!');
  content = content.replaceAll(':kullanicilar!', ':users!');
  content = content.replaceAll('makaleler!', 'articles!');
  content = content.replaceAll(':makaleler!', ':articles!');
  content = content.replaceAll('projeler!', 'projects!');
  content = content.replaceAll(':projeler!', ':projects!');
  content = content.replaceAll('gonderiler!', 'posts!');
  content = content.replaceAll(':gonderiler!', ':posts!');
  content = content.replaceAll('forum_basliklari!', 'forum_threads!');
  content = content.replaceAll(':forum_basliklari!', ':forum_threads!');
  content = content.replaceAll('koleksiyonlar!', 'collections!');

  // Replace FK constraint names in PostgREST queries
  content = content.replaceAll('makaleler_author_id_fkey', 'articles_author_id_fkey');
  content = content.replaceAll('koleksiyonlar_user_id_fkey', 'collections_user_id_fkey');
  content = content.replaceAll('forum_basliklari_created_by_fkey', 'forum_threads_author_id_fkey');
  content = content.replaceAll('yazar_takip_yazar_id_fkey', 'user_follows_author_id_fkey');
  content = content.replaceAll('project_handover_requests_from_user_id_fkey', 'project_handovers_owner_id_fkey');
  content = content.replaceAll('project_handover_requests_to_user_id_fkey', 'project_handovers_candidate_id_fkey');

  // Replace legacy aliases and table names in select strings
  content = content.replaceAll('gonderi:gonderiler', 'post:posts');
  content = content.replaceAll('gonderiler(', 'posts(');
  content = content.replaceAll('projeler(', 'projects(');
  content = content.replaceAll('proje_guncellemeler(', 'project_updates(');
  content = content.replaceAll('takipci_id', 'follower_id');

  // Column renames in queries
  content = content.replaceAll('fakulte,', 'faculty,');
  content = content.replaceAll('fakulte)', 'faculty)');

  if (content !== original) {
    fs.writeFileSync(filePath, content, 'utf-8');
    updatedCount++;
    console.log(`Fixed PostgREST queries in: ${path.relative(process.cwd(), filePath)}`);
  }
}

console.log(`Global PostgREST query fix completed! Total files modified: ${updatedCount}`);
