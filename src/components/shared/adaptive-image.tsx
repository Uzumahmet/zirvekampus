'use client';

import React, { useEffect, useState } from 'react';
import Image, { ImageProps } from 'next/image';

interface AdaptiveImageProps extends Omit<ImageProps, 'src'> {
  src: string;
  lowResSrc?: string;
  alt: string;
}

export const AdaptiveImage: React.FC<AdaptiveImageProps> = ({
  src,
  lowResSrc,
  alt,
  className = '',
  quality,
  ...props
}) => {
  const [effectiveQuality, setEffectiveQuality] = useState<number>(quality ? Number(quality) : 75);
  const [currentSrc, setCurrentSrc] = useState<string>(src);
  const [isSlowConnection, setIsSlowConnection] = useState<boolean>(false);

  useEffect(() => {
    // Network Information API ile anlık internet hızını ölç (2g/3g veya save-data modlarında kaliteyi otomatik düşür)
    if (typeof window !== 'undefined' && 'connection' in navigator) {
      const conn = (navigator as unknown as { connection?: { effectiveType?: string; saveData?: boolean } }).connection;
      if (conn) {
        const type = conn.effectiveType;
        const saveData = conn.saveData;

        if (saveData || type === 'slow-2g' || type === '2g' || type === '3g') {
          setIsSlowConnection(true);
          setEffectiveQuality(45); // Yavaş internette kaliteyi %45'e düşürerek 3x hızlı yükleme sağla
          if (lowResSrc) {
            setCurrentSrc(lowResSrc);
          }
        } else {
          setIsSlowConnection(false);
          setEffectiveQuality(quality ? Number(quality) : 75);
          setCurrentSrc(src);
        }
      }
    } else {
      setCurrentSrc(src);
    }
  }, [src, lowResSrc, quality]);

  return (
    <div className={`relative w-full h-full ${isSlowConnection ? 'data-slow-net' : ''}`}>
      <Image
        src={currentSrc}
        alt={alt}
        quality={effectiveQuality}
        className={className}
        {...props}
      />
    </div>
  );
};
