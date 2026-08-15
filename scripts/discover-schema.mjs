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

const tableUsage = {}; // table -> { files: Set, snippets: [] }

const fromRegex = /\.from\(['"]([a-zA-Z0-9_]+)['"]\)/g;

for (const file of files) {
  const content = fs.readFileSync(file, 'utf-8');
  const relPath = path.relative(process.cwd(), file).replace(/\\/g, '/');

  let match;
  while ((match = fromRegex.exec(content)) !== null) {
    const tableName = match[1];
    if (!tableUsage[tableName]) {
      tableUsage[tableName] = { files: new Set(), snippets: [] };
    }
    tableUsage[tableName].files.add(relPath);

    // Get surrounding lines (up to 10 lines after .from call)
    const index = match.index;
    const snippet = content.substring(index, index + 400);
    tableUsage[tableName].snippets.push({ file: relPath, snippet });
  }
}

console.log(`Found ${Object.keys(tableUsage).length} tables across ${files.length} files.`);
const result = {};
for (const [table, data] of Object.entries(tableUsage)) {
  result[table] = {
    fileCount: data.files.size,
    files: Array.from(data.files),
    snippetCount: data.snippets.length
  };
}

console.log(JSON.stringify(result, null, 2));
