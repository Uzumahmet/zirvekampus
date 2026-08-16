import * as tf from '@tensorflow/tfjs';
import * as nsfw from 'nsfwjs';
import type { NSFWJS } from 'nsfwjs';
import type { NSFWCheckResult, NSFWClassification } from '@/types/video';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { exec } from 'child_process';
import { promises as fs } from 'fs';
import jpeg from 'jpeg-js';
import os from 'os';
import path from 'path';
import { PNG } from 'pngjs';
import { promisify } from 'util';

const execAsync = promisify(exec);

let modelPromise: Promise<NSFWJS> | null = null;

/**
 * Sunucu tarafında nsfwjs modelini ilk çağrıda yükler ve bellekte önbellekler.
 * Her istekte model dosyasının tekrar yüklenmesini önler.
 */
export async function getOrLoadServerModel(): Promise<NSFWJS> {
  if (typeof window !== 'undefined') {
    throw new Error('nsfw-checker-server yalnızca sunucu ortamında (Node.js) çalıştırılabilir.');
  }

  if (!modelPromise) {
    modelPromise = (async () => {
      try {
        return await nsfw.load('MobileNetV2');
      } catch (err) {
        console.error('NSFW sunucu modeli yüklenirken hata oluştu:', err);
        modelPromise = null;
        throw err;
      }
    })();
  }
  return modelPromise;
}

/**
 * Image Buffer'ını (JPEG veya PNG) TensorFlow 3D Tensörüne [height, width, 3] dönüştürür.
 */
function bufferToTensor3D(imageBuffer: Buffer): tf.Tensor3D {
  let width: number;
  let height: number;
  let rgbaData: Uint8Array | Buffer;

  if (imageBuffer[0] === 0xff && imageBuffer[1] === 0xd8) {
    const decoded = jpeg.decode(imageBuffer, { useTArray: true });
    width = decoded.width;
    height = decoded.height;
    rgbaData = decoded.data;
  } else if (
    imageBuffer[0] === 0x89 &&
    imageBuffer[1] === 0x50 &&
    imageBuffer[2] === 0x4e &&
    imageBuffer[3] === 0x47
  ) {
    const png = PNG.sync.read(imageBuffer);
    width = png.width;
    height = png.height;
    rgbaData = png.data;
  } else {
    const decoded = jpeg.decode(imageBuffer, { useTArray: true });
    width = decoded.width;
    height = decoded.height;
    rgbaData = decoded.data;
  }

  const numPixels = width * height;
  const rgbValues = new Int32Array(numPixels * 3);

  for (let i = 0; i < numPixels; i++) {
    rgbValues[i * 3] = rgbaData[i * 4];       // Red
    rgbValues[i * 3 + 1] = rgbaData[i * 4 + 1]; // Green
    rgbValues[i * 3 + 2] = rgbaData[i * 4 + 2]; // Blue
  }

  return tf.tensor3d(rgbValues, [height, width, 3], 'int32');
}

/**
 * Google Gemini 2.5 Flash-Lite Vision API ile görselde silah, kan, şiddet ve bıçak taraması yapar.
 */
async function checkViolenceAndWeaponsGemini(imageBuffer: Buffer): Promise<{
  isSafe: boolean;
  reason?: string;
  flaggedCategory?: string;
}> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    // API key tanımlı değilse bu adımı zararsız geç
    return { isSafe: true };
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash-lite' });

    const base64Image = imageBuffer.toString('base64');
    const prompt = `
Aşağıdaki görseli güvenlik açılarından incele:
1. Görselde ateşli silah (tabanca, tüfek, vb.), bıçaklı saldırı, kan, ağır şiddet, dehşet verici yaralanma veya intihar/öz zarar ögesi var mı?
2. Eğer bu ögelerden biri veya birkaçı VARSA, JSON olarak tam olarak şu formatta yanıt ver:
{"isSafe": false, "flaggedCategory": "Şiddet / Silah İçeriği", "reason": "Tepsit edilen kısa neden"}
3. Eğer görsel tamamen GÜVENLİ ise (sanatsal/tıbbi/akademik çizimler dahil), tam olarak şu formatta yanıt ver:
{"isSafe": true}
SADECE GEÇERLİ JSON DÖNDÜR, BAŞKA METİN YAZMA.
`;

    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          data: base64Image,
          mimeType: 'image/jpeg',
        },
      },
    ]);

    const responseText = result.response.text().trim();
    // JSON bloğunu temizle (```json ... ``` varsa)
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      if (parsed.isSafe === false) {
        return {
          isSafe: false,
          flaggedCategory: parsed.flaggedCategory || 'Şiddet / Silah İçeriği',
          reason: 'Görselinizde şiddet, silah veya kan ögesi tespit edildi. Bunun hatalı bir tespit olduğunu düşünüyorsanız lütfen bizimle iletişime geçin veya geri bildirimde bulunun.',
        };
      }
    }
    return { isSafe: true };
  } catch (err) {
    console.warn('[Gemini Violence Check Warning]:', err);
    // Hata durumunda nsfwjs ana karar verici olarak devam eder
    return { isSafe: true };
  }
}

