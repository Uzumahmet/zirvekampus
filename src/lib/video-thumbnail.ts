/**
 * Generates a static JPEG thumbnail (Blob / File) from a video File or URL.
 * 
 * @param videoSource File or Blob URL string of the video
 * @param seekTimeInSeconds Time in seconds to capture (default: 0.75s to avoid initial black frames)
 * @returns Promise with generated Blob, File, and local object URL
 */
export async function generateVideoThumbnail(
  videoSource: File | string,
  seekTimeInSeconds = 0.75
): Promise<{ blob: Blob; file: File; thumbnailUrl: string }> {
  return new Promise((resolve, reject) => {
    let videoUrl = '';
    let isCreatedUrl = false;

    if (typeof videoSource === 'string') {
      videoUrl = videoSource;
    } else {
      videoUrl = URL.createObjectURL(videoSource);
      isCreatedUrl = true;
    }

    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.crossOrigin = 'anonymous';
    video.preload = 'metadata';

    const cleanup = () => {
      video.removeAttribute('src');
      video.load();
      if (isCreatedUrl) {
        URL.revokeObjectURL(videoUrl);
      }
    };

    video.onloadedmetadata = () => {
      // Choose target time; ensure it does not exceed video duration
      let targetTime = seekTimeInSeconds;
      if (video.duration && video.duration > 0) {
        if (video.duration <= targetTime) {
          targetTime = video.duration / 2;
        }
      }
      video.currentTime = targetTime;
    };

    video.onseeked = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 360;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          cleanup();
          reject(new Error('Canvas 2D context could not be created'));
          return;
        }

        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        canvas.toBlob(
          (blob) => {
            cleanup();
            if (!blob) {
              reject(new Error('Failed to generate thumbnail blob from canvas'));
              return;
            }

            const fileName = `thumb_${Date.now()}.jpg`;
            const file = new File([blob], fileName, { type: 'image/jpeg' });
            const thumbnailUrl = URL.createObjectURL(blob);

            resolve({ blob, file, thumbnailUrl });
          },
          'image/jpeg',
          0.85
        );
      } catch (err) {
        cleanup();
        reject(err);
      }
    };

    video.onerror = (_e) => {
      cleanup();
      reject(new Error('Error loading video for thumbnail generation'));
    };

    video.src = videoUrl;
  });
}
