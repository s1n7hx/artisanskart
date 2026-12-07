import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  DEFAULT_CRAFT_FALLBACK_SVG,
  getOptimizedImageUrl,
  getResponsiveSrcSet,
  markImageUrlCached,
} from '../utils/imageOptimizer';

export interface OptimizedImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src?: string | null;
  alt: string;
  /** Target CSS display width used to choose the optimal resized WebP/AVIF bucket */
  optimizeWidth?: number;
  /** Optional responsive srcset widths (e.g. [320, 480, 800]) */
  responsiveWidths?: number[];
  quality?: number;
  /** True ONLY for critical above-the-fold LCP imagery (hero main, primary product gallery slide) */
  priority?: boolean;
  /** Keep background transparent while loading (useful when an explicit backdrop layer sits beneath) */
  transparentBackdrop?: boolean;
  /** Fallback data URI or image URL on load failure */
  fallbackSrc?: string;
  /** Hide image instead of swapping fallback on error (useful for secondary hover previews) */
  hideOnError?: boolean;
  /** Explicit intrinsic dimensions help prevent layout shift */
  width?: number;
  height?: number;
}

export const OptimizedImage: React.FC<OptimizedImageProps> = ({
  src,
  alt,
  optimizeWidth = 480,
  responsiveWidths,
  quality = 78,
  priority = false,
  transparentBackdrop = false,
  fallbackSrc = DEFAULT_CRAFT_FALLBACK_SVG,
  hideOnError = false,
  className = '',
  sizes,
  width,
  height,
  onLoad,
  onError,
  ...rest
}) => {
  const rawSrc = String(src || '').trim();
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [failedOptimizer, setFailedOptimizer] = useState(false);
  const [failedOriginal, setFailedOriginal] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const optimizedUrl = rawSrc ? getOptimizedImageUrl(rawSrc, optimizeWidth, quality) : '';
  const effectiveSrc = !rawSrc || failedOriginal
    ? fallbackSrc
    : failedOptimizer
    ? rawSrc
    : optimizedUrl || rawSrc;

  useEffect(() => {
    setFailedOptimizer(false);
    setFailedOriginal(false);
    setLoaded(false);
  }, [rawSrc]);

  useLayoutEffect(() => {
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setLoaded(true);
      markImageUrlCached(el.currentSrc || effectiveSrc);
    }
  }, [effectiveSrc]);

  const srcSet =
    !failedOptimizer && !failedOriginal && responsiveWidths && rawSrc
      ? getResponsiveSrcSet(rawSrc, responsiveWidths, quality)
      : undefined;

  if (!rawSrc && hideOnError) {
    return null;
  }

  const loadingClass = loaded
    ? ''
    : transparentBackdrop
    ? 'text-transparent'
    : 'img-shimmer text-transparent';

  return (
    <img
      ref={imgRef}
      {...rest}
      src={effectiveSrc}
      srcSet={srcSet}
      sizes={srcSet ? sizes : undefined}
      alt={alt}
      width={width}
      height={height}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={priority ? 'high' : 'low'}
      referrerPolicy={rest.referrerPolicy || 'no-referrer'}
      onLoad={(e) => {
        setLoaded(true);
        const target = e.currentTarget as HTMLImageElement;
        markImageUrlCached(target.currentSrc || effectiveSrc);
        if (onLoad) onLoad(e);
      }}
      onError={(e) => {
        if (!failedOptimizer && optimizedUrl && optimizedUrl !== rawSrc) {
          setFailedOptimizer(true);
          return;
        }
        if (hideOnError) {
          (e.currentTarget as HTMLImageElement).style.display = 'none';
        } else if (!failedOriginal) {
          setFailedOriginal(true);
          setLoaded(true);
        }
        if (onError) onError(e);
      }}
      className={`${className} ${loadingClass}`.trim()}
    />
  );
};
