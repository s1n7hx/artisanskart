import React, { useMemo, useState } from 'react';
import { ArrowRight, ArrowUp, ArrowDown, Edit2, Eye, EyeOff, Trash2, Layers } from 'lucide-react';
import type {
  CollectionAspectRatio,
  CollectionImageLayout,
  CollectionImagePosition,
  CollectionItem,
  Product,
} from '../types';
import { OptimizedImage } from './OptimizedImage';

export interface CollectionShowcaseCardProps {
  collection: CollectionItem;
  index: number;
  linkedProducts?: Product[];
  surface?: 'editorial' | 'navy';
  onShopCollection?: () => void;
  onBrowseMarketplace?: () => void;
  isAdmin?: boolean;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onTogglePublish?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}

const ASPECT_CLASS_MAP: Record<CollectionAspectRatio, string> = {
  '4/3': 'aspect-[4/3]',
  '16/10': 'aspect-[16/10]',
  '3/2': 'aspect-[3/2]',
  '1/1': 'aspect-square',
  '16/9': 'aspect-video',
};

const OBJECT_POS_CLASS_MAP: Record<CollectionImagePosition, string> = {
  center: 'object-center',
  top: 'object-top',
  bottom: 'object-bottom',
  left: 'object-left',
  right: 'object-right',
};

export function resolveCollectionGalleryUrls(
  collection: Partial<CollectionItem>,
  linkedProducts: Product[] = []
): string[] {
  const candidates =
    Array.isArray(collection.galleryImages) && collection.galleryImages.length > 0
      ? collection.galleryImages
      : [
          collection.coverImage,
          collection.featuredImage,
          collection.img1,
          collection.img2,
          collection.img3,
        ];

  const seen = new Set<string>();
  const resolved: string[] = [];

  for (const raw of candidates) {
    const url = typeof raw === 'string' ? raw.trim() : '';
    if (url && !seen.has(url)) {
      seen.add(url);
      resolved.push(url);
    }
  }

  // Enrich gracefully from live linked catalog products if no explicit collection gallery was set
  if (resolved.length === 0 && linkedProducts.length > 0) {
    for (const p of linkedProducts) {
      const pImgs = Array.isArray(p.images) && p.images.length > 0 ? p.images : [p.image];
      for (const pRaw of pImgs) {
        const url = typeof pRaw === 'string' ? pRaw.trim() : '';
        if (url && !seen.has(url)) {
          seen.add(url);
          resolved.push(url);
          if (resolved.length >= 3) break;
        }
      }
      if (resolved.length >= 3) break;
    }
  }

  return resolved;
}

const GalleryFallbackTile: React.FC<{
  title: string;
  categoryLabel: string;
  surface: 'editorial' | 'navy';
}> = ({ title, categoryLabel, surface }) => {
  const isDark = surface === 'navy';
  return (
    <div
      className={`w-full h-full flex flex-col items-center justify-center p-5 text-center select-none ${
        isDark
          ? 'bg-gradient-to-br from-[#283548] via-[#1E293B] to-[#151E2C] text-white/80'
          : 'bg-gradient-to-br from-[#FAF9F6] via-[#F3ECE4] to-[#EAE0D5] text-[#1E293B]'
      }`}
    >
      <div
        className={`w-11 h-11 rounded-2xl flex items-center justify-center mb-2.5 ${
          isDark ? 'bg-white/10 text-[#E6A373]' : 'bg-[#C85A32]/12 text-[#C85A32]'
        }`}
      >
        <Layers className="w-5 h-5" />
      </div>
      <p className="text-[11px] font-bold uppercase tracking-widest opacity-70">{categoryLabel}</p>
      <p className="text-sm font-bold mt-1 max-w-[200px] leading-snug line-clamp-2">{title}</p>
    </div>
  );
};

interface GalleryImageFrameProps {
  src?: string;
  alt: string;
  objectPosClass: string;
  surface: 'editorial' | 'navy';
  title: string;
  categoryLabel: string;
  onClick?: () => void;
}

