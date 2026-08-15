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

const sqlContent = fs.readFileSync(path.join(process.cwd(), 'supabase', 'schema_full.sql'), 'utf-8');

// Parse CREATE TABLE in SQL
const sqlTables = new Map();
const tableBlocks = sqlContent.split(/CREATE TABLE IF NOT EXISTS\s+/i).slice(1);

for (const block of tableBlocks) {
  const tableNameMatch = block.match(/^([a-zA-Z0-9_]+)\s*\(/);
  if (!tableNameMatch) continue;
  const tableName = tableNameMatch[1];
  
  const insideParen = block.substring(block.indexOf('(') + 1, block.indexOf('\n);'));
  const lines = insideParen.split('\n');
  const cols = new Set();
  
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('--') || trimmed.startsWith('PRIMARY KEY') || trimmed.startsWith('FOREIGN KEY') || trimmed.startsWith('UNIQUE') || trimmed.startsWith('CONSTRAINT')) continue;
    const colMatch = trimmed.match(/^([a-zA-Z0-9_]+)\s+/);
    if (colMatch) {
      cols.add(colMatch[1]);
    }
  }
  sqlTables.set(tableName, cols);
}

console.log('Parsed SQL Tables:', Array.from(sqlTables.keys()));

// Now scan src files for table queries and extract column references
const srcFiles = walkDir(path.join(process.cwd(), 'src'));
const missingInSql = [];
const suspiciousColumns = [];

// Legacy Turkish patterns to check
const legacyTurkishColPatterns = [
  'kullanici', 'makale', 'gonderi', 'proje', 'begen', 'yorum', 'baslik', 'entry',
  'sikayet', 'konu', 'etiket', 'koleksiyon', 'yazar', 'resim', 'olusturuma', 'guncelleme'
];

for (const filePath of srcFiles) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const relPath = path.relative(process.cwd(), filePath);
  
  // Find all .from('table')
  const fromRegex = /\.from\(['"]([a-zA-Z0-9_]+)['"]\)/g;
  let match;
  while ((match = fromRegex.exec(content)) !== null) {
    const table = match[1];
    if (!sqlTables.has(table)) {
      missingInSql.push({ table, file: relPath, reason: 'TABLE_MISSING_IN_SQL' });
      continue;
    }
    
    // Grab snippet around this query (next 500 chars)
    const snippet = content.substring(match.index, match.index + 500);
    
    // Extract column references in select, insert, update, eq, order
    const selectMatch = snippet.match(/\.select\(['"`](.*?)['"`]\)/s);
    if (selectMatch) {
      const selectStr = selectMatch[1];
      const tokens = selectStr.split(/[\s,()!:]+/);
      for (let t of tokens) {
        t = t.trim();
        if (!t || t === '*' || t.includes('.') || t.startsWith('count') || t.startsWith('exact')) continue;
        if (!sqlTables.get(table).has(t)) {
          missingInSql.push({ table, column: t, file: relPath, query: 'select' });
        }
      }
    }
    
    // Extract insert/update object keys
    const insertMatch = snippet.match(/\.(insert|update)\(\s*\{([\s\S]*?)\}\s*\)/);
    if (insertMatch) {
      const body = insertMatch[2];
      const keys = body.matchAll(/([a-zA-Z0-9_]+)\s*:/g);
      for (const k of keys) {
        const col = k[1];
        if (!sqlTables.get(table).has(col)) {
          missingInSql.push({ table, column: col, file: relPath, query: insertMatch[1] });
        }
      }
    }
  }
}

console.log('--- AUDIT RESULTS ---');
console.log('Total issues found:', missingInSql.length);
for (const issue of missingInSql) {
  console.log(issue);
}
