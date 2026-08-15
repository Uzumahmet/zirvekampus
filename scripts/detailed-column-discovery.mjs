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

const inventory = {};

// Regex to capture table name and surrounding query chain
const fromRegex = /\.from\(['"]([a-zA-Z0-9_]+)['"]\)/g;

for (const file of files) {
  const content = fs.readFileSync(file, 'utf-8');
  const relPath = path.relative(process.cwd(), file).replace(/\\/g, '/');

  let match;
  while ((match = fromRegex.exec(content)) !== null) {
    const tableName = match[1];
    if (!inventory[tableName]) {
      inventory[tableName] = {
        files: new Set(),
        selects: new Set(),
        inserts: new Set(),
        updates: new Set(),
        eqs: new Set(),
        orders: new Set(),
        columns: new Set()
      };
    }
    inventory[tableName].files.add(relPath);

    // Look ahead 500 chars for method calls
    const chain = content.substring(match.index, match.index + 500);

    // Select
    const selectMatches = chain.matchAll(/\.select\(\s*[`'"]([\s\S]*?)[`'"]\s*\)/g);
    for (const sm of selectMatches) {
      inventory[tableName].selects.add(sm[1].trim());
      // Extract simple column names from select string
      sm[1].split(/[\n,]/).forEach(col => {
        const cleanCol = col.trim().split(':')[0].split('!')[0].trim();
        if (cleanCol && !cleanCol.includes('(') && !cleanCol.includes('*') && cleanCol.length < 40) {
          inventory[tableName].columns.add(cleanCol);
        }
      });
    }

    // Insert
    const insertMatches = chain.matchAll(/\.insert\(\s*\{([\s\S]*?)\}\s*\)/g);
    for (const im of insertMatches) {
      im[1].split(',').forEach(line => {
        const parts = line.split(':');
        if (parts.length > 1) {
          const colName = parts[0].trim();
          if (colName && !colName.startsWith('//') && /^[a-zA-Z0-9_]+$/.test(colName)) {
            inventory[tableName].inserts.add(colName);
            inventory[tableName].columns.add(colName);
          }
        }
      });
    }

    // Update
    const updateMatches = chain.matchAll(/\.update\(\s*\{([\s\S]*?)\}\s*\)/g);
    for (const um of updateMatches) {
      um[1].split(',').forEach(line => {
        const parts = line.split(':');
        if (parts.length > 1) {
          const colName = parts[0].trim();
          if (colName && !colName.startsWith('//') && /^[a-zA-Z0-9_]+$/.test(colName)) {
            inventory[tableName].updates.add(colName);
            inventory[tableName].columns.add(colName);
          }
        }
      });
    }

    // Eq
    const eqMatches = chain.matchAll(/\.eq\(\s*['"]([a-zA-Z0-9_]+)['"]/g);
    for (const em of eqMatches) {
      inventory[tableName].eqs.add(em[1]);
      inventory[tableName].columns.add(em[1]);
    }

    // In
    const inMatches = chain.matchAll(/\.in\(\s*['"]([a-zA-Z0-9_]+)['"]/g);
    for (const im of inMatches) {
      inventory[tableName].columns.add(im[1]);
    }

    // Order
    const orderMatches = chain.matchAll(/\.order\(\s*['"]([a-zA-Z0-9_]+)['"]/g);
    for (const om of orderMatches) {
      inventory[tableName].orders.add(om[1]);
      inventory[tableName].columns.add(om[1]);
    }
  }
}

// Convert sets to arrays
const formatted = {};
for (const [table, data] of Object.entries(inventory)) {
  formatted[table] = {
    files: Array.from(data.files),
    columns: Array.from(data.columns).sort(),
    selects: Array.from(data.selects),
    inserts: Array.from(data.inserts),
    updates: Array.from(data.updates),
    eqs: Array.from(data.eqs),
    orders: Array.from(data.orders)
  };
}

fs.writeFileSync(path.join(process.cwd(), 'scripts', 'discovery-output.json'), JSON.stringify(formatted, null, 2));
console.log('Discovery output saved to scripts/discovery-output.json');
