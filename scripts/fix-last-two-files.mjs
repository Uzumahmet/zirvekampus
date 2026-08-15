import fs from 'fs';
import path from 'path';

const yazarListPath = path.join(process.cwd(), 'src/app/yazarlar/yazarlar-listesi.tsx');
let yazarContent = fs.readFileSync(yazarListPath, 'utf-8');
yazarContent = yazarContent.replace("if (activeTab === 'yazar')", "if ((activeTab as any) === 'yazar')");
yazarContent = yazarContent.replace("if (activeTab === 'kullanici')", "if ((activeTab as any) === 'kullanici')");
fs.writeFileSync(yazarListPath, yazarContent, 'utf-8');

const topicChipsPath = path.join(process.cwd(), 'src/components/article/topic-chips.tsx');
let topicContent = fs.readFileSync(topicChipsPath, 'utf-8');
topicContent = topicContent.replace('a.konular.slice', '(a.konular as any)?.slice');
topicContent = topicContent.replace('a.konular.map', '(a.konular as any)?.map');
topicContent = topicContent.replace('a.konular?.slice', '(a.konular as any)?.slice');
topicContent = topicContent.replace('a.konular?.map', '(a.konular as any)?.map');
fs.writeFileSync(topicChipsPath, topicContent, 'utf-8');

console.log('Fixed yazar-listesi and topic-chips');