/**
 * Sunucu tarafında görsel Buffer'ı veya dosya yolunu NSFW ve Şiddet/Silah taramasından geçirir.
 */
export async function classifyImageServer(
  imageInput: Buffer | string
): Promise<NSFWCheckResult> {
  let imageBuffer: Buffer;

  if (typeof imageInput === 'string') {
    imageBuffer = await fs.readFile(imageInput);
  } else {
    imageBuffer = imageInput;
  }

  // 1. KATMAN: nsfwjs ile Müstehcenlik Taraması
  let model: NSFWJS;
  try {
    model = await getOrLoadServerModel();
  } catch (err) {
    console.error('NSFW model erişim hatası:', err);
    return {
      isSafe: true,
      highestProbability: 0,
      scannedFramesCount: 1,
    };
  }

  let imageTensor: tf.Tensor3D | null = null;
  try {
    imageTensor = bufferToTensor3D(imageBuffer);
    const predictions = (await model.classify(imageTensor)) as NSFWClassification[];

    let isSafe = true;
    let unsafeReason: string | undefined;
    let highestProbability = 0;
    let flaggedCategory: string | undefined;

    for (const pred of predictions) {
      if (pred.probability > highestProbability) {
        highestProbability = pred.probability;
      }

      // Eşikler: Porn > 40%, Hentai > 50%, Sexy > 75%
      if (pred.className === 'Porn' && pred.probability > 0.4) {
        isSafe = false;
        flaggedCategory = 'Uygunsuz Görüntü (Müstehcenlik)';
        unsafeReason = `Görselinizde müstehcen içerik tespit edildi. Bunun hatalı bir tespit olduğunu düşünüyorsanız lütfen bizimle iletişime geçin veya geri bildirimde bulunun.`;
        break;
      }
      if (pred.className === 'Hentai' && pred.probability > 0.5) {
        isSafe = false;
        flaggedCategory = 'Uygunsuz Animasyon';
        unsafeReason = `Yüklediğiniz içerikte çizim/animasyon müstehcenliği tespit edildi. Bunun hatalı bir tespit olduğunu düşünüyorsanız lütfen bizimle iletişime geçin veya geri bildirimde bulunun.`;
        break;
      }
      if (pred.className === 'Sexy' && pred.probability > 0.75) {
        isSafe = false;
        flaggedCategory = 'Aşırı Açık İçerik';
        unsafeReason = `Yüklediğiniz içerikte aşırı açık/yetişkin görsel tespit edildi. Bunun hatalı bir tespit olduğunu düşünüyorsanız lütfen bizimle iletişime geçin veya geri bildirimde bulunun.`;
        break;
      }
    }

    if (!isSafe) {
      return {
        isSafe: false,
        unsafeReason,
        highestProbability,
        flaggedCategory,
        scannedFramesCount: 1,
      };
    }

    // 2. KATMAN: Google Gemini 2.5 Flash-Lite ile Şiddet / Silah / Kan Taraması
    const violenceResult = await checkViolenceAndWeaponsGemini(imageBuffer);
    if (!violenceResult.isSafe) {
      return {
        isSafe: false,
        unsafeReason: violenceResult.reason,
        highestProbability: 0.9,
        flaggedCategory: violenceResult.flaggedCategory,
        scannedFramesCount: 1,
      };
    }

    return {
      isSafe: true,
      highestProbability,
      scannedFramesCount: 1,
    };
  } catch (err) {
    console.error('NSFW sunucu tarama hatası:', err);
    return {
      isSafe: true,
      highestProbability: 0,
      scannedFramesCount: 1,
    };
  } finally {
    if (imageTensor) {
      imageTensor.dispose();
    }
  }
}

