import { createClient } from '@supabase/supabase-js';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import dotenv from 'dotenv';

// .env.local dosyasını yükle
dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const accountId = process.env.CLOUDFLARE_R2_ACCOUNT_ID;
const accessKeyId = process.env.CLOUDFLARE_R2_ACCESS_KEY_ID;
const secretAccessKey = process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY;
const bucketName = process.env.CLOUDFLARE_R2_BUCKET_NAME || 'ideora';
const publicUrlBase = (process.env.CLOUDFLARE_R2_PUBLIC_URL || 'https://pub-r2.ideora.com.tr').replace(/\/$/, '');

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ HATA: SUPABASE_URL veya SUPABASE_SERVICE_ROLE_KEY tanımlı değil.');
  process.exit(1);
}

if (!accountId || !accessKeyId || !secretAccessKey) {
  console.error('❌ HATA: Cloudflare R2 erişim bilgileri (.env.local) bulunamadı.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

const s3 = new S3Client({
  region: 'auto',
  endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId,
    secretAccessKey,
  },
});

/**
 * Verilen Firebase URL'sini indirir ve Cloudflare R2'ye yükler.
 * @param {string} url - Eski Firebase Storage URL'si
 * @param {string} folder - R2 üzerindeki hedef klasör ('article', 'avatars', 'covers', 'posts', 'clubs', 'projects')
 * @returns {Promise<string>} Yeni Cloudflare R2 URL'si
 */
async function migrateSingleUrl(url, folder) {
  if (!url || typeof url !== 'string' || !url.includes('firebasestorage.googleapis.com')) {
    return url;
  }

  try {
    console.log(`  └─ İndiriliyor: ${url.substring(0, 80)}...`);
    const res = await fetch(url);
    if (!res.ok) {
      console.warn(`     ⚠️ Görsel indirilemedi (HTTP ${res.status}): ${url}`);
      return url;
    }

    const contentType = res.headers.get('content-type') || 'image/png';
    const buffer = Buffer.from(await res.arrayBuffer());

    let ext = 'png';
    if (contentType.includes('jpeg') || contentType.includes('jpg')) ext = 'jpg';
    else if (contentType.includes('webp')) ext = 'webp';
    else if (contentType.includes('gif')) ext = 'gif';
    else if (contentType.includes('svg')) ext = 'svg';

    const fileKey = `${folder}/${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${ext}`;

    const command = new PutObjectCommand({
      Bucket: bucketName,
      Key: fileKey,
      Body: buffer,
      ContentType: contentType,
    });

    await s3.send(command);

    const newUrl = `${publicUrlBase}/${fileKey}`;
    console.log(`     ✅ R2'ye Taşındı -> ${newUrl}`);
    return newUrl;
  } catch (err) {
    console.error(`     ❌ Yükleme hatası (${url}):`, err.message);
    return url;
  }
}

async function startMigration() {
  console.log('🚀 Firebase Storage -> Cloudflare R2 Taşıma Scripti Başlatıldı...\n');

  let stats = {
    usersUpdated: 0,
    clubsUpdated: 0,
    articlesUpdated: 0,
    projectsUpdated: 0,
    postsUpdated: 0,
    totalImagesMoved: 0,
  };

  // 1. KULLANICI AVATARLARI (users table)
  console.log('📦 [1/5] Kullanıcı avatarları taranıyor...');
  const { data: users, error: usersErr } = await supabase
    .from('users')
    .select('id, avatar_url')
    .ilike('avatar_url', '%firebasestorage.googleapis.com%');

  if (usersErr) {
    console.error('Kullanıcılar çekilemedi:', usersErr.message);
  } else if (users && users.length > 0) {
    console.log(`  -> ${users.length} adet Firebase avatarlı kullanıcı bulundu.`);
    for (const u of users) {
      const newUrl = await migrateSingleUrl(u.avatar_url, 'avatars');
      if (newUrl !== u.avatar_url) {
        await supabase.from('users').update({ avatar_url: newUrl }).eq('id', u.id);
        stats.usersUpdated++;
        stats.totalImagesMoved++;
      }
    }
  } else {
    console.log('  -> Taşınacak kullanıcı avatarı bulunamadı.');
  }

  // 2. KULÜP LOGOLARI (clubs table)
  console.log('\n📦 [2/5] Kulüp logoları taranıyor...');
  const { data: clubs, error: clubsErr } = await supabase
    .from('clubs')
    .select('id, logo_url')
    .ilike('logo_url', '%firebasestorage.googleapis.com%');

  if (clubsErr) {
    console.error('Kulüpler çekilemedi:', clubsErr.message);
  } else if (clubs && clubs.length > 0) {
    console.log(`  -> ${clubs.length} adet Firebase logolu kulüp bulundu.`);
    for (const c of clubs) {
      const newUrl = await migrateSingleUrl(c.logo_url, 'clubs');
      if (newUrl !== c.logo_url) {
        await supabase.from('clubs').update({ logo_url: newUrl }).eq('id', c.id);
        stats.clubsUpdated++;
        stats.totalImagesMoved++;
      }
    }
  } else {
    console.log('  -> Taşınacak kulüp logosu bulunamadı.');
  }

  // 3. MAKALELER VE EDİTÖR İÇERİKLERİ (articles table)
  console.log('\n📦 [3/5] Makaleler ve kapak görselleri taranıyor...');
  const { data: articles, error: artErr } = await supabase
    .from('articles')
    .select('id, cover_image_url, content');

  if (artErr) {
    console.error('Makaleler çekilemedi:', artErr.message);
  } else if (articles && articles.length > 0) {
    for (const art of articles) {
      let isUpdated = false;
      let newCover = art.cover_image_url;
      let newContent = art.content;

      // Kapak resmi kontrolü
      if (art.cover_image_url && art.cover_image_url.includes('firebasestorage.googleapis.com')) {
        newCover = await migrateSingleUrl(art.cover_image_url, 'covers');
        if (newCover !== art.cover_image_url) {
          isUpdated = true;
          stats.totalImagesMoved++;
        }
      }

      // İçerik içi resimler kontrolü
      if (art.content && art.content.includes('firebasestorage.googleapis.com')) {
        const imgRegex = /https:\/\/firebasestorage\.googleapis\.com\/v0\/b\/[^"\s')]+/g;
        const matches = Array.from(new Set(art.content.match(imgRegex) || []));

        for (const matchUrl of matches) {
          const r2Url = await migrateSingleUrl(matchUrl, 'article');
          if (r2Url !== matchUrl) {
            newContent = newContent.replaceAll(matchUrl, r2Url);
            isUpdated = true;
            stats.totalImagesMoved++;
          }
        }
      }

      if (isUpdated) {
        await supabase.from('articles').update({
          cover_image_url: newCover,
          content: newContent,
        }).eq('id', art.id);
        stats.articlesUpdated++;
      }
    }
  } else {
    console.log('  -> Taşınacak makale bulunamadı.');
  }

  // 4. PROJELER (projects table)
  console.log('\n📦 [4/5] Proje görselleri ve kapakları taranıyor...');
  const { data: projects, error: projErr } = await supabase
    .from('projects')
    .select('id, cover_image_url, banner_image_url, image_urls');

  if (projErr) {
    console.error('Projeler çekilemedi:', projErr.message);
  } else if (projects && projects.length > 0) {
    for (const p of projects) {
      let isUpdated = false;
      let newCover = p.cover_image_url;
      let newBanner = p.banner_image_url;
      let newImages = p.image_urls ? [...p.image_urls] : [];

      if (p.cover_image_url?.includes('firebasestorage.googleapis.com')) {
        newCover = await migrateSingleUrl(p.cover_image_url, 'covers');
        if (newCover !== p.cover_image_url) { isUpdated = true; stats.totalImagesMoved++; }
      }

      if (p.banner_image_url?.includes('firebasestorage.googleapis.com')) {
        newBanner = await migrateSingleUrl(p.banner_image_url, 'projects');
        if (newBanner !== p.banner_image_url) { isUpdated = true; stats.totalImagesMoved++; }
      }

      if (Array.isArray(p.image_urls)) {
        for (let i = 0; i < newImages.length; i++) {
          if (newImages[i]?.includes('firebasestorage.googleapis.com')) {
            const r2Url = await migrateSingleUrl(newImages[i], 'projects');
            if (r2Url !== newImages[i]) {
              newImages[i] = r2Url;
              isUpdated = true;
              stats.totalImagesMoved++;
            }
          }
        }
      }

      if (isUpdated) {
        await supabase.from('projects').update({
          cover_image_url: newCover,
          banner_image_url: newBanner,
          image_urls: newImages,
        }).eq('id', p.id);
        stats.projectsUpdated++;
      }
    }
  } else {
    console.log('  -> Taşınacak proje görseli bulunamadı.');
  }


  // 5. GÖNDERİLER (posts table)
  console.log('\n📦 [5/5] Akış gönderi görselleri taranıyor...');
  const { data: posts, error: postsErr } = await supabase
    .from('posts')
    .select('id, media_urls');

  if (postsErr) {
    console.error('Gönderiler çekilemedi:', postsErr.message);
  } else if (posts && posts.length > 0) {
    for (const post of posts) {
      if (Array.isArray(post.media_urls) && post.media_urls.length > 0) {
        let isUpdated = false;
        const newMedias = [...post.media_urls];

        for (let i = 0; i < newMedias.length; i++) {
          if (typeof newMedias[i] === 'string' && newMedias[i].includes('firebasestorage.googleapis.com')) {
            const r2Url = await migrateSingleUrl(newMedias[i], 'posts');
            if (r2Url !== newMedias[i]) {
              newMedias[i] = r2Url;
              isUpdated = true;
              stats.totalImagesMoved++;
            }
          }
        }

        if (isUpdated) {
          await supabase.from('posts').update({ media_urls: newMedias }).eq('id', post.id);
          stats.postsUpdated++;
        }
      }
    }
  } else {
    console.log('  -> Taşınacak gönderi bulunamadı.');
  }

  console.log('\n🎉 TAŞIMA İŞLEMİ TAMAMLANDI!');
  console.log('--------------------------------------------------');
  console.log(` Toplam Taşınan Görsel Sayısı : ${stats.totalImagesMoved}`);
  console.log(` Güncellenen Kullanıcılar     : ${stats.usersUpdated}`);
  console.log(` Güncellenen Kulüpler         : ${stats.clubsUpdated}`);
  console.log(` Güncellenen Makaleler        : ${stats.articlesUpdated}`);
  console.log(` Güncellenen Projeler         : ${stats.projectsUpdated}`);
  console.log(` Güncellenen Gönderiler       : ${stats.postsUpdated}`);
  console.log('--------------------------------------------------\n');
}

startMigration().catch((err) => {
  console.error('❌ Kritik Script Hatası:', err);
});
