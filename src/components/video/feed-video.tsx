'use client';

import React, { useEffect, useRef, useState } from 'react';
import { videoFeedManager } from '@/lib/video-feed-manager';
import { formatVideoUrl } from '@/lib/utils';

interface FeedVideoProps extends React.VideoHTMLAttributes<HTMLVideoElement> {
  src: string;
}

export const FeedVideo: React.FC<FeedVideoProps> = ({ src, className, poster, ...props }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  const finalSrc = formatVideoUrl(src);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !finalSrc) return;

    const id = `feed-video-${Math.random().toString(36).substring(2, 9)}`;

    videoFeedManager.register(
      id,
      container,
      () => {
        const video = videoRef.current;
        if (video && video.paused) {
          const promise = video.play();
          if (promise !== undefined) {
            promise.catch(() => {
              // F5 yenilemesinde tarayıcı politikasını aşmak için DOM seviyesinde muted yaparak başlat
              video.muted = true;
              video.play().catch(() => {});
            });
          }
        }
      },
      () => {
        const video = videoRef.current;
        if (video && !video.paused) {
          video.pause();
        }
      },
      () => setIsLoaded(true),
      () => setIsLoaded(false)
    );

    return () => {
      videoFeedManager.unregister(id);
    };
  }, [finalSrc]);

  return (
    <div ref={containerRef} className={`relative overflow-hidden bg-black ${className}`}>
      <video
        ref={videoRef}
        src={finalSrc}
        poster={poster}
        controls
        controlsList="nodownload"
        disablePictureInPicture
        loop
        playsInline
        onContextMenu={(e) => e.preventDefault()}
        className="w-full h-full object-cover"
        {...props}
      />
      {!isLoaded && poster && (
        <img src={poster} alt="Video Önizleme" className="w-full h-full object-cover absolute inset-0 pointer-events-none" />
      )}
    </div>
  );
};
