/**
 * ArtisansKart Universal Image Optimization Utilities
 *
 * Automatically serves resized WebP/AVIF variants via /api/img for Supabase Storage
 * and CDN query parameters for Pexels/Unsplash while preserving canonical DB URLs.
 */

const WIDTH_BUCKETS = [96, 160, 240, 320, 480, 640, 800, 960, 1280];

export function snapImageWidth(targetWidth: number): number {
  const clean = Math.max(64, Math.min(1280, Math.round(targetWidth || 480)));
  for (const bucket of WIDTH_BUCKETS) {
    if (clean <= bucket) return bucket;
  }
  return 1280;
}

export function isOptimizableExternalUrl(src: string): boolean {
  const clean = (src || '').trim();
  if (!clean) return false;
  if (clean.startsWith('data:') || clean.startsWith('blob:') || clean.endsWith('.svg')) return false;
  if (clean.startsWith('/api/img?')) return false;

  try {
    if (clean.startsWith('/assets/')) return true;
    const parsed = new URL(clean);
    const host = parsed.hostname.toLowerCase();
    return (
      (host.endsWith('.supabase.co') && parsed.pathname.includes('/storage/v1/object/public/')) ||
      host === 'images.pexels.com' ||
      host === 'images.unsplash.com'
    );
  } catch {
    return false;
  }
}

export function getOptimizedImageUrl(
  src?: string | null,
  targetWidth = 480,
  quality = 78
): string {
  const clean = String(src || '').trim();
  if (!clean) return '';
  if (clean.startsWith('data:') || clean.startsWith('blob:')) return clean;
  if (clean.toLowerCase().includes('.svg')) return clean;

  const bucketW = snapImageWidth(targetWidth);
  const clampedQ = Math.max(55, Math.min(90, Math.round(quality)));

  // Use ultra-lightweight 2KB WebP monogram for navbar/footer/avatar brand logos
  if (
    clean.includes('Elegant_Copper_Ribbon_Monogram_A_be868c52.png') &&
    bucketW <= 160
  ) {
    return '/assets/aistudio/logo-monogram-96.webp';
  }

  // Already routed through image optimizer
  if (clean.startsWith('/api/img?')) {
    return clean;
  }

  try {
    if (clean.startsWith('/assets/')) {
      // Small local logo already converted above; large local banners can pass through /api/img
      if (clean.endsWith('.webp')) return clean;
      return `/api/img?url=${encodeURIComponent(clean)}&w=${bucketW}&q=${clampedQ}`;
    }

    const parsed = new URL(clean);
    const host = parsed.hostname.toLowerCase();

    // Pexels native CDN optimization + WebP auto-format
    if (host === 'images.pexels.com') {
      parsed.searchParams.delete('dpr');
      parsed.searchParams.delete('h');
      parsed.searchParams.set('auto', 'compress');
      parsed.searchParams.set('cs', 'tinysrgb');
      parsed.searchParams.set('w', String(bucketW));
      parsed.searchParams.set('fm', 'webp');
      parsed.searchParams.set('q', String(clampedQ));
      return parsed.toString();
    }

    // Unsplash native CDN optimization + WebP auto-format
    if (host === 'images.unsplash.com') {
      parsed.searchParams.set('auto', 'format');
      parsed.searchParams.set('fit', 'max');
      parsed.searchParams.set('w', String(bucketW));
      parsed.searchParams.set('q', String(clampedQ));
      return parsed.toString();
    }

    // Supabase Storage public objects -> server-side Sharp WebP/AVIF optimizer & disk cache
    if (host.endsWith('.supabase.co') && parsed.pathname.includes('/storage/v1/object/public/')) {
      return `/api/img?url=${encodeURIComponent(clean)}&w=${bucketW}&q=${clampedQ}`;
    }
  } catch {
    return clean;
  }

  return clean;
}

export function getResponsiveSrcSet(
  src?: string | null,
  widths: number[] = [320, 480, 640],
  quality = 78
): string | undefined {
  const clean = String(src || '').trim();
  if (!clean || !isOptimizableExternalUrl(clean)) return undefined;
  if (clean.includes('Elegant_Copper_Ribbon_Monogram_A_be868c52.png')) return undefined;

  const uniqueWidths = Array.from(new Set(widths.map(snapImageWidth))).sort((a, b) => a - b);
  const parts = uniqueWidths.map((w) => `${getOptimizedImageUrl(clean, w, quality)} ${w}w`);
  return parts.join(', ');
}

const prefetchedImageSet = new Set<string>();
const loadedImageUrlCache = new Set<string>();
const MAX_PREFETCHED_URLS = 80;

export function markImageUrlCached(resolvedUrl?: string | null): void {
  if (!resolvedUrl || resolvedUrl.startsWith('data:')) return;
  if (loadedImageUrlCache.size >= 240) {
    const oldest = loadedImageUrlCache.values().next().value;
    if (oldest) loadedImageUrlCache.delete(oldest);
  }
  loadedImageUrlCache.add(resolvedUrl);
}

export function isImageUrlLikelyCached(
  src?: string | null,
  targetWidth = 480,
  quality = 78
): boolean {
  const clean = String(src || '').trim();
  if (!clean) return false;
  const resolved = getOptimizedImageUrl(clean, targetWidth, quality);
  return Boolean(resolved && loadedImageUrlCache.has(resolved));
}

/**
 * Deduplicated background image prefetcher so product thumbnails & secondary gallery
 * angles warm the browser HTTP cache without duplicate network fetches.
 */
export function prefetchImageUrl(
  src?: string | null,
  targetWidth = 640,
  quality = 78
): void {
  if (typeof window === 'undefined' || typeof Image === 'undefined') return;
  const clean = String(src || '').trim();
  if (!clean || clean.startsWith('data:') || clean.startsWith('blob:') || clean.endsWith('.svg')) {
    return;
  }
  const resolved = getOptimizedImageUrl(clean, targetWidth, quality);
  if (!resolved || resolved.startsWith('data:') || prefetchedImageSet.has(resolved) || loadedImageUrlCache.has(resolved)) {
    return;
  }
  if (prefetchedImageSet.size >= MAX_PREFETCHED_URLS) {
    const oldest = prefetchedImageSet.values().next().value;
    if (oldest) prefetchedImageSet.delete(oldest);
  }
  prefetchedImageSet.add(resolved);

  const img = new Image();
  img.decoding = 'async';
  (img as any).fetchPriority = 'low';
  img.referrerPolicy = 'no-referrer';
  img.onload = () => markImageUrlCached(resolved);
  img.src = resolved;
}

export function prefetchProductMedia(
  product?: { image?: string | null; images?: string[] | null } | null,
  includeSecondary = false
): void {
  if (!product) return;
  const gallery: string[] = [];
  if (product.image) gallery.push(product.image);
  if (Array.isArray(product.images)) {
    for (const item of product.images) {
      if (item && !gallery.includes(item)) gallery.push(item);
    }
  }
  if (gallery[0]) {
    prefetchImageUrl(gallery[0], 640, 78);
  }
  if (includeSecondary && gallery.length > 1) {
    for (const extra of gallery.slice(1, 4)) {
      prefetchImageUrl(extra, 160, 78);
      prefetchImageUrl(extra, 640, 78);
    }
  }
}

export const DEFAULT_CRAFT_FALLBACK_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600"><rect width="600" height="600" fill="#FAF9F6"/><circle cx="300" cy="270" r="72" fill="#E7E0D8"/><text x="300" y="395" text-anchor="middle" font-family="sans-serif" font-size="18" fill="#64748B">Handcrafted Creation</text></svg>`
  );
