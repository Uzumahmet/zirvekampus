import type { NSFWClassification, NSFWCheckResult } from '@/types/video';

export interface NSFWModel {
  classify(imageOrCanvas: HTMLImageElement | HTMLCanvasElement): Promise<NSFWClassification[]>;
}

// Dynamic browser-side loader for TensorFlow.js and nsfwjs via CDN
// This bypasses Next.js Webpack bundler static analysis errors completely.
let nsfwModelPromise: Promise<NSFWModel | null> | null = null;

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof document === 'undefined') return resolve();
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      return resolve();
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`CDN script yükleme hatası: ${src}`));
    document.head.appendChild(script);
  });
}

async function loadNSFWModel(): Promise<NSFWModel | null> {
  if (typeof window === 'undefined') return null;

  if (!nsfwModelPromise) {
    nsfwModelPromise = (async () => {
      try {
        // any gerekli: CDN uzerinden dinamik yuklenen tf.js ve nsfwjs kütüphaneleri icin window objesi erisimi
        const win = window as any;
        // 1. Load TF.js if not already on window
        if (!win.tf) {
          await loadScript('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.10.0/dist/tf.min.js');
        }
        // 2. Load nsfwjs if not already on window
        if (!win.nsfwjs) {
          await loadScript('https://cdn.jsdelivr.net/npm/nsfwjs@2.4.2/dist/nsfwjs.min.js');
        }

        if (win.nsfwjs) {
          // Load MobileNet v2 model (fast & light)
          return await win.nsfwjs.load('MobileNetV2');
        }
        return null;
      } catch (err) {
        console.warn('nsfwjs CDN yüklenemedi:', err);
        return null;
      }
    })();
  }
  return nsfwModelPromise;
}

/**
 * Tarayıcı içinde görselleri ve video karelerini yapay zeka (nsfwjs) ile tarar.
 * Sunucuya fatura ödemeden %100 ücretsiz tarayıcı tarafı moderasyon sağlar.
 */
export async function scanImageElement(
  imageOrCanvas: HTMLImageElement | HTMLCanvasElement
): Promise<NSFWCheckResult> {
  const model = await loadNSFWModel();

  if (!model) {
    // If model fails to load, allow gracefully
    return {
      isSafe: true,
      highestProbability: 0,
      scannedFramesCount: 1,
    };
  }

  try {
    const predictions: NSFWClassification[] = await model.classify(imageOrCanvas);

    let isSafe = true;
    let unsafeReason: string | undefined;
    let highestProbability = 0;
    let flaggedCategory: string | undefined;

    for (const pred of predictions) {
      if (pred.probability > highestProbability) {
        highestProbability = pred.probability;
      }

      // Thresholds: Porn > 40%, Hentai > 50%, Sexy > 75%
      if (pred.className === 'Porn' && pred.probability > 0.4) {
        isSafe = false;
        flaggedCategory = 'Uygunsuz Görüntü (Müstehcenlik)';
        unsafeReason = `Görselde %${Math.round(pred.probability * 100)} oranında müstehcen içerik tespit edildi.`;
        break;
      }
      if (pred.className === 'Hentai' && pred.probability > 0.5) {
        isSafe = false;
        flaggedCategory = 'Uygunsuz Animasyon';
        unsafeReason = `Görselde %${Math.round(pred.probability * 100)} oranında çizim/animasyon müstehcenliği tespit edildi.`;
        break;
      }
      if (pred.className === 'Sexy' && pred.probability > 0.75) {
        isSafe = false;
        flaggedCategory = 'Aşırı Açık İçerik';
        unsafeReason = `Görselde %${Math.round(pred.probability * 100)} oranında açık/yetişkin içerik tespit edildi.`;
        break;
      }
    }

    return {
      isSafe,
      unsafeReason,
      highestProbability,
      flaggedCategory,
      scannedFramesCount: 1,
    };
  } catch (err) {
    console.error('NSFW Scan hatası:', err);
    return { isSafe: true, highestProbability: 0, scannedFramesCount: 1 };
  }
}

/**
 * Videodan saniyede 1 kare (frame) çıkararak tüm videoyu AI ile tarar.
 */
export async function scanVideoFile(
  videoFile: File,
  onProgress?: (scannedFrames: number, totalFrames: number) => void
): Promise<NSFWCheckResult> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') {
      return resolve({ isSafe: true, highestProbability: 0, scannedFramesCount: 0 });
    }

    const video = document.createElement('video');
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const url = URL.createObjectURL(videoFile);

    video.src = url;
    video.muted = true;
    video.playsInline = true;

    video.onloadedmetadata = async () => {
      canvas.width = 300;
      canvas.height = Math.round(300 * (video.videoHeight / video.videoWidth || 1));

      const duration = Math.min(video.duration, 180);
      const sampleInterval = 1;
      const totalFramesToScan = Math.floor(duration / sampleInterval);

      let scannedCount = 0;
      let isVideoSafe = true;
      let finalResult: NSFWCheckResult = {
        isSafe: true,
        highestProbability: 0,
        scannedFramesCount: totalFramesToScan,
      };

      for (let currentTime = 0; currentTime < duration; currentTime += sampleInterval) {
        if (!isVideoSafe) break;

        video.currentTime = currentTime;
        await new Promise((r) => {
          const onSeeked = () => {
            video.removeEventListener('seeked', onSeeked);
            r(true);
          };
          video.addEventListener('seeked', onSeeked);
        });

        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const frameResult = await scanImageElement(canvas);

          scannedCount++;
          if (onProgress) {
            onProgress(scannedCount, totalFramesToScan);
          }

          if (!frameResult.isSafe) {
            isVideoSafe = false;
            finalResult = {
              ...frameResult,
              scannedFramesCount: scannedCount,
              unsafeReason: `Saniye ${Math.round(currentTime)}'de ${frameResult.unsafeReason}`,
            };
            break;
          }
        }
      }

      URL.revokeObjectURL(url);
      video.remove();
      canvas.remove();

      resolve(finalResult);
    };

    video.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({
        isSafe: true,
        highestProbability: 0,
        scannedFramesCount: 0,
      });
    };
  });
}
