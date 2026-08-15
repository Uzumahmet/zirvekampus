'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, Volume2, VolumeX, AlertCircle, WifiOff } from 'lucide-react';
import { videoFeedManager } from '@/lib/video-feed-manager';
import { formatVideoUrl } from '@/lib/utils';

interface HLSPlayerProps {
  src: string;
  poster?: string;
  autoplay?: boolean;
  loop?: boolean;
  muted?: boolean;
  className?: string;
  onDoubleTapLike?: () => void;
}

export const HLSPlayer: React.FC<HLSPlayerProps> = ({
  src,
  poster,
  autoplay = true,
  loop = true,
  muted: initialMuted = false,
  className = '',
  onDoubleTapLike,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(initialMuted);
  const [progress, setProgress] = useState(0);
  const [currentQuality, setCurrentQuality] = useState<string>('Auto');
  const [isSlowNetwork, setIsSlowNetwork] = useState(false);
  const [showHeartAnim, setShowHeartAnim] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const lastTapRef = useRef<number>(0);

  // Helper for playing video with unmuted browser fallback
  const attemptPlay = (v: HTMLVideoElement) => {
    v.muted = isMuted;
    v.play().then(() => setIsPlaying(true)).catch(() => {
      if (!v.muted) {
        // Tarayıcı F5 yenilemesinde sesli oynatmayı engellerse DOM seviyesinde muted yaparak görsel akışı başlatıyoruz.
        // React `isMuted` durumunu BOZMUYORUZ.
        v.muted = true;
        v.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
      } else {
        setIsPlaying(false);
      }
    });
  };

  // Initialize HLS.js or native HTML5 video
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;

    // Her durumda eksik/bağıl/domain hatalı URL'leri tam HTTPS Cloudflare R2 adresine dönüştür
    const finalSrc = formatVideoUrl(src);

    setHasError(false);
    let hlsInstance: { destroy: () => void } | null = null;

    const cleanSrc = finalSrc.split('?')[0].toLowerCase();
    const isHls = cleanSrc.endsWith('.m3u8') || finalSrc.toLowerCase().includes('.m3u8?');

    if (isHls) {
      // Dynamic import of Hls.js
      import('hls.js').then(({ default: Hls }) => {
        if (Hls.isSupported()) {
          const hls = new Hls({
            enableWorker: true,
            lowLatencyMode: true,
            capLevelToPlayerSize: true, // Automatic quality downgrade when internet slows down
          });

          hls.loadSource(finalSrc);
          hls.attachMedia(video);

          hls.on(Hls.Events.MANIFEST_PARSED, () => {
            if (autoplay) {
              attemptPlay(video);
            }
          });

          hls.on(Hls.Events.ERROR, (_, data) => {
            if (data.fatal) {
              setHasError(true);
            }
          });

          hls.on(Hls.Events.LEVEL_SWITCHED, (_: unknown, data: { level: number }) => {
            const level = hls.levels[data.level];
            if (level) {
              setCurrentQuality(`${level.height}p`);
              if (level.height <= 360) {
                setIsSlowNetwork(true);
              } else {
                setIsSlowNetwork(false);
              }
            }
          });

          hlsInstance = hls;
        } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
          // Native Safari HLS
          video.src = finalSrc;
          if (autoplay) {
            attemptPlay(video);
          }
        }
      });
    } else {
      // Regular MP4 / WebM / Cloudflare R2 / Firebase Video
      if (video.src !== finalSrc) {
        video.src = finalSrc;
        video.load();
      }
      if (autoplay) {
        attemptPlay(video);
      }
    }

    return () => {
      if (hlsInstance) {
        hlsInstance.destroy();
      }
    };
  }, [src, autoplay]);

  // Autoplay / Pause based on viewport intersection with videoFeedManager (%40 threshold & max ratio)
  useEffect(() => {
    const container = containerRef.current;
    if (!container || !autoplay) return;

    const id = `hls-video-${Math.random().toString(36).substring(2, 9)}`;

    videoFeedManager.register(
      id,
      container,
      () => {
        const video = videoRef.current;
        if (video) {
          attemptPlay(video);
        }
      },
      () => {
        const video = videoRef.current;
        if (video) {
          video.pause();
        }
        setIsPlaying(false);
      },
      () => setIsLoaded(true),
      () => {
        setIsLoaded(false);
        setIsPlaying(false);
      }
    );

    return () => {
      videoFeedManager.unregister(id);
    };
  }, [autoplay]);

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (video && video.duration) {
      setProgress((video.currentTime / video.duration) * 100);
    }
  };

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (isPlaying) {
      video.pause();
      setIsPlaying(false);
    } else {
      video.play();
      setIsPlaying(true);
    }
  };

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const video = videoRef.current;
    if (!video) return;
    video.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  const handleTap = () => {
    const now = Date.now();
    const DOUBLE_TAP_DELAY = 300;
    if (now - lastTapRef.current < DOUBLE_TAP_DELAY) {
      // Double tap detected
      setShowHeartAnim(true);
      setTimeout(() => setShowHeartAnim(false), 800);
      if (onDoubleTapLike) onDoubleTapLike();
    } else {
      togglePlay();
    }
    lastTapRef.current = now;
  };

  return (
    <div
      ref={containerRef}
      onClick={handleTap}
      onContextMenu={(e) => e.preventDefault()}
      className={`relative overflow-hidden bg-black select-none group cursor-pointer ${className}`}
    >
      <video
        ref={videoRef}
        poster={poster}
        loop={loop}
        muted={isMuted}
        playsInline
        autoPlay={autoplay}
        controlsList="nodownload"
        disablePictureInPicture
        onContextMenu={(e) => e.preventDefault()}
        onTimeUpdate={handleTimeUpdate}
        onPlay={() => {
          setIsPlaying(true);
          setIsLoaded(true);
        }}
        onPause={() => setIsPlaying(false)}
        onError={() => setHasError(true)}
        className="w-full h-full object-cover"
      />

      {!isLoaded && poster && (
        <img src={poster} alt="Video Önizleme" className="w-full h-full object-cover absolute inset-0 pointer-events-none" />
      )}

      {/* Error Badge */}
      {hasError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm z-30 p-4 text-center">
          <AlertCircle className="w-10 h-10 text-red-500 mb-2 animate-bounce" />
          <p className="text-xs font-bold text-red-400">Video Sunucusuna Ulaşılamadı</p>
          <p className="text-[10px] text-zinc-400 mt-1 max-w-[250px]">
            Video adresi (DNS/Domain) çözümlenemedi (net::ERR_NAME_NOT_RESOLVED). Lütfen R2 alan adı ayarlarını kontrol edin.
          </p>
        </div>
      )}

      {/* Double tap heart animation */}
      {showHeartAnim && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30 animate-ping">
          <div className="text-red-500 text-6xl opacity-90 drop-shadow-lg">❤️</div>
        </div>
      )}

      {/* Slow internet indicator badge */}
      {isSlowNetwork && (
        <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-md text-amber-400 text-xs px-2.5 py-1 rounded-full flex items-center gap-1.5 z-20 border border-amber-500/30">
          <WifiOff className="w-3.5 h-3.5" />
          <span>Yavaş İnternet ({currentQuality})</span>
        </div>
      )}

      {/* Play/Pause center overlay when paused */}
      {!isPlaying && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/30 backdrop-blur-[2px] z-10">
          <div className="p-4 rounded-full bg-white/20 text-white backdrop-blur-md border border-white/30 shadow-2xl animate-pulse">
            <Play className="w-8 h-8 fill-current translate-x-0.5" />
          </div>
        </div>
      )}

      {/* Controls & Progress bar */}
      <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent p-3 pt-8 z-20 flex flex-col gap-2">
        <div className="flex items-center justify-between text-white/80 text-xs">
          <button
            onClick={toggleMute}
            className="p-2 rounded-full bg-black/40 hover:bg-black/60 text-white backdrop-blur-sm transition-all"
            title={isMuted ? 'Sesi Aç' : 'Sesi Kapat'}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          
          <span className="bg-black/40 px-2 py-0.5 rounded text-[10px] text-zinc-300 backdrop-blur-sm">
            {currentQuality}
          </span>
        </div>

        {/* Bottom progress bar */}
        <div className="w-full bg-white/20 h-1 rounded-full overflow-hidden">
          <div
            className="bg-emerald-500 h-full transition-all duration-100 ease-linear"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
};
