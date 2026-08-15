const fs = require('fs');

const files = [
  'src/app/(auth)/giris-yap/page.tsx',
  'src/app/(auth)/kayit-ol/page.tsx',
  'src/app/(auth)/sifre-sifirla/page.tsx',
  'src/app/(auth)/layout.tsx',
  'src/components/layout/navbar.tsx',
  'src/components/layout/footer.tsx',
  'src/components/layout/sidebar-right.tsx'
];

for (const file of files) {
  if (!fs.existsSync(file)) {
    console.log('File not found:', file);
    continue;
  }
  
  let content = fs.readFileSync(file, 'utf8');

  // Text replacements
  content = content.replace(/Zirve Kampüs'teki/g, "ideora'daki");
  content = content.replace(/Zirve Kampüs'te/g, "ideora'da");
  content = content.replace(/Zirve Kampüs'ün/g, "ideora'nın");
  content = content.replace(/Zirve Kampüs'ü/g, "ideora'yı");
  content = content.replace(/Zirve Kampüs'/g, "ideora'");
  content = content.replace(/Zirve Kampüs/g, 'ideora');
  content = content.replace(/ZirveKampüs/g, 'ideora');

  // Edge cases in HTML where Zirve and Kampüs are split
  content = content.replace(/Zirve\s*<span[^>]*>\s*Kampüs\s*<\/span>/g, 'ideora');
  content = content.replace(/Zirve\s*<span[^>]*>Kampüs<\/span>\s*<span[^>]*>\.<\/span>/g, 'ideora<span className="text-brand-primary">.</span>');

  // Color classes
  content = content.replace(/from-erciyes-red\b/g, 'from-brand-primary');
  content = content.replace(/to-erciyes-red\b/g, 'to-brand-primary');
  content = content.replace(/text-erciyes-red\b/g, 'text-brand-primary');
  content = content.replace(/bg-erciyes-red\b/g, 'bg-brand-primary');
  content = content.replace(/border-erciyes-red\b/g, 'border-brand-primary');
  content = content.replace(/ring-erciyes-red\b/g, 'ring-brand-primary');
  content = content.replace(/shadow-erciyes-red\b/g, 'shadow-brand-primary');
  content = content.replace(/text-erciyes-gold\b/g, 'text-brand-accent');
  content = content.replace(/bg-erciyes-gold\b/g, 'bg-brand-accent');
  content = content.replace(/border-erciyes-gold\b/g, 'border-brand-accent');
  
  content = content.replace(/erciyes-red-700/g, 'brand-primary-hover');
  content = content.replace(/erciyes-red/g, 'brand-primary');
  content = content.replace(/erciyes-gold/g, 'brand-accent');
  
  // Specific hover replacements
  content = content.replace(/hover:bg-red-700/g, 'hover:bg-brand-primary-hover');
  content = content.replace(/hover:bg-red-800/g, 'hover:bg-brand-primary-hover');
  
  content = content.replace(/to-red-700/g, 'to-brand-primary-hover');
  content = content.replace(/hover:from-red-600\s+hover:to-red-800/g, 'hover:from-brand-primary-hover hover:to-brand-primary-700');
  content = content.replace(/hover:from-red-600/g, 'hover:from-brand-primary-hover');
  content = content.replace(/hover:to-red-800/g, 'hover:to-brand-primary-700');
  
  // Custom for navbar
  if (file.endsWith('navbar.tsx')) {
    content = content.replace(/color: '#e8272a'/g, "color: '#2563EB'");
    content = content.replace(/to-red-650/g, 'to-brand-primary-600');
  }

  // A couple of manual fixups for string split tags like `Zirve<span className="text-erciyes-red">Kampüs</span>` which we changed the regex for, let's make sure it's caught
  // We already did `/Zirve\s*<span[^>]*>\s*Kampüs\s*<\/span>/g`
  // Wait, the ZirveKampüs. with dot in sifre-sifirla
  content = content.replace(/ZirveKampüs<span className="text-brand-primary">\.<\/span>/g, 'ideora<span className="text-brand-primary">.</span>');
  content = content.replace(/ideora<span className="text-brand-primary">\.<\/span>/g, 'ideora<span className="text-brand-primary">.</span>');

  fs.writeFileSync(file, content, 'utf8');
  console.log('Updated', file);
}