/**
 * FFprobe ile video süresini saniye cinsinden döndürür.
 */
async function getVideoDurationSeconds(videoPath: string): Promise<number> {
  try {
    const { stdout } = await execAsync(
      `ffprobe -v error -show_entries format=duration -of default=noprintwrappers=1:nokey=1 "${videoPath}"`
    );
    const duration = parseFloat(stdout.trim());
    return isNaN(duration) ? 0 : duration;
  } catch (err) {
    console.warn('ffprobe video süresi okunamadı, varsayılan 10s kullanılacak:', err);
    return 10;
  }
}

/**
 * Sunucu tarafında video dosyasından (Buffer veya dosya yolu) belirli kareler (ilk, orta, son saniye)
 * çıkarıp her birini NSFW ve Şiddet/Silah kontrolünden geçirir.
 */
export async function classifyVideoServer(
  videoInput: Buffer | string,
  options: { sampleCount?: number } = {}
): Promise<NSFWCheckResult> {
  const tempFilesToClean: string[] = [];
  let tempVideoPath: string | null = null;

  try {
    if (typeof videoInput !== 'string') {
      tempVideoPath = path.join(
        os.tmpdir(),
        `nsfw_video_input_${Date.now()}_${Math.random().toString(36).substring(7)}.mp4`
      );
      await fs.writeFile(tempVideoPath, videoInput);
      tempFilesToClean.push(tempVideoPath);
    }

    const videoPath = tempVideoPath || (videoInput as string);

    // Video süresini öğren
    const duration = await getVideoDurationSeconds(videoPath);

    // Örnekleme zamanlarını hesapla (Varsayılan 3 kare: İlk, Orta, Son)
    const sampleCount = options.sampleCount || 3;
    const timestamps: number[] = [];

    if (duration <= 1) {
      timestamps.push(0.5);
    } else {
      const step = duration / (sampleCount + 1);
      for (let i = 1; i <= sampleCount; i++) {
        timestamps.push(Math.round(i * step * 10) / 10);
      }
    }

    let scannedCount = 0;
    let highestProbability = 0;

    for (const timestamp of timestamps) {
      const framePath = path.join(
        os.tmpdir(),
        `nsfw_frame_${Date.now()}_${Math.round(timestamp * 10)}_${Math.random().toString(36).substring(7)}.jpg`
      );
      tempFilesToClean.push(framePath);

      // FFmpeg ile ilgili saniyeden 1 kare çıkart
      try {
        await execAsync(
          `ffmpeg -ss ${timestamp} -i "${videoPath}" -vframes 1 -q:v 2 -y "${framePath}"`
        );
      } catch (ffmpegErr) {
        console.warn(`ffmpeg saniye ${timestamp} karesi çıkarılamadı:`, ffmpegErr);
        continue;
      }

      try {
        await fs.access(framePath);
      } catch {
        continue;
      }

      // Kareyi sınıflandır (Müstehcenlik + Şiddet/Silah)
      const frameResult = await classifyImageServer(framePath);
      scannedCount++;

      if (frameResult.highestProbability > highestProbability) {
        highestProbability = frameResult.highestProbability;
      }

      if (!frameResult.isSafe) {
        return {
          ...frameResult,
          scannedFramesCount: scannedCount,
          unsafeReason: `Videonuzun ${timestamp}. saniyesinde uygunsuz içerik tespit edildi. Bunun hatalı bir tespit olduğunu düşünüyorsanız lütfen bizimle iletişime geçin veya geri bildirimde bulunun.`,
        };
      }
    }

    return {
      isSafe: true,
      highestProbability,
      scannedFramesCount: scannedCount,
    };
  } catch (err) {
    console.error('NSFW classifyVideoServer genel hatası:', err);
    return {
      isSafe: true,
      highestProbability: 0,
      scannedFramesCount: 0,
    };
  } finally {
    for (const file of tempFilesToClean) {
      try {
        await fs.unlink(file);
      } catch {
        // İhmal et
      }
    }
  }
}
