import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  User,
  ShoppingCart,
  Heart,
  Zap,
  Images,
  Check,
  Eye,
  X,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Star,
} from 'lucide-react';
import { Product, getProductSlug, slugify } from '../types';
import { useApp } from '../context/AppContext';
import { CRAFT_EASE } from './MotionPrimitives';

const FALLBACK_CRAFT_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600"><rect width="600" height="600" fill="#FAF9F6"/><circle cx="300" cy="270" r="72" fill="#E7E0D8"/><text x="300" y="395" text-anchor="middle" font-family="sans-serif" font-size="18" fill="#64748B">Handcrafted Creation</text></svg>`
  );

interface StorefrontProductCardProps {
  product: Product;
  showDescription?: boolean;
  makerOverrideName?: string;
}

export const StorefrontProductCard: React.FC<StorefrontProductCardProps> = ({
  product,
  showDescription = true,
  makerOverrideName,
}) => {
  const navigate = useNavigate();
  const { addToCart, toggleWishlist, isWishlisted, showToast, websiteSettings } = useApp();

  const [justAdded, setJustAdded] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewImgIdx, setPreviewImgIdx] = useState(0);

  const currencySymbol = websiteSettings?.currencySymbol || '₹';
  const formatMoney = (n: number) => `${currencySymbol}${Math.round(n).toLocaleString('en-IN')}`;

  const productSlug = getProductSlug(product);
  const displayMaker = makerOverrideName || product.maker || 'Independent Artisan';
  const makerTargetSlug = slugify(displayMaker);
  const wishlisted = isWishlisted(product.id);

  const gallery = React.useMemo(() => {
    const arr: string[] = [];
    if (product.image) arr.push(product.image);
    if (Array.isArray(product.images)) {
      for (const img of product.images) {
        if (img && !arr.includes(img)) arr.push(img);
      }
    }
    return arr.length > 0 ? arr : [FALLBACK_CRAFT_SVG];
  }, [product.image, product.images]);

  const secondaryImage = gallery.length > 1 ? gallery[1] : null;
  const discountPercent =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : null;

  useEffect(() => {
    if (!isPreviewOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsPreviewOpen(false);
      if (e.key === 'ArrowRight' && gallery.length > 1) {
        setPreviewImgIdx((i) => (i + 1) % gallery.length);
      }
      if (e.key === 'ArrowLeft' && gallery.length > 1) {
        setPreviewImgIdx((i) => (i - 1 + gallery.length) % gallery.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isPreviewOpen, gallery.length]);

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    addToCart(product.id);
    setJustAdded(true);
    showToast(`Added "${product.title}" to cart!`, 'shopping-cart');
    setTimeout(() => setJustAdded(false), 1400);
  };

  return (
    <>
      <motion.div
        whileHover={{ y: -4 }}
        transition={{ duration: 0.22, ease: CRAFT_EASE }}
        onClick={() => navigate(`/product/${productSlug}`)}
        className="bg-white rounded-2xl overflow-hidden border border-[#e7e0d8] hover:border-[#C85A32]/50 hover:shadow-[0_18px_36px_-16px_rgba(30,41,59,0.16)] transition-shadow duration-200 flex flex-col justify-between group cursor-pointer h-full"
      >
        <div>
          {/* Product Visual with Secondary Hover Crossfade */}
          <div className="relative aspect-[4/3] overflow-hidden bg-[#FAF9F6]">
            <img
              src={gallery[0]}
              alt={`${product.title} — Handmade ${product.category} by ${displayMaker}`}
              referrerPolicy="no-referrer"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = FALLBACK_CRAFT_SVG;
              }}
              className={`w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 ${
                secondaryImage ? 'group-hover:opacity-0 transition-opacity duration-300' : ''
              }`}
              loading="lazy"
            />
            {secondaryImage && (
              <img
                src={secondaryImage}
                alt={`${product.title} alternate angle`}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = 'none';
                }}
                className="absolute inset-0 w-full h-full object-cover opacity-0 group-hover:opacity-100 scale-105 group-hover:scale-100 transition-all duration-500 ease-out pointer-events-none"
                loading="lazy"
              />
            )}

            {/* Top-left Discount Badge */}
            {discountPercent && discountPercent > 0 && (
              <span className="absolute top-3 left-3 bg-[#C85A32] text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full shadow-xs">
                {discountPercent}% OFF
              </span>
            )}

            {/* Top-right Wishlist Heart with Spring Tap */}
            <motion.button
              type="button"
              whileTap={{ scale: 0.78 }}
              onClick={(e) => {
                e.stopPropagation();
                toggleWishlist(product.id);
              }}
              aria-label={wishlisted ? `Remove ${product.title} from wishlist` : `Save ${product.title} to wishlist`}
              className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center transition-colors shadow-sm cursor-pointer z-10 ${
                wishlisted
                  ? 'bg-rose-50 text-rose-600 border border-rose-200'
                  : 'bg-white/95 text-slate-600 hover:text-rose-600 border border-[#e7e0d8]'
              }`}
            >
              <Heart className={`w-4 h-4 transition-transform duration-200 ${wishlisted ? 'fill-rose-500 scale-110' : ''}`} />
            </motion.button>

            {/* Quick Preview Hover Action Pill */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setPreviewImgIdx(0);
                setIsPreviewOpen(true);
              }}
              aria-label={`Quick preview ${product.title}`}
              className="absolute bottom-2.5 left-2.5 z-10 inline-flex items-center gap-1.5 bg-white/95 hover:bg-[#1E293B] text-[#1E293B] hover:text-white text-[11px] font-bold px-3 py-1.5 rounded-full shadow-sm border border-[#e7e0d8] opacity-90 sm:opacity-0 sm:translate-y-1.5 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Quick View</span>
            </button>

            {/* Gallery Count Pill */}
            {gallery.length > 1 && (
              <span className="absolute bottom-2.5 right-2.5 bg-black/65 backdrop-blur-xs text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-sm">
                <Images className="w-3 h-3" /> {gallery.length} photos
              </span>
            )}
          </div>

          <div className="p-4 pb-2">
            <Link
              to={`/makers/${makerTargetSlug}`}
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#C85A32] bg-[#C85A32]/10 hover:bg-[#C85A32]/20 px-2.5 py-1 rounded-full mb-2 transition max-w-full"
            >
              <User className="w-3 h-3 shrink-0" />
              <span className="truncate">Made by {displayMaker}</span>
            </Link>

            <h3 className="font-bold text-base leading-snug mb-1 text-[#1E293B] line-clamp-1 group-hover:text-[#C85A32] transition-colors">
              {product.title}
            </h3>
            <p className="text-xs text-slate-400 mb-2 line-clamp-1">{product.category}</p>

            {showDescription && product.description && (
              <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed mb-2">
                {product.description}
              </p>
            )}

            {product.reviews > 0 && (
              <div className="flex items-center gap-1 mb-1">
                <span className="text-amber-500 text-xs font-bold">★ {product.rating}</span>
                <span className="text-xs text-slate-400">({product.reviews})</span>
              </div>
            )}
          </div>
        </div>

        <div className="p-4 pt-2 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-baseline gap-2">
              <p className="text-xl font-black text-[#1E293B] tabular-nums">
                {formatMoney(product.price)}
              </p>
              {product.originalPrice && product.originalPrice > product.price && (
                <span className="text-xs text-slate-400 line-through tabular-nums">
                  {formatMoney(product.originalPrice)}
                </span>
              )}
            </div>
            <Link
              to={`/product/${productSlug}`}
              onClick={(e) => e.stopPropagation()}
              className="text-xs font-semibold text-[#1E293B] underline decoration-[#C85A32] underline-offset-4 hover:text-[#C85A32]"
            >
              View Details
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={handleQuickAdd}
              className={`px-3 py-2.5 rounded-full text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                justAdded
                  ? 'bg-emerald-600 border border-emerald-600 text-white'
                  : 'border border-[#1E293B] text-[#1E293B] hover:bg-[#1E293B] hover:text-white'
              }`}
            >
              {justAdded ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Added</span>
                </>
              ) : (
                <>
                  <ShoppingCart className="w-3.5 h-3.5" />
                  <span>Add to Cart</span>
                </>
              )}
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={(e) => {
                e.stopPropagation();
                addToCart(product.id);
                navigate(`/checkout?product=${productSlug}&qty=1`);
              }}
              className="px-3 py-2.5 rounded-full bg-[#C85A32] text-white hover:bg-[#b04a25] text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Zap className="w-3.5 h-3.5 fill-current" />
              <span>Order Now</span>
            </motion.button>
          </div>
        </div>
      </motion.div>

      {/* Lightweight Interactive Quick Preview Portal */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {isPreviewOpen && (
              <motion.div
                key={`preview-backdrop-${product.id}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={() => setIsPreviewOpen(false)}
                className="fixed inset-0 bg-black/55 backdrop-blur-xs z-[75] flex items-center justify-center p-4"
              >
                <motion.div
                  role="dialog"
                  aria-modal="true"
                  aria-label={`Quick view: ${product.title}`}
                  initial={{ opacity: 0, scale: 0.94, y: 14 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 10 }}
                  transition={{ duration: 0.24, ease: CRAFT_EASE }}
                  onClick={(e) => e.stopPropagation()}
                  className="bg-white rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl border border-[#e7e0d8] grid grid-cols-1 md:grid-cols-2 max-h-[90vh]"
                >
                  {/* Gallery Preview Side */}
                  <div className="relative bg-[#FAF9F6] aspect-square md:aspect-auto md:min-h-[380px] flex items-center justify-center overflow-hidden">
                    <AnimatePresence mode="wait">
                      <motion.img
                        key={gallery[previewImgIdx]}
                        src={gallery[previewImgIdx]}
                        alt={product.title}
                        initial={{ opacity: 0.4, scale: 1.02 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0.4 }}
                        transition={{ duration: 0.22 }}
                        className="w-full h-full object-cover"
                      />
                    </AnimatePresence>

                    {gallery.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() => setPreviewImgIdx((i) => (i - 1 + gallery.length) % gallery.length)}
                          aria-label="Previous image"
                          className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-[#1E293B] shadow-md flex items-center justify-center cursor-pointer"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewImgIdx((i) => (i + 1) % gallery.length)}
                          aria-label="Next image"
                          className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-[#1E293B] shadow-md flex items-center justify-center cursor-pointer"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 bg-black/45 px-2.5 py-1 rounded-full">
                          {gallery.map((_, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setPreviewImgIdx(idx)}
                              aria-label={`View photo ${idx + 1}`}
                              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                                idx === previewImgIdx ? 'w-5 bg-white' : 'w-1.5 bg-white/50'
                              }`}
                            />
                          ))}
                        </div>
                      </>
                    )}
                  </div>

                  {/* Product Summary Side */}
                  <div className="p-6 flex flex-col justify-between space-y-5 overflow-y-auto">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <span className="badge-sage px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider">
                          {product.category}
                        </span>
                        <button
                          type="button"
                          onClick={() => setIsPreviewOpen(false)}
                          aria-label="Close quick view"
                          className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <h3 className="text-2xl font-black text-[#1E293B] leading-tight">
                        {product.title}
                      </h3>

                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <Link
                          to={`/makers/${makerTargetSlug}`}
                          onClick={() => setIsPreviewOpen(false)}
                          className="inline-flex items-center gap-1 font-semibold text-[#C85A32] hover:underline"
                        >
                          <User className="w-3.5 h-3.5" />
                          <span>{displayMaker}</span>
                        </Link>
                        {product.reviews > 0 && (
                          <span className="inline-flex items-center gap-1 text-amber-600 font-bold">
                            · <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {product.rating} ({product.reviews})
                          </span>
                        )}
                      </div>

                      <div className="flex items-baseline gap-2.5 pt-1">
                        <span className="text-3xl font-black text-[#1E293B] tabular-nums">
                          {formatMoney(product.price)}
                        </span>
                        {product.originalPrice && product.originalPrice > product.price && (
                          <span className="text-sm text-slate-400 line-through tabular-nums">
                            {formatMoney(product.originalPrice)}
                          </span>
                        )}
                      </div>

                      {product.description && (
                        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-4">
                          {product.description}
                        </p>
                      )}

                      {product.materials && (
                        <div className="p-3 rounded-xl bg-[#FAF9F6] border border-[#e7e0d8] text-xs">
                          <span className="font-bold text-slate-700">Materials: </span>
                          <span className="text-slate-600">{product.materials}</span>
                        </div>
                      )}
                    </div>

                    <div className="space-y-2.5 pt-2 border-t border-[#f0eae1]">
                      <div className="grid grid-cols-2 gap-2.5">
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          onClick={handleQuickAdd}
                          className={`py-3 px-4 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                            justAdded
                              ? 'bg-emerald-600 text-white border border-emerald-600'
                              : 'border-2 border-[#1E293B] text-[#1E293B] hover:bg-[#1E293B] hover:text-white'
                          }`}
                        >
                          {justAdded ? <Check className="w-4 h-4" /> : <ShoppingCart className="w-4 h-4" />}
                          <span>{justAdded ? 'Added' : 'Add to Cart'}</span>
                        </motion.button>

                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          onClick={() => {
                            addToCart(product.id);
                            setIsPreviewOpen(false);
                            navigate(`/checkout?product=${productSlug}&qty=1`);
                          }}
                          className="btn-terracotta py-3 px-4 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                        >
                          <Zap className="w-4 h-4 fill-current" />
                          <span>Order Now</span>
                        </motion.button>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setIsPreviewOpen(false);
                          navigate(`/product/${productSlug}`);
                        }}
                        className="w-full py-2 text-xs font-bold text-[#C85A32] hover:underline flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>View Full Craft Details, PIN Delivery &amp; Reviews</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
};
