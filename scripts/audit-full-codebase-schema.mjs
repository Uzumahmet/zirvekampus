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
const fromCalls = new Map();

for (const filePath of srcFiles) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const matches = content.matchAll(/\.from\(['"]([a-zA-Z0-9_]+)['"]\)/g);
  for (const match of matches) {
    const tableName = match[1];
    if (!fromCalls.has(tableName)) {
      fromCalls.set(tableName, []);
    }
    fromCalls.get(tableName).push(path.relative(process.cwd(), filePath));
  }
}

console.log('--- ALL TABLES USED IN SRC ---');
for (const [table, files] of fromCalls.entries()) {
  console.log(`${table} (${files.length} references)`);
}
