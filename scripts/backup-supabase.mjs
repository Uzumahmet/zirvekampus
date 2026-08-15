import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';

// Load environment variables from .env.local
const envFile = fs.readFileSync(path.join(process.cwd(), '.env.local'), 'utf-8');
const envVars = {};
envFile.split('\n').forEach(line => {
  const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
  if (match) {
    let value = match[2] || '';
    if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
    envVars[match[1]] = value;
  }
});

const SUPABASE_URL = envVars.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY = envVars.SUPABASE_SERVICE_ROLE_KEY || envVars.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('Supabase URL or Key missing in .env.local');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const tables = [
  'kullanicilar',
  'yazar_konulari',
  'yazar_takip',
  'yazar_begeni',
  'kaydedilen_makaleler',
  'makaleler',
  'konular',
  'makale_konulari',
  'makale_begeni',
  'kulupler',
  'kulup_uyeleri',
  'kulup_etkinlikleri',
  'kulup_projeleri',
  'kulup_duyurulari',
  'kulup_ekipleri',
  'kulup_basvurulari',
  'kulup_devir_talepleri',
  'kulup_raporlari',
  'projeler',
  'proje_begenileri',
  'proje_yorumlar',
  'proje_guncellemeleri',
  'proje_ekip_ilanlari',
  'proje_ekip_basvurulari',
  'proje_devir_talepleri',
  'forum_konulari',
  'forum_gonderileri',
  'forum_yorumlar',
  'forum_begeniler',
  'koleksiyonlar',
  'koleksiyon_ogeleri',
  'bildirimler',
  'kullanici_takip',
  'kullanici_engellemeleri',
  'sikayetler',
  'sistem_ayarlari',
  'yazar_basvurulari',
  'rate_limits'
];

async function backup() {
  console.log('Starting Supabase backup...');
  const backupData = {
    timestamp: new Date().toISOString(),
    project_url: SUPABASE_URL,
    tables: {}
  };

  for (const table of tables) {
    try {
      const { data, error, count } = await supabase
        .from(table)
        .select('*', { count: 'exact' });

      if (error) {
        console.warn(`Table [${table}] query warning/error:`, error.message);
        backupData.tables[table] = { status: 'error', error: error.message, data: [] };
      } else {
        console.log(`Table [${table}]: ${data ? data.length : 0} rows backed up.`);
        backupData.tables[table] = { status: 'success', count: data ? data.length : 0, data: data || [] };
      }
    } catch (err) {
      console.warn(`Failed to fetch table ${table}:`, err.message);
      backupData.tables[table] = { status: 'error', error: err.message, data: [] };
    }
  }

  const now = new Date();
  const dateStr = now.toISOString().replace(/[:.]/g, '-');
  const backupDir = path.join(process.cwd(), 'backups');
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }

  const jsonFilename = `backup_supabase_${dateStr}.json`;
  const jsonPath = path.join(backupDir, jsonFilename);
  fs.writeFileSync(jsonPath, JSON.stringify(backupData, null, 2), 'utf-8');
  console.log(`Saved JSON backup to: ${jsonPath}`);

  // Create SQL dump file format
  let sqlDump = `-- Supabase Data & Schema Backup\n-- Generated at: ${now.toISOString()}\n-- Project: ${SUPABASE_URL}\n\n`;
  for (const [tName, tObj] of Object.entries(backupData.tables)) {
    sqlDump += `-- Table: ${tName}\n`;
    if (tObj.status === 'success' && tObj.data.length > 0) {
      for (const row of tObj.data) {
        const keys = Object.keys(row).map(k => `"${k}"`).join(', ');
        const values = Object.values(row).map(v => {
          if (v === null) return 'NULL';
          if (typeof v === 'boolean' || typeof v === 'number') return v;
          if (typeof v === 'object') return `'${JSON.stringify(v).replace(/'/g, "''")}'`;
          return `'${String(v).replace(/'/g, "''")}'`;
        }).join(', ');
        sqlDump += `INSERT INTO "${tName}" (${keys}) VALUES (${values}) ON CONFLICT DO NOTHING;\n`;
      }
    } else {
      sqlDump += `-- No data or table not found\n`;
    }
    sqlDump += `\n`;
  }

  const sqlFilename = `backup_supabase_${dateStr}.sql`;
  const sqlPath = path.join(backupDir, sqlFilename);
  fs.writeFileSync(sqlPath, sqlDump, 'utf-8');
  console.log(`Saved SQL dump to: ${sqlPath}`);
}

backup().catch(err => {
  console.error('Backup failed:', err);
  process.exit(1);
});
