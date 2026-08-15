/**
 * FFmpeg HLS Converter Script for Ideora Kampüs Spot Videos
 * 
 * Kullanımı:
 * node scripts/convert-to-hls.js <girdi_video_yolu> <cikti_klasor_yolu>
 * 
 * Örnek:
 * node scripts/convert-to-hls.js ./input.mp4 ./output_hls
 */

const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');

const inputFile = process.argv[2];
const outputFolder = process.argv[3] || './hls_output';

if (!inputFile) {
  console.error('Lütfen bir video dosyası belirtin!');
  console.log('Kullanım: node scripts/convert-to-hls.js <input.mp4> [output_dir]');
  process.exit(1);
}

if (!fs.existsSync(outputFolder)) {
  fs.mkdirSync(outputFolder, { recursive: true });
}

console.log(`🎬 Video HLS formatına dönüştürülüyor: ${inputFile}`);
console.log(`📁 Çıktı Klasörü: ${outputFolder}`);

// 360p ve 720p çözünürlüklerinde 2 saniyelik HLS segmentleri oluşturan FFmpeg komutu
const command = `ffmpeg -i "${inputFile}" \
  -filter_complex "[0:v]split=2[v1][v2]; [v1]scale=w=480:h=854[v1out]; [v2]scale=w=720:h=1280[v2out]" \
  -map "[v1out]" -c:v:0 libx264 -b:v:0 800k -maxrate:v:0 856k -bufsize:v:0 1200k \
  -map "[v2out]" -c:v:1 libx264 -b:v:1 1400k -maxrate:v:1 1498k -bufsize:v:1 2100k \
  -map a:0? -c:a:0 aac -b:a:0 96k \
  -map a:0? -c:a:1 aac -b:a:1 128k \
  -f hls \
  -hls_time 2 \
  -hls_playlist_type vod \
  -hls_flags independent_segments \
  -hls_segment_filename "${outputFolder}/segment_%v_%03d.ts" \
  -master_pl_name master.m3u8 \
  -var_stream_map "v:0,a:0 v:1,a:1" \
  "${outputFolder}/stream_%v.m3u8"`;

exec(command, (error, stdout, stderr) => {
  if (error) {
    console.error('❌ FFmpeg Dönüştürme Hatası:', error.message);
    return;
  }
  console.log('✅ HLS Dönüştürme Başarıyla Tamamlandı!');
  console.log(`🎉 Master Playlist Yolu: ${path.join(outputFolder, 'master.m3u8')}`);
  console.log('Cloudflare R2 bucket dizinine yüklenmeye hazır.');
});
