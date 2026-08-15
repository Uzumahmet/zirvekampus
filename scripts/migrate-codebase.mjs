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

const srcDir = path.join(process.cwd(), 'src');
const files = getFiles(srcDir);

const replacements = [
  // Table names in .from('...')
  [/\.from\(['"]kullanicilar['"]\)/g, ".from('users')"],
  [/\.from\(['"]yazar_basvurulari['"]\)/g, ".from('author_applications')"],
  [/\.from\(['"]sikayetler['"]\)/g, ".from('reports')"],
  [/\.from\(['"]makaleler['"]\)/g, ".from('articles')"],
  [/\.from\(['"]projeler['"]\)/g, ".from('projects')"],
  [/\.from\(['"]gonderiler['"]\)/g, ".from('posts')"],
  [/\.from\(['"]proje_yorumlar['"]\)/g, ".from('project_comments')"],
  [/\.from\(['"]projeler_comments['"]\)/g, ".from('project_comments')"],
  [/\.from\(['"]gonderi_yorumlar['"]\)/g, ".from('post_comments')"],
  [/\.from\(['"]proje_guncelleme_yorumlar['"]\)/g, ".from('project_update_comments')"],
  [/\.from\(['"]proje_begeniler['"]\)/g, ".from('project_likes')"],
  [/\.from\(['"]projeler_likes['"]\)/g, ".from('project_likes')"],
  [/\.from\(['"]gonderi_begeniler['"]\)/g, ".from('post_likes')"],
  [/\.from\(['"]proje_guncelleme_begeniler['"]\)/g, ".from('project_update_likes')"],
  [/\.from\(['"]proje_guncellemeler['"]\)/g, ".from('project_updates')"],
  [/\.from\(['"]kaydedilen_projeler['"]\)/g, ".from('collection_items')"],
  [/\.from\(['"]kaydedilen_gonderiler['"]\)/g, ".from('saved_posts')"],
  [/\.from\(['"]kaydedilen_makaleler['"]\)/g, ".from('saved_articles')"],
  [/\.from\(['"]kaydedilen_forumlar['"]\)/g, ".from('saved_forum_threads')"],
  [/\.from\(['"]yazar_takip['"]\)/g, ".from('user_follows')"],
  [/\.from\(['"]yazar_begeni['"]\)/g, ".from('user_likes')"],
  [/\.from\(['"]yazar_konulari['"]\)/g, ".from('author_topics')"],
  [/\.from\(['"]makale_konulari['"]\)/g, ".from('article_topics')"],
  [/\.from\(['"]konular['"]\)/g, ".from('topics')"],
  [/\.from\(['"]makale_begeni['"]\)/g, ".from('article_likes')"],
  [/\.from\(['"]koleksiyonlar['"]\)/g, ".from('collections')"],
  [/\.from\(['"]koleksiyon_ogeleri['"]\)/g, ".from('collection_items')"],
  [/\.from\(['"]forum_basliklari['"]\)/g, ".from('forum_threads')"],
  [/\.from\(['"]forum_entryleri['"]\)/g, ".from('forum_entries')"],
  [/\.from\(['"]proje_ekip_ilanlari['"]\)/g, ".from('project_recruitment_listings')"],
  [/\.from\(['"]proje_ekip_basvurulari['"]\)/g, ".from('project_recruitment_applications')"],
  [/\.from\(['"]proje_devir_talepleri['"]\)/g, ".from('project_handovers')"],
  [/\.from\(['"]bildirim_okuma_durumu['"]\)/g, ".from('notification_read_statuses')"],

  // Joins & Foreign Key labels
  [/!projeler_author_id_fkey/g, '!projects_author_id_fkey'],
  [/!gonderiler_author_id_fkey/g, '!posts_author_id_fkey'],
  [/!proje_guncellemeler_author_id_fkey/g, '!project_updates_author_id_fkey'],
  [/!proje_guncelleme_yorumlar_author_id_fkey/g, '!project_update_comments_author_id_fkey'],
  [/!yazar_takip_takipci_id_fkey/g, '!user_follows_follower_id_fkey'],
  [/!yazar_begeni_kullanici_id_fkey/g, '!user_likes_user_id_fkey'],
  [/!sikayetler_reporter_id_fkey/g, '!reports_reporter_id_fkey'],

  // Column names in selects / queries
  [/fakulte_gizli/g, 'is_faculty_hidden'],
  [/deneyimler/g, 'experiences'],
  [/egitimler/g, 'educations'],
  [/sertifikalar/g, 'certifications'],
  [/diller/g, 'languages'],
  [/beceriler/g, 'skills'],
  [/sosyal_baglantilar/g, 'social_links'],
  [/allow_mentions/g, 'is_mention_allowed']
];

const changedFiles = [];

for (const file of files) {
  let content = fs.readFileSync(file, 'utf-8');
  const original = content;

  for (const [regex, replacement] of replacements) {
    content = content.replace(regex, replacement);
  }

  if (content !== original) {
    fs.writeFileSync(file, content, 'utf-8');
    const relPath = path.relative(process.cwd(), file).replace(/\\/g, '/');
    changedFiles.push(relPath);
  }
}

console.log(`Updated ${changedFiles.length} files across src/`);
fs.writeFileSync(path.join(process.cwd(), 'scripts', 'changed-files.json'), JSON.stringify(changedFiles, null, 2));
