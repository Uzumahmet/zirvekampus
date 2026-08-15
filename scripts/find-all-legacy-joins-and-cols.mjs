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

const replacements = [
  // FK & Table join replacements in select strings
  [/\bauthor:kullanicilar!/g, 'author:users!'],
  [/\bcreator:kullanicilar!/g, 'creator:users!'],
  [/\buser:kullanicilar!/g, 'user:users!'],
  [/\bkullanicilar!/g, 'users!'],
  [/\bmakaleler!/g, 'articles!'],
  [/\bprojeler!/g, 'projects!'],
  [/\bgonderiler!/g, 'posts!'],
  [/\bforum_basliklari!/g, 'forum_threads!'],
  [/\bkonular!/g, 'topics!'],
  [/\bmakaleler_author_id_fkey\b/g, 'articles_author_id_fkey'],
  [/\bprojeler_author_id_fkey\b/g, 'projects_author_id_fkey'],
  [/\bgonderiler_author_id_fkey\b/g, 'posts_author_id_fkey'],
  [/\bforum_basliklari_author_id_fkey\b/g, 'forum_threads_author_id_fkey'],
  
  // Legacy column names in join queries or DB calls
  [/saved_articles\s*\([^)]*?\bmakale_id\b/g, (m) => m.replace('makale_id', 'article_id')],
  [/saved_forum_threads\s*\([^)]*?\bforum_id\b/g, (m) => m.replace('forum_id', 'topic_id')],
  [/\barticles\s*\(\s*makale_id\b/g, 'articles(article_id'],
  [/\barticles:\s*makaleler\b/g, 'articles:articles'],
  [/\bforum:\s*forum_basliklari\b/g, 'forum:forum_threads'],
  [/\btopics:\s*konular\b/g, 'topics:topics'],
];

let changedCount = 0;

for (const filePath of srcFiles) {
  let content = fs.readFileSync(filePath, 'utf-8');
  let original = content;

  // Direct string replacements for PostgREST joins
  content = content.replace(/kullanicilar\b/g, (match, offset, str) => {
    // Only replace if part of a PostgREST query string like 'kullanicilar' or 'kullanicilar!...'
    const prev = str.substring(Math.max(0, offset - 20), offset);
    if (prev.includes('.select(') || prev.includes('.from(') || prev.includes(':kullanicilar') || prev.includes('!kullanicilar')) {
      return 'users';
    }
    return match;
  });

  content = content.replace(/makaleler\b/g, (match, offset, str) => {
    const prev = str.substring(Math.max(0, offset - 20), offset);
    if (prev.includes('.select(') || prev.includes('.from(') || prev.includes(':makaleler') || prev.includes('!makaleler')) {
      return 'articles';
    }
    return match;
  });

  content = content.replace(/forum_basliklari\b/g, (match, offset, str) => {
    const prev = str.substring(Math.max(0, offset - 20), offset);
    if (prev.includes('.select(') || prev.includes('.from(') || prev.includes(':forum_basliklari') || prev.includes('!forum_basliklari')) {
      return 'forum_threads';
    }
    return match;
  });

  content = content.replace(/konular\b/g, (match, offset, str) => {
    const prev = str.substring(Math.max(0, offset - 20), offset);
    if (prev.includes('.select(') || prev.includes('.from(') || prev.includes(':konular') || prev.includes('!konular')) {
      return 'topics';
    }
    return match;
  });

  // Check specific column names
  content = content.replace(/eq\(['"]makale_id['"]/g, "eq('article_id'");
  content = content.replace(/eq\(['"]forum_id['"]/g, "eq('topic_id'");
  content = content.replace(/eq\(['"]gonderi_id['"]/g, "eq('post_id'");
  content = content.replace(/eq\(['"]proje_id['"]/g, "eq('project_id'");
  content = content.replace(/eq\(['"]yazar_id['"]/g, "eq('author_id'");
  content = content.replace(/eq\(['"]kullanici_id['"]/g, "eq('user_id'");

  content = content.replace(/select\(['"](.*?)['"]\)/g, (full, query) => {
    let q = query;
    q = q.replace(/kullanicilar!/g, 'users!');
    q = q.replace(/kullanicilar\(/g, 'users(');
    q = q.replace(/makaleler!/g, 'articles!');
    q = q.replace(/makaleler\(/g, 'articles(');
    q = q.replace(/projeler!/g, 'projects!');
    q = q.replace(/projeler\(/g, 'projects(');
    q = q.replace(/gonderiler!/g, 'posts!');
    q = q.replace(/gonderiler\(/g, 'posts(');
    q = q.replace(/forum_basliklari!/g, 'forum_threads!');
    q = q.replace(/forum_basliklari\(/g, 'forum_threads(');
    q = q.replace(/konular!/g, 'topics!');
    q = q.replace(/konular\(/g, 'topics(');
    q = q.replace(/makale_id/g, 'article_id');
    q = q.replace(/forum_id/g, 'topic_id');
    q = q.replace(/gonderi_id/g, 'post_id');
    q = q.replace(/proje_id/g, 'project_id');
    return `select('${q}')`;
  });

  if (content !== original) {
    fs.writeFileSync(filePath, content, 'utf-8');
    changedCount++;
    console.log(`Updated legacy joins/cols in ${path.relative(process.cwd(), filePath)}`);
  }
}

console.log(`Finished! Total files updated: ${changedCount}`);