const GalleryImageFrame: React.FC<GalleryImageFrameProps> = ({
  src,
  alt,
  objectPosClass,
  surface,
  title,
  categoryLabel,
  onClick,
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="w-full h-full min-h-0 overflow-hidden rounded-xl sm:rounded-2xl">
        <GalleryFallbackTile title={title} categoryLabel={categoryLabel} surface={surface} />
      </div>
    );
  }

  return (
    <div
      onClick={onClick}
      className={`w-full h-full min-h-0 overflow-hidden rounded-xl sm:rounded-2xl relative ${
        surface === 'navy' ? 'bg-[#151E2C]' : 'bg-[#F3EFE9]'
      } ${onClick ? 'cursor-pointer' : ''}`}
    >
      <OptimizedImage
        src={src}
        alt={alt}
        optimizeWidth={640}
        responsiveWidths={[320, 480, 640]}
        sizes="(max-width: 768px) 92vw, 480px"
        onError={() => setFailed(true)}
        className={`w-full h-full block object-cover ${objectPosClass} transition-transform duration-500 ease-out group-hover:scale-[1.03]`}
      />
    </div>
  );
};

export const CollectionShowcaseCard: React.FC<CollectionShowcaseCardProps> = ({
  collection,
  index,
  linkedProducts = [],
  surface = 'editorial',
  onShopCollection,
  onBrowseMarketplace,
  isAdmin = false,
  canMoveUp = false,
  canMoveDown = false,
  onMoveUp,
  onMoveDown,
  onTogglePublish,
  onEdit,
  onDelete,
}) => {
  const isDark = surface === 'navy';
  const isDraft = collection.published === false;
  const numLabel = collection.n || String(index + 1).padStart(2, '0');
  const categoryLabel = collection.cat || collection.category || 'Curated Crafts';

  const galleryUrls = useMemo(
    () => resolveCollectionGalleryUrls(collection, linkedProducts),
    [collection, linkedProducts]
  );

  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const safeSlideIdx = activeSlideIdx < galleryUrls.length ? activeSlideIdx : 0;

  const ratioKey: CollectionAspectRatio = collection.aspectRatio || '4/3';
  const posKey: CollectionImagePosition = collection.imagePosition || 'center';
  const layoutKey: CollectionImageLayout = collection.imageLayout || 'editorial';

  const aspectClass = ASPECT_CLASS_MAP[ratioKey] || 'aspect-[4/3]';
  const objectPosClass = OBJECT_POS_CLASS_MAP[posKey] || 'object-center';

  const renderGallery = () => {
    // 0 images -> Clean fallback craft frame
    if (galleryUrls.length === 0) {
      return (
        <div className={`w-full ${aspectClass} rounded-2xl overflow-hidden`}>
          <GalleryFallbackTile title={collection.title} categoryLabel={categoryLabel} surface={surface} />
        </div>
      );
    }

    // 1 image OR explicit single hero cover layout
    if (galleryUrls.length === 1 || layoutKey === 'single') {
      const displaySrc = galleryUrls[safeSlideIdx] || galleryUrls[0];
      return (
        <div className="space-y-2.5">
          <div
            className={`w-full ${aspectClass} rounded-2xl overflow-hidden ${
              isDark ? 'ring-1 ring-white/10' : 'ring-1 ring-[#e7e0d8]'
            }`}
          >
            <GalleryImageFrame
              src={displaySrc}
              alt={collection.title}
              objectPosClass={objectPosClass}
              surface={surface}
              title={collection.title}
              categoryLabel={categoryLabel}
              onClick={onShopCollection}
            />
          </div>

          {galleryUrls.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-0.5">
              {galleryUrls.slice(0, 5).map((imgUrl, i) => (
                <button
                  key={`${imgUrl}-${i}`}
                  type="button"
                  onClick={() => setActiveSlideIdx(i)}
                  aria-label={`View image ${i + 1} of ${collection.title}`}
                  className={`w-12 h-10 rounded-lg overflow-hidden shrink-0 border-2 transition cursor-pointer ${
                    i === safeSlideIdx
                      ? 'border-[#C85A32] opacity-100'
                      : isDark
                      ? 'border-white/15 opacity-60 hover:opacity-100'
                      : 'border-[#e7e0d8] opacity-70 hover:opacity-100'
                  }`}
                >
                  <OptimizedImage
                    src={imgUrl}
                    alt={`${collection.title} preview ${i + 1}`}
                    optimizeWidth={96}
                    width={48}
                    height={40}
                    className={`w-full h-full object-cover ${objectPosClass}`}
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      );
    }

    // 2 images OR 50/50 split layout
    if (galleryUrls.length === 2 || layoutKey === 'split') {
      return (
        <div
          className={`w-full ${aspectClass} grid grid-cols-2 gap-2.5`}
        >
          <GalleryImageFrame
            src={galleryUrls[0]}
            alt={`${collection.title} featured piece`}
            objectPosClass={objectPosClass}
            surface={surface}
            title={collection.title}
            categoryLabel={categoryLabel}
            onClick={onShopCollection}
          />
          <GalleryImageFrame
            src={galleryUrls[1] || galleryUrls[0]}
            alt={`${collection.title} detail view`}
            objectPosClass={objectPosClass}
            surface={surface}
            title={collection.title}
            categoryLabel={categoryLabel}
            onClick={onShopCollection}
          />
        </div>
      );
    }

    // 3+ images -> Editorial balanced grid (Left primary cover 7 cols, Right stacked 2 frames 5 cols)
    // Using CSS Grid with explicit min-h-0 so gap-2.5 NEVER overflows height!
    const isSymmetricGrid = layoutKey === 'grid';
    return (
      <div className={`w-full ${aspectClass} grid grid-cols-12 gap-2.5`}>
        <div className={isSymmetricGrid ? 'col-span-6 h-full min-h-0' : 'col-span-7 h-full min-h-0'}>
          <GalleryImageFrame
            src={galleryUrls[0]}
            alt={`${collection.title} cover showcase`}
            objectPosClass={objectPosClass}
            surface={surface}
            title={collection.title}
            categoryLabel={categoryLabel}
            onClick={onShopCollection}
          />
        </div>
        <div
          className={`${
            isSymmetricGrid ? 'col-span-6' : 'col-span-5'
          } h-full min-h-0 grid grid-rows-2 gap-2.5`}
        >
          <GalleryImageFrame
            src={galleryUrls[1]}
            alt={`${collection.title} studio angle 2`}
            objectPosClass={objectPosClass}
            surface={surface}
            title={collection.title}
            categoryLabel={categoryLabel}
            onClick={onShopCollection}
          />
          <GalleryImageFrame
            src={galleryUrls[2]}
            alt={`${collection.title} studio angle 3`}
            objectPosClass={objectPosClass}
            surface={surface}
            title={collection.title}
            categoryLabel={categoryLabel}
            onClick={onShopCollection}
          />
        </div>
      </div>
    );
  };

  return (
    <article
      className={`group card-hover rounded-3xl p-5 sm:p-7 flex flex-col justify-between h-full min-w-0 transition-colors ${
        isDark
          ? 'bg-[#243146]/70 border border-white/15 hover:border-white/30 text-white'
          : isDraft
          ? 'bg-amber-50/50 border border-dashed border-amber-300 text-[#1E293B]'
          : 'bg-white border border-[#e7e0d8] hover:border-[#C85A32]/45 text-[#1E293B] shadow-[0_8px_28px_-18px_rgba(30,41,59,0.16)]'
      }`}
    >
      {/* Top Text Content */}
      <div className="space-y-3 min-w-0">
        {/* Clean Editorial Kicker Row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider uppercase min-w-0">
            <span
              className={`font-black text-sm tabular-nums ${
                isDark ? 'text-[#E6A373]' : 'text-[#C85A32]'
              }`}
            >
              {numLabel}
            </span>
            <span aria-hidden="true" className={isDark ? 'text-white/30' : 'text-slate-300'}>
              ·
            </span>
            <span className={`truncate ${isDark ? 'text-[#9FB09B]' : 'text-[#5B6B58]'}`}>
              {categoryLabel}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {linkedProducts.length > 0 && (
              <span
                className={`text-xs font-medium tabular-nums ${
                  isDark ? 'text-white/60' : 'text-slate-500'
                }`}
              >
                {linkedProducts.length} {linkedProducts.length === 1 ? 'piece' : 'pieces'}
              </span>
            )}
            {isAdmin && isDraft && (
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800 bg-amber-200/80 px-2 py-0.5 rounded-md">
                Draft
              </span>
            )}
          </div>
        </div>

        {/* Title */}
        <h3
          className={`text-xl sm:text-2xl font-black tracking-tight leading-snug break-words ${
            isDark ? 'text-white' : 'text-[#1E293B]'
          }`}
        >
          {collection.title}
        </h3>

        {/* Description — never clipped or cut off */}
        <p
          className={`text-sm leading-relaxed break-words ${
            isDark ? 'text-white/75' : 'text-slate-600'
          }`}
        >
          {collection.desc || 'Curated small-batch handcrafted pieces by verified independent Indian artisans.'}
        </p>
      </div>

      {/* Responsive Gallery Photography Frame */}
      <div className="mt-5">{renderGallery()}</div>

      {/* Footer Actions */}
      <div
        className={`mt-5 pt-4 border-t flex flex-wrap items-center justify-between gap-3 ${
          isDark ? 'border-white/12' : 'border-[#E7E0D8]'
        }`}
      >
        <div className="flex flex-wrap items-center gap-2.5">
          {onShopCollection && (
            <button
              type="button"
              onClick={onShopCollection}
              className={`min-h-[44px] px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition touch-manipulation ${
                isDark
                  ? 'bg-[#C85A32] hover:bg-[#b54e28] text-white shadow-sm'
                  : 'btn-terracotta shadow-xs'
              }`}
            >
              <span>Shop Collection</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>
          )}

          {onBrowseMarketplace && (
            <button
              type="button"
              onClick={onBrowseMarketplace}
              className={`min-h-[44px] px-4 py-2.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition touch-manipulation border ${
                isDark
                  ? 'border-white/25 text-white/90 hover:bg-white hover:text-[#1E293B]'
                  : 'border-[#E7E0D8] text-[#1E293B] bg-[#FAF9F6] hover:border-[#C85A32] hover:text-[#C85A32]'
              }`}
            >
              <span>Explore Marketplace</span>
            </button>
          )}
        </div>

        {/* Admin Quick Action Toolbar */}
        {isAdmin && (
          <div
            className={`flex items-center gap-1 p-1 rounded-xl border ${
              isDark ? 'bg-white/10 border-white/15' : 'bg-[#FAF9F6] border-[#E7E0D8]'
            }`}
          >
            {onMoveUp && (
              <button
                type="button"
                disabled={!canMoveUp}
                onClick={onMoveUp}
                title="Move collection earlier"
                aria-label="Move collection up"
                className={`p-2 rounded-lg transition cursor-pointer disabled:opacity-30 ${
                  isDark ? 'hover:bg-white/15 text-white' : 'hover:bg-white text-slate-700'
                }`}
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
            )}
            {onMoveDown && (
              <button
                type="button"
                disabled={!canMoveDown}
                onClick={onMoveDown}
                title="Move collection later"
                aria-label="Move collection down"
                className={`p-2 rounded-lg transition cursor-pointer disabled:opacity-30 ${
                  isDark ? 'hover:bg-white/15 text-white' : 'hover:bg-white text-slate-700'
                }`}
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            )}
            {onTogglePublish && (
              <button
                type="button"
                onClick={onTogglePublish}
                title={isDraft ? 'Publish collection' : 'Move to draft'}
                aria-label={isDraft ? 'Publish collection' : 'Unpublish collection'}
                className={`p-2 rounded-lg transition cursor-pointer ${
                  isDark ? 'hover:bg-white/15' : 'hover:bg-white'
                }`}
              >
                {isDraft ? (
                  <EyeOff className="w-3.5 h-3.5 text-amber-500" />
                ) : (
                  <Eye className="w-3.5 h-3.5 text-emerald-500" />
                )}
              </button>
            )}
            {onEdit && (
              <button
                type="button"
                onClick={onEdit}
                title="Edit collection & gallery settings"
                aria-label="Edit collection"
                className={`p-2 rounded-lg transition cursor-pointer ${
                  isDark ? 'hover:bg-white/15 text-white' : 'hover:bg-white text-slate-700'
                }`}
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={onDelete}
                title="Delete collection"
                aria-label="Delete collection"
                className={`p-2 rounded-lg transition cursor-pointer text-rose-500 ${
                  isDark ? 'hover:bg-white/15' : 'hover:bg-white'
                }`}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
};
