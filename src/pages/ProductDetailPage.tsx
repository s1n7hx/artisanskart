import React, { Suspense, lazy, useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Maximize2,
  X,
  ShoppingCart,
  Zap,
  Heart,
  Truck,
  ShieldCheck,
  Sparkles,
  Building2,
  User,
  Clock,
  PackageCheck,
  Layers,
  Award,
  Share2,
  Star,
  MapPin,
  Check,
  CreditCard,
  Leaf,
  ExternalLink,
  Edit,
  Trash2,
  Plus,
  Upload,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  Product,
  getProductSlug,
  ProductVariant,
  PostalLookupResult,
  CourierServiceabilityResult,
  slugify,
} from '../types';
import { findProductBySlugOrId, lookupPostalPincode, checkCourierAvailability } from '../services/ecommerce';
import {
  fetchProductReviewsApi,
  submitProductReviewApi,
  PersistedProductReview,
  fetchPublicMakerBySlug,
  PublicMakerStorefront,
} from '../services/supabase';
import { SEO } from '../components/SEO';
import { StorefrontProductCard } from '../components/StorefrontProductCard';
import { ScrollReveal, StaggerGrid, StaggerItem } from '../components/MotionPrimitives';
import { OptimizedImage } from '../components/OptimizedImage';
import { getOptimizedImageUrl, isImageUrlLikelyCached, prefetchImageUrl } from '../utils/imageOptimizer';

const MultiImageUploader = lazy(() =>
  import('../components/MultiImageUploader').then((mod) => ({
    default: mod.MultiImageUploader,
  }))
);

const FALLBACK_CRAFT_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800"><rect width="800" height="800" fill="#FAF9F6"/><circle cx="400" cy="360" r="96" fill="#E7E0D8"/><text x="400" y="520" text-anchor="middle" font-family="sans-serif" font-size="24" fill="#64748B">Handcrafted Creation</text></svg>`
  );

export const ProductDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const {
    products,
    productsLoaded,
    addToCart,
    showToast,
    makerEarningPercent,
    currentUser,
    userRole,
    updateProduct,
    toggleWishlist,
    isWishlisted: checkIsWishlisted,
    websiteSettings,
  } = useApp();

  const currencySymbol = websiteSettings?.currencySymbol || '₹';
  const packagingFee = websiteSettings?.packagingFee ?? 30;
  const shippingFee = websiteSettings?.shippingFee ?? 49;
  const freeShippingThreshold = websiteSettings?.freeShippingThreshold ?? 499;

  // Direct fast lookup fallback if visitor lands directly on /product/:slug before full catalog settles
  const [directProduct, setDirectProduct] = useState<Product | null>(null);
  const [directLookupDone, setDirectLookupDone] = useState(false);

  const contextProduct = useMemo(() => {
    return findProductBySlugOrId(products, slug);
  }, [products, slug]);

  useEffect(() => {
    setDirectProduct(null);
    if (contextProduct || !slug) {
      setDirectLookupDone(true);
      return;
    }
    let active = true;
    setDirectLookupDone(false);
    fetch(`/api/products/${encodeURIComponent(slug)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.success && data.product) {
          setDirectProduct(data.product);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setDirectLookupDone(true);
      });
    return () => {
      active = false;
    };
  }, [slug, contextProduct]);

  const product = contextProduct || directProduct;

  // Gallery state
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);
  const [zoomCoords, setZoomCoords] = useState({ x: 50, y: 50 });
  const touchStartXRef = useRef<number | null>(null);

  // Variant & purchase state
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [isCostBreakdownOpen, setIsCostBreakdownOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'desc' | 'maker' | 'shipping' | 'reviews'>('desc');

  // Real persisted reviews & public maker profile state
  const [persistedReviews, setPersistedReviews] = useState<PersistedProductReview[]>([]);
  const [publicMaker, setPublicMaker] = useState<PublicMakerStorefront | null>(null);
  const [isLoadingReviews, setIsLoadingReviews] = useState(false);
  const [reviewAuthorName, setReviewAuthorName] = useState(currentUser?.name || '');
  const [reviewAuthorCity, setReviewAuthorCity] = useState('');
  const [reviewOrderNumber, setReviewOrderNumber] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  // PIN code / Postal & Courier serviceability state
  const [pincodeInput, setPincodeInput] = useState(() => {
    try {
      return sessionStorage.getItem('artisanskart_user_pincode') || '';
    } catch {
      return '';
    }
  });
  const [verifiedPostal, setVerifiedPostal] = useState<PostalLookupResult | null>(null);
  const [courierResult, setCourierResult] = useState<CourierServiceabilityResult | null>(null);
  const [pincodeError, setPincodeError] = useState('');
  const [pincodeErrorCode, setPincodeErrorCode] = useState('');
  const [isCheckingPincode, setIsCheckingPincode] = useState(false);
  const [isEditingPincode, setIsEditingPincode] = useState(false);

  // Authorized Image Management state
  const [isManagePhotosOpen, setIsManagePhotosOpen] = useState(false);
  const [newPhotoUrl, setNewPhotoUrl] = useState('');

  const reviewsSectionRef = useRef<HTMLDivElement>(null);

  // Determine authorized admin permission (only admins can add, change, delete products or edit/delete photos)
  const isAuthorizedToEdit = useMemo(() => {
    return userRole === 'master_admin' || userRole === 'admin';
  }, [userRole]);

  // Compile full gallery photos with fallbacks
  const galleryImages = useMemo(() => {
    if (!product) return [];
    const list: string[] = [];
    if (product.image) list.push(product.image);
    if (product.images && Array.isArray(product.images)) {
      for (const img of product.images) {
        if (img && !list.includes(img)) {
          list.push(img);
        }
      }
    }
    if (list.length === 0) {
      list.push(FALLBACK_CRAFT_SVG);
    }
    return list;
  }, [product]);

  // Available variants (use product variants or default handcrafted editions)
  const availableVariants: ProductVariant[] = useMemo(() => {
    if (!product) return [];
    if (product.variants && product.variants.length > 0) {
      return product.variants;
    }
    return [
      { id: 'standard', name: 'Standard Edition', inStock: true },
      { id: 'gift-box', name: 'Gift Box Packaging (+₹50)', price: (product.price || 299) + 50, inStock: true },
    ];
  }, [product]);

  // Sync selected variant
  useEffect(() => {
    if (availableVariants.length > 0 && !selectedVariantId) {
      setSelectedVariantId(availableVariants[0].id);
    }
  }, [availableVariants, selectedVariantId]);

  const activeVariant = useMemo(() => {
    return availableVariants.find((v) => v.id === selectedVariantId) || availableVariants[0];
  }, [availableVariants, selectedVariantId]);

  const activePrice = activeVariant?.price || product?.price || 0;

  // Trigger background prefetch of secondary gallery slides strictly AFTER primary photo settles
  const prefetchSecondarySlides = useCallback(() => {
    if (galleryImages.length <= 1) return;
    const run = () => {
      for (const extraUrl of galleryImages.slice(1, 5)) {
        prefetchImageUrl(extraUrl, 160, 78);
        prefetchImageUrl(extraUrl, 640, 78);
      }
    };
    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      (window as any).requestIdleCallback(run, { timeout: 900 });
    } else if (typeof window !== 'undefined') {
      globalThis.setTimeout(run, 300);
    }
  }, [galleryImages]);

  useEffect(() => {
    setActiveImageIndex(0);
    setQuantity(1);
    setIsZoomed(false);
    window.scrollTo(0, 0);

    // If user previously checked a valid PIN in this session, re-verify real data
    if (pincodeInput && pincodeInput.length === 6 && /^[1-9][0-9]{5}$/.test(pincodeInput)) {
      (async () => {
        setIsCheckingPincode(true);
        const postal = await lookupPostalPincode(pincodeInput);
        if (postal.success) {
          setVerifiedPostal(postal);
          const courier = await checkCourierAvailability({
            deliveryPincode: pincodeInput,
            pickupPincode: product?.pickupPincode || '110016',
          });
          setCourierResult(courier);
        }
        setIsCheckingPincode(false);
      })();
    }
  }, [product?.id]);

  // Fetch real persisted reviews for this product
  useEffect(() => {
    if (!product) return;
    let active = true;
    setIsLoadingReviews(true);
    fetchProductReviewsApi({ productId: product.id, productUuid: product.uuid })
      .then((res) => {
        if (active) setPersistedReviews(res.reviews || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setIsLoadingReviews(false);
      });
    return () => {
      active = false;
    };
  }, [product?.id, product?.uuid]);

  // Fetch public maker storefront info (respects hidePhoto privacy setting)
  useEffect(() => {
    if (!product?.maker) {
      setPublicMaker(null);
      return;
    }
    let active = true;
    fetchPublicMakerBySlug(slugify(product.maker))
      .then((makerData) => {
        if (active) setPublicMaker(makerData);
      })
      .catch(() => {
        if (active) setPublicMaker(null);
      });
    return () => {
      active = false;
    };
  }, [product?.maker]);

  useEffect(() => {
    if (currentUser?.name && !reviewAuthorName) {
      setReviewAuthorName(currentUser.name);
    }
  }, [currentUser?.name]);

  const isWishlisted = product ? checkIsWishlisted(product.id) : false;

  // Keyboard navigation for gallery & lightbox
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (galleryImages.length <= 1) return;
      if (e.key === 'ArrowRight') {
        setActiveImageIndex((prev) => (prev + 1) % galleryImages.length);
      } else if (e.key === 'ArrowLeft') {
        setActiveImageIndex((prev) => (prev - 1 + galleryImages.length) % galleryImages.length);
      } else if (e.key === 'Escape' && isLightboxOpen) {
        setIsLightboxOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [galleryImages.length, isLightboxOpen]);

  // Touch gesture swipe handlers
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null) return;
    const touchEndX = e.changedTouches[0].clientX;
    const diff = touchStartXRef.current - touchEndX;

    if (Math.abs(diff) > 40 && galleryImages.length > 1) {
      if (diff > 0) {
        setActiveImageIndex((prev) => (prev + 1) % galleryImages.length);
      } else {
        setActiveImageIndex((prev) => (prev - 1 + galleryImages.length) % galleryImages.length);
      }
    }
    touchStartXRef.current = null;
  };

  // Zoom mouse tracker
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomCoords({ x: Math.max(0, Math.min(100, x)), y: Math.max(0, Math.min(100, y)) });
  };

  const handleToggleWishlist = () => {
    if (!product) return;
    toggleWishlist(product.id);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    setIsSubmittingReview(true);
    const result = await submitProductReviewApi({
      productId: product.id,
      productUuid: product.uuid,
      productTitle: product.title,
      makerSlug: slugify(product.maker || 'independent-artisan'),
      authorName: reviewAuthorName.trim(),
      authorCity: reviewAuthorCity.trim(),
      rating: reviewRating,
      comment: reviewComment.trim(),
      orderNumber: reviewOrderNumber.trim() || undefined,
    });
    setIsSubmittingReview(false);

    if (result.success && result.review) {
      setPersistedReviews((prev) => [result.review!, ...prev]);
      setReviewComment('');
      setReviewOrderNumber('');
      showToast('Thank you! Your review is now live.', 'sparkles');
    } else {
      showToast(result.error || 'Could not save review.', 'alert-circle');
    }
  };

  // Check PIN code via authentic India Post directory + NimbusPost
  const handleCheckPincode = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPin = pincodeInput.replace(/\D/g, '').slice(0, 6);
    if (!cleanPin || cleanPin.length !== 6 || !/^[1-9][0-9]{5}$/.test(cleanPin)) {
      setPincodeError('Invalid PIN code. Must be 6 digits starting with 1-9.');
      setPincodeErrorCode('INVALID_PINCODE');
      setVerifiedPostal(null);
      setCourierResult(null);
      return;
    }

    setIsCheckingPincode(true);
    setPincodeError('');
    setPincodeErrorCode('');
    setVerifiedPostal(null);
    setCourierResult(null);

    try {
      const postal = await lookupPostalPincode(cleanPin);
      if (!postal.success) {
        setPincodeError(postal.message || 'PIN code not found in official Indian postal directory.');
        setPincodeErrorCode(postal.errorCode || 'PINCODE_NOT_FOUND');
        return;
      }

      setVerifiedPostal(postal);
      setIsEditingPincode(false);
      try {
        sessionStorage.setItem('artisanskart_user_pincode', cleanPin);
      } catch {}

      // Separate courier check
      const courier = await checkCourierAvailability({
        deliveryPincode: cleanPin,
        pickupPincode: product?.pickupPincode || '110016',
        weightKg: 0.5,
        cod: true,
      });
      setCourierResult(courier);
    } catch {
      setPincodeError('Network error connecting to postal directory. Please retry.');
      setPincodeErrorCode('LOOKUP_FAILED');
    } finally {
      setIsCheckingPincode(false);
    }
  };

  const handleAddToCart = () => {
    if (!product) return;
    for (let i = 0; i < quantity; i++) {
      addToCart(product.id);
    }
    showToast(`Added ${quantity} × "${product.title}" to your cart!`, 'shopping-cart');
  };

  const handleOrderNow = () => {
    if (!product) return;
    handleAddToCart();
    const targetSlug = getProductSlug(product);
    const variantParam = selectedVariantId ? `&variant=${encodeURIComponent(selectedVariantId)}` : '';
    navigate(`/checkout?product=${targetSlug}&qty=${quantity}${variantParam}`);
  };

  const handleShare = async () => {
    if (!product) return;
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${product.title} — ArtisansKart.in`,
          text: `Check out this handcrafted "${product.title}" by ${product.maker} on ArtisansKart!`,
          url: shareUrl,
        });
      } catch {}
    } else {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Product link copied to clipboard!', 'check-circle');
    }
  };

  const formatINR = (n: number) => `${currencySymbol}${Math.round(n).toLocaleString('en-IN')}`;

  const scrollToReviews = () => {
    setActiveTab('reviews');
    reviewsSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Gallery management actions strictly restricted to authorized platform admins
  const handleAddGalleryImage = (url: string) => {
    if (!isAuthorizedToEdit) {
      showToast('Admin authority required to add photographs.', 'shield-alert');
      return;
    }
    if (!product || !url) return;
    const currentList = product.images && Array.isArray(product.images) ? [...product.images] : [product.image];
    if (!currentList.includes(url)) {
      currentList.push(url);
    }
    const updated: Product = {
      ...product,
      images: currentList,
    };
    updateProduct(updated);
    showToast('New photograph added to craft gallery!', 'check-circle');
    setNewPhotoUrl('');
  };

  const handleDeleteGalleryImage = (imgUrl: string) => {
    if (!isAuthorizedToEdit) {
      showToast('Admin authority required to remove photographs.', 'shield-alert');
      return;
    }
    if (!product) return;
    const currentList = galleryImages.filter((img) => img !== imgUrl);
    if (currentList.length === 0) {
      showToast('Product must have at least one photograph', 'alert-circle');
      return;
    }
    const updated: Product = {
      ...product,
      image: currentList[0],
      images: currentList,
    };
    updateProduct(updated);
    setActiveImageIndex(0);
    showToast('Image removed from craft gallery.', 'check-circle');
  };

  const handleSetPrimaryImage = (imgUrl: string) => {
    if (!isAuthorizedToEdit) {
      showToast('Admin authority required to change primary photograph.', 'shield-alert');
      return;
    }
    if (!product) return;
    const rest = galleryImages.filter((img) => img !== imgUrl);
    const updated: Product = {
      ...product,
      image: imgUrl,
      images: [imgUrl, ...rest],
    };
    updateProduct(updated);
    setActiveImageIndex(0);
    showToast('Primary product image updated!', 'check-circle');
  };

  const handleRemoveAllExtraImages = () => {
    if (!isAuthorizedToEdit) {
      showToast('Admin authority required to remove photographs.', 'shield-alert');
      return;
    }
    if (!product || galleryImages.length <= 1) return;
    const primary = product.image || galleryImages[0];
    const updated: Product = {
      ...product,
      image: primary,
      images: [primary],
    };
    updateProduct(updated);
    setActiveImageIndex(0);
    showToast('All extra pictures removed! Kept primary photo.', 'trash-2');
  };

  // Stock & derived calculations (kept unconditional above early returns for React hook safety)
  const maxStock = product ? Math.max(1, product.inStockCount ?? 15) : 15;
  const inStock = maxStock > 0;
  const discountPercent =
    product && product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : null;

  const liveReviewCount = persistedReviews.length > 0 ? persistedReviews.length : Number(product?.reviews || 0);
  const liveAverageRating =
    persistedReviews.length > 0
      ? Math.round((persistedReviews.reduce((acc, r) => acc + r.rating, 0) / persistedReviews.length) * 10) / 10
      : Number(product?.rating || 0);

  const makerShare = Math.round(activePrice * (makerEarningPercent / 100));
  const platformLogisticsShare = Math.max(0, activePrice - makerShare);

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    return products
      .filter((p) => p.id !== product.id && p.category === product.category)
      .slice(0, 4);
  }, [products, product]);

  const productSchema = useMemo(() => {
    if (!product) return null;
    const base: Record<string, any> = {
      '@type': 'Product',
      name: product.title,
      description:
        product.description ||
        `Authentic handmade ${product.category || 'craft'} handcrafted by independent Indian maker ${product.maker || 'ArtisansKart artisan'}. Discover unique handmade gifts and home decor online in India at ArtisansKart.`,
      image: galleryImages,
      category: product.category,
      brand: {
        '@type': 'Brand',
        name: product.maker || 'ArtisansKart Independent Artisan',
      },
      offers: {
        '@type': 'Offer',
        price: activePrice,
        priceCurrency: 'INR',
        availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        url: `https://artisanskart.in/product/${product.slug || product.id}`,
        itemCondition: 'https://schema.org/NewCondition',
        seller: {
          '@type': 'Organization',
          name: 'ArtisansKart',
        },
      },
    };

    if (liveReviewCount > 0 && liveAverageRating > 0) {
      base.aggregateRating = {
        '@type': 'AggregateRating',
        ratingValue: liveAverageRating,
        reviewCount: liveReviewCount,
      };
    }
    return base;
  }, [product, galleryImages, activePrice, inStock, liveReviewCount, liveAverageRating]);

  const breadcrumbItems = useMemo(() => {
    if (!product) return [];
    return [
      { name: 'Home', path: '/' },
      { name: 'Marketplace', path: '/marketplace' },
      { name: product.category, path: `/marketplace?category=${encodeURIComponent(product.category)}` },
      { name: product.title, path: `/product/${product.slug || product.id}` },
    ];
  }, [product]);

  // While catalog / direct lookup is still resolving, hold the layout with a crisp matching skeleton (prevents CLS & "Not Found" flash)
  if (!product && (!productsLoaded || !directLookupDone)) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-10" aria-busy="true">
        <div className="h-5 w-64 rounded-full img-shimmer border-b border-[#e7e0d8]" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div className="lg:col-span-7 flex flex-col-reverse sm:flex-row gap-4 items-start">
            <div className="flex sm:flex-col gap-3 shrink-0">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl img-shimmer" />
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl img-shimmer" />
            </div>
            <div className="flex-1 w-full rounded-3xl border border-[#e7e0d8] aspect-square img-shimmer" />
          </div>
          <div className="lg:col-span-5 space-y-5">
            <div className="h-6 w-28 rounded-full img-shimmer" />
            <div className="h-10 w-3/4 rounded-2xl img-shimmer" />
            <div className="h-4 w-44 rounded-full img-shimmer" />
            <div className="h-32 w-full rounded-2xl img-shimmer border border-[#e7e0d8]" />
            <div className="h-20 w-full rounded-2xl img-shimmer border border-[#e7e0d8]" />
            <div className="flex gap-3 pt-2">
              <div className="flex-1 h-12 rounded-full img-shimmer" />
              <div className="flex-1 h-12 rounded-full img-shimmer" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // If confirmed missing after loading
  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center space-y-6">
        <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
          <PackageCheck className="w-8 h-8" />
        </div>
        <h1 className="text-3xl font-black text-[#1E293B]">Craft Not Found</h1>
        <p className="text-slate-500 max-w-md mx-auto text-sm">
          The piece you are looking for may have been sold or moved to another studio collection.
        </p>
        <Link
          to="/marketplace"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#C85A32] text-white font-bold text-sm shadow-md hover:bg-[#a04321] transition"
        >
          <ChevronLeft className="w-4 h-4" /> Back to Marketplace
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-12">
      <SEO
        title={product.seoTitle || `${product.title} — Handmade ${product.category || 'Craft'} by ${product.maker || 'Artisan'}`}
        description={
          product.seoDescription ||
          (product.description
            ? `${product.description.slice(0, 140)}... Buy authentic handmade crafts directly from independent Indian artisans on ArtisansKart.`
            : `Buy ${product.title} handmade by ${product.maker || 'independent artisans'} in India on ArtisansKart. Authentic handcrafted ${product.category || 'gifts and home decor'} with pan-India delivery.`)
        }
        canonicalPath={`/product/${product.slug || product.id}`}
        ogImage={galleryImages[0] || product.image}
        ogType="product"
        schema={productSchema || undefined}
        breadcrumbs={breadcrumbItems}
      />

      {/* Breadcrumb Navigation & Back Link */}
      <nav aria-label="Breadcrumb" className="flex items-center justify-between gap-3 text-xs text-slate-500 border-b border-[#e7e0d8] pb-4">
        <div className="flex items-center gap-2 flex-wrap">
          <Link to="/" className="hover:text-[#C85A32] transition">Home</Link>
          <span aria-hidden="true">/</span>
          <Link to="/marketplace" className="hover:text-[#C85A32] transition">Marketplace</Link>
          <span aria-hidden="true">/</span>
          <Link to={`/marketplace?category=${encodeURIComponent(product.category)}`} className="hover:text-[#C85A32] transition">
            {product.category}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="font-semibold text-slate-800 truncate max-w-[200px] sm:max-w-xs">{product.title}</span>
        </div>

        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-[#C85A32] transition cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" /> Back
        </button>
      </nav>

      {/* Main Product Layout: 2 Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* =========================================================
            LEFT COLUMN: GALLERY WITH THUMBNAILS, SWIPE & LIGHTBOX
        ========================================================= */}
        <div className="lg:col-span-7 flex flex-col-reverse sm:flex-row gap-4 items-start">
          {/* Vertical / Horizontal Thumbnail Strip & Quick Photo Actions */}
          <div className="flex flex-col gap-2 shrink-0 w-full sm:w-auto">
            {galleryImages.length > 1 && (
              <div className="flex sm:flex-col gap-3 overflow-x-auto sm:overflow-y-auto max-h-[540px] shrink-0 py-1 sm:py-0 select-none w-full sm:w-auto">
                {galleryImages.map((imgUrl, idx) => (
                  <div key={idx} className="relative group shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        if (idx !== activeImageIndex) {
                          setActiveImageIndex(idx);
                        }
                      }}
                      aria-label={`Select angle ${idx + 1}`}
                      className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 shrink-0 transition cursor-pointer ${
                        activeImageIndex === idx
                          ? 'border-[#C85A32] shadow-sm scale-102 ring-2 ring-[#C85A32]/20'
                          : 'border-slate-200 hover:border-slate-400 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <OptimizedImage
                        src={imgUrl}
                        alt={`${product.title} angle ${idx + 1}`}
                        optimizeWidth={160}
                        width={80}
                        height={80}
                        className="w-full h-full object-cover"
                      />
                    </button>
                    {/* Direct Option to remove this extra picture (Admins only) */}
                    {isAuthorizedToEdit && galleryImages.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteGalleryImage(imgUrl);
                        }}
                        title={`Remove photo #${idx + 1}`}
                        className="absolute -top-1.5 -right-1.5 z-10 w-5 h-5 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shadow-md cursor-pointer transition opacity-80 sm:opacity-0 group-hover:opacity-100"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Quick Action Buttons for Photo Removal (Admins only) */}
            {isAuthorizedToEdit && (
              <div className="flex sm:flex-col gap-1.5 w-full">
                {galleryImages.length > 1 && (
                  <button
                    type="button"
                    onClick={handleRemoveAllExtraImages}
                    title="Remove all extra pictures and keep only the primary photo"
                    className="w-full px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-[11px] font-bold flex items-center justify-center gap-1 transition cursor-pointer shadow-2xs"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove Extra ({galleryImages.length - 1})</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsManagePhotosOpen(true)}
                  title="Manage product photographs"
                  className="w-full px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold flex items-center justify-center gap-1 transition cursor-pointer"
                >
                  <Edit className="w-3.5 h-3.5" />
                  <span>Photos ({galleryImages.length})</span>
                </button>
              </div>
            )}
          </div>

          {/* Main Display Stage with Touch Gestures and Hover Zoom */}
          <div
            className="relative flex-1 w-full bg-white rounded-3xl border border-[#e7e0d8] overflow-hidden aspect-square flex items-center justify-center shadow-xs group select-none"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            {/* Badges Overlay */}
            <div className="absolute top-4 left-4 z-10 flex flex-wrap gap-2 pointer-events-none">
              <span className="bg-[#FAF9F6]/95 backdrop-blur-md text-[#C85A32] text-xs font-bold px-3 py-1 rounded-full shadow-xs border border-[#C85A32]/20 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Handmade
              </span>
              {discountPercent && discountPercent > 0 && (
                <span className="bg-[#C85A32] text-white text-xs font-bold px-3 py-1 rounded-full shadow-xs">
                  {discountPercent}% OFF
                </span>
              )}
            </div>

            {/* Prev / Next Nav Controls */}
            {galleryImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setActiveImageIndex((prev) => (prev - 1 + galleryImages.length) % galleryImages.length);
                  }}
                  aria-label="Previous photo"
                  className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-slate-800 flex items-center justify-center shadow-md backdrop-blur-xs transition opacity-80 sm:opacity-0 group-hover:opacity-100 cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveImageIndex((prev) => (prev + 1) % galleryImages.length);
                  }}
                  aria-label="Next photo"
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-slate-800 flex items-center justify-center shadow-md backdrop-blur-xs transition opacity-80 sm:opacity-0 group-hover:opacity-100 cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}

            {/* Top Right Actions: Lightbox and Image Management */}
            <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
              {isAuthorizedToEdit && (
                <button
                  type="button"
                  onClick={() => setIsManagePhotosOpen(true)}
                  title="Manage or remove product photographs"
                  className="px-3 py-1.5 rounded-full bg-[#1E293B] text-white hover:bg-[#C85A32] text-xs font-bold shadow-md transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Edit className="w-3.5 h-3.5" />
                  <span>Manage Photos</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsLightboxOpen(true)}
                aria-label="View photo in full screen"
                className="w-9 h-9 rounded-full bg-white/90 hover:bg-white text-slate-700 flex items-center justify-center shadow-md backdrop-blur-xs transition cursor-pointer"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            </div>

            {/* Main Image with Progressive Cached Base Layer + Smooth Hover Zoom */}
            <div
              className="relative w-full h-full overflow-hidden cursor-crosshair bg-[#FAF9F6]"
              onMouseEnter={() => setIsZoomed(true)}
              onMouseLeave={() => setIsZoomed(false)}
              onMouseMove={handleMouseMove}
            >
              <div
                className="relative w-full h-full transition-transform duration-200 ease-out"
                style={
                  isZoomed
                    ? {
                        transform: 'scale(1.5)',
                        transformOrigin: `${zoomCoords.x}% ${zoomCoords.y}%`,
                      }
                    : undefined
                }
              >
                {/* Only show progressive cached backdrop when that lower-res tier is already cached in browser */}
                {(() => {
                  const activeUrl = galleryImages[activeImageIndex];
                  const backdropW = activeImageIndex === 0 ? 480 : 160;
                  const hasCachedBackdrop = isImageUrlLikelyCached(activeUrl, backdropW, 78);
                  return (
                    <>
                      {hasCachedBackdrop && (
                        <img
                          src={getOptimizedImageUrl(activeUrl, backdropW, 78)}
                          alt=""
                          aria-hidden="true"
                          referrerPolicy="no-referrer"
                          className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
                        />
                      )}
                      <OptimizedImage
                        key={activeUrl}
                        src={activeUrl}
                        alt={`${product.title} — Handmade ${product.category || 'Craft'} by ${product.maker || 'Indian Artisan'}`}
                        priority={true}
                        transparentBackdrop={hasCachedBackdrop}
                        optimizeWidth={640}
                        responsiveWidths={[480, 640, 960]}
                        sizes="(max-width: 640px) 320px, (max-width: 1024px) 520px, 600px"
                        width={960}
                        height={960}
                        onLoad={activeImageIndex === 0 ? prefetchSecondarySlides : undefined}
                        className="relative z-[1] w-full h-full object-cover"
                      />
                    </>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>

        {/* =========================================================
            RIGHT COLUMN: PRODUCT DETAILS, SMART PINCODE & ORDER ACTIONS
        ========================================================= */}
        <div className="lg:col-span-5 space-y-5">
          {/* Category Tag */}
          <span className="badge-sage text-xs px-3 py-1 rounded-full font-semibold uppercase tracking-wider inline-block">
            {product.category}
          </span>

          {/* Product Title */}
          <h1 className="text-3xl sm:text-4xl font-black text-[#1E293B] leading-tight tracking-tight">
            {product.title}
          </h1>

          {/* Star Rating with Review Count Link */}
          <div className="flex items-center gap-2 text-xs">
            {liveReviewCount > 0 && liveAverageRating > 0 ? (
              <>
                <div className="flex items-center gap-0.5 text-amber-500">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`w-4 h-4 ${
                        i < Math.floor(liveAverageRating)
                          ? 'fill-amber-400 text-amber-400'
                          : i < liveAverageRating
                          ? 'fill-amber-400/50 text-amber-400'
                          : 'text-slate-300'
                      }`}
                    />
                  ))}
                </div>
                <span className="font-bold text-slate-800 tabular-nums">{liveAverageRating}</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <button
                  type="button"
                  onClick={scrollToReviews}
                  className="text-[#C85A32] hover:underline font-semibold cursor-pointer"
                >
                  {liveReviewCount} customer {liveReviewCount === 1 ? 'review' : 'reviews'}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={scrollToReviews}
                className="text-slate-500 hover:text-[#C85A32] font-medium cursor-pointer"
              >
                No reviews yet • Be the first to review
              </button>
            )}
          </div>

          {/* Price Section */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8] space-y-3">
            <div className="flex items-baseline flex-wrap gap-3">
              <span className="text-3xl sm:text-4xl font-black text-[#1E293B]">
                {formatINR(activePrice)}
              </span>
              {product.originalPrice && product.originalPrice > activePrice && (
                <>
                  <span className="text-base text-slate-400 line-through">
                    {formatINR(product.originalPrice)}
                  </span>
                  {discountPercent && (
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      {discountPercent}% OFF
                    </span>
                  )}
                </>
              )}
            </div>

            <p className="text-xs text-slate-500 font-medium">Inclusive of all taxes</p>

            {/* Smart Indian Postal & NimbusPost Delivery Intelligence */}
            <div className="pt-3 border-t border-[#e7e0d8]/80 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5 text-[#C85A32]" /> Delivery Checker
                </span>
                {verifiedPostal && !isEditingPincode && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditingPincode(true);
                    }}
                    className="text-[#C85A32] hover:underline font-bold text-[11px] cursor-pointer"
                  >
                    Change PIN
                  </button>
                )}
              </div>

              {isEditingPincode || !verifiedPostal ? (
                <div className="space-y-1.5">
                  <form onSubmit={handleCheckPincode} className="flex gap-2">
                    <div className="relative flex-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        maxLength={6}
                        value={pincodeInput}
                        onChange={(e) => {
                          setPincodeInput(e.target.value.replace(/\D/g, ''));
                          setPincodeError('');
                        }}
                        placeholder="Enter 6-digit PIN code"
                        className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-[#C85A32]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isCheckingPincode || pincodeInput.replace(/\D/g, '').length !== 6}
                      className="px-4 py-2 text-xs font-bold rounded-xl bg-[#1E293B] text-white hover:bg-slate-800 transition cursor-pointer disabled:opacity-50"
                    >
                      {isCheckingPincode ? 'Checking...' : 'Check'}
                    </button>
                  </form>
                  {pincodeError && (
                    <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-[11px] flex items-start justify-between gap-2">
                      <div className="flex items-start gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                        <span>{pincodeError}</span>
                      </div>
                      {pincodeErrorCode === 'LOOKUP_FAILED' && (
                        <button
                          type="button"
                          onClick={(e) => handleCheckPincode(e as any)}
                          className="text-xs font-bold text-rose-700 underline hover:text-rose-900 shrink-0 cursor-pointer"
                        >
                          Retry
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div
                  className={`text-xs p-3 rounded-2xl flex items-start gap-2.5 ${
                    courierResult?.serviceable
                      ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                      : 'bg-amber-50 text-amber-900 border border-amber-200'
                  }`}
                >
                  <Check className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                  <div className="space-y-1 w-full">
                    <p className="font-bold text-slate-900">
                      Delivery to {verifiedPostal.primaryLocality ? `${verifiedPostal.primaryLocality}, ` : ''}{verifiedPostal.district}, {verifiedPostal.state} ({verifiedPostal.pincode})
                    </p>
                    {courierResult?.serviceable && courierResult.courierName ? (
                      <>
                        <p className="text-[11px] text-slate-700">
                          <strong>{courierResult.etd || '3-4 business days'}</strong> • Shipping: <strong>{courierResult.rate ? `₹${courierResult.rate}` : 'FREE'}</strong>
                        </p>
                        <p className="text-[10px] text-slate-500">
                          Carrier: {courierResult.courierName} • {courierResult.codAvailable ? 'COD Available' : 'Prepaid Only'}
                        </p>
                      </>
                    ) : (
                      <p className="text-[11px] text-amber-800">
                        {courierResult?.message || 'Standard delivery unconfirmed for this PIN. You can continue to address details at checkout.'}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Variants Selector */}
          {availableVariants.length > 1 && (
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                Select Edition / Variant:
              </label>
              <div className="flex flex-wrap gap-2">
                {availableVariants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVariantId(v.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition border cursor-pointer ${
                      selectedVariantId === v.id
                        ? 'bg-[#1E293B] text-white border-[#1E293B] shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    {v.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Status Badges */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 whitespace-nowrap">
              <Award className="w-3.5 h-3.5" /> Verified Handcrafted Work
            </span>
          </div>

          {/* Maker Card */}
          <div className="p-4 rounded-2xl bg-white border border-[#e7e0d8] shadow-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-full bg-[#C85A32]/10 border border-[#C85A32]/20 overflow-hidden flex items-center justify-center font-bold text-sm text-[#C85A32] shrink-0">
                {publicMaker && !publicMaker.hidePhoto && publicMaker.avatarUrl ? (
                  <OptimizedImage
                    src={publicMaker.avatarUrl}
                    alt={product.maker}
                    optimizeWidth={96}
                    width={44}
                    height={44}
                    className="w-full h-full object-cover"
                  />
                ) : publicMaker?.hidePhoto && publicMaker.studioLogoUrl ? (
                  <OptimizedImage
                    src={publicMaker.studioLogoUrl}
                    alt={publicMaker.studio || product.maker}
                    optimizeWidth={96}
                    width={44}
                    height={44}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  product.maker
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()
                )}
              </div>
              <div className="min-w-0">
                <Link
                  to={`/makers/${slugify(product.maker || 'independent-artisan')}`}
                  className="text-sm font-bold text-slate-800 hover:text-[#C85A32] transition truncate block"
                >
                  {product.maker}
                </Link>
                <p className="text-xs text-slate-500 truncate flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{product.school || 'Independent Craft Studio'}</span>
                </p>
              </div>
            </div>

            <Link
              to={`/makers/${slugify(product.maker || 'independent-artisan')}`}
              className="text-xs font-bold text-[#C85A32] hover:text-[#a04321] hover:underline shrink-0"
            >
              Visit Studio →
            </Link>
          </div>

          {/* Short Description */}
          {product.description && (
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {product.description}
            </p>
          )}

          {/* Quantity Selector */}
          <div className="flex items-center gap-3 pt-1">
            <span className="text-xs font-semibold text-slate-700">Quantity:</span>
            <div className="inline-flex items-center rounded-xl border border-slate-300 bg-white">
              <button
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                className="w-9 h-9 flex items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-30 rounded-l-xl transition cursor-pointer font-bold"
              >
                -
              </button>
              <span className="w-12 text-center text-xs font-bold text-slate-900">{quantity}</span>
              <button
                onClick={() => setQuantity((q) => Math.min(maxStock, q + 1))}
                disabled={quantity >= maxStock}
                className="w-9 h-9 flex items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-30 rounded-r-xl transition cursor-pointer font-bold"
              >
                +
              </button>
            </div>
            <span className="text-xs text-slate-400">
              (Max {maxStock} available)
            </span>
          </div>

          {/* Action Buttons: Add to Cart & Prominent Order Now */}
          <div className="sticky bottom-0 bg-white/95 backdrop-blur-sm -mx-4 px-4 py-3 sm:static sm:p-0 sm:bg-transparent sm:mx-0 z-20 border-t sm:border-t-0 border-[#e7e0d8]">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={handleAddToCart}
                className="btn-press flex-1 py-3.5 px-4 rounded-full text-xs sm:text-sm font-bold border-2 border-[#1E293B] text-[#1E293B] hover:bg-[#1E293B] hover:text-white transition flex items-center justify-center gap-2 cursor-pointer shadow-xs"
              >
                <ShoppingCart className="w-4 h-4" /> Add to Cart
              </button>

              <button
                type="button"
                onClick={handleOrderNow}
                className="btn-press flex-1 py-3.5 px-4 rounded-full text-xs sm:text-sm font-bold bg-[#C85A32] text-white hover:bg-[#a04321] transition flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-[#C85A32]/25"
              >
                <Zap className="w-4 h-4 fill-current" /> Order Now
              </button>

              <button
                type="button"
                onClick={handleToggleWishlist}
                aria-label="Wishlist craft"
                className={`btn-press p-3.5 rounded-full border transition cursor-pointer shrink-0 ${
                  isWishlisted
                    ? 'border-red-200 bg-red-50 text-red-500'
                    : 'border-slate-200 hover:border-slate-300 text-slate-500'
                }`}
              >
                <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-red-500' : ''}`} />
              </button>

              <button
                type="button"
                onClick={handleShare}
                aria-label="Share craft"
                className="btn-press p-3.5 rounded-xl border border-slate-200 hover:border-slate-300 text-slate-500 hover:text-slate-800 transition cursor-pointer shrink-0"
              >
                <Share2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Trust Badges Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 text-xs text-slate-600">
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-[#FAF9F6] border border-[#e7e0d8]">
              <CreditCard className="w-4 h-4 text-blue-600 shrink-0" />
              <span className="leading-tight font-medium">Razorpay Secure</span>
            </div>
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-[#FAF9F6] border border-[#e7e0d8]">
              <Sparkles className="w-4 h-4 text-[#C85A32] shrink-0" />
              <span className="leading-tight font-medium">Artisan Handcrafted</span>
            </div>
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-[#FAF9F6] border border-[#e7e0d8]">
              <Truck className="w-4 h-4 text-[#C85A32] shrink-0" />
              <span className="leading-tight font-medium">Free Ship &gt; {currencySymbol}{freeShippingThreshold}</span>
            </div>
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-[#FAF9F6] border border-[#e7e0d8]">
              <Leaf className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="leading-tight font-medium">Packaging</span>
            </div>
          </div>

          {/* Collapsible Transparent Cost Split */}
          <div className="border border-[#e7e0d8] rounded-2xl overflow-hidden bg-white">
            <button
              type="button"
              onClick={() => setIsCostBreakdownOpen(!isCostBreakdownOpen)}
              className="w-full px-4 py-3 flex items-center justify-between text-xs font-bold text-slate-800 hover:bg-slate-50 transition cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Layers className="w-3.5 h-3.5 text-[#C85A32]" />
                See Pricing &amp; Creator Compensation
              </span>
              {isCostBreakdownOpen ? (
                <ChevronUp className="w-4 h-4 text-slate-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              )}
            </button>

            {isCostBreakdownOpen && (
              <div className="page-enter p-4 pt-2 space-y-3 bg-[#FAF9F6] border-t border-[#e7e0d8]">
                <div className="h-2.5 rounded-full overflow-hidden flex bg-slate-200">
                  <div
                    style={{ width: `${makerEarningPercent}%` }}
                    className="bg-[#C85A32] transition-all"
                    title={`Active Maker Allocation (${makerEarningPercent}%)`}
                  />
                  <div
                    style={{ width: `${Math.max(0, 100 - makerEarningPercent)}%` }}
                    className="bg-[#1E293B] transition-all"
                    title="Platform Curation, Packaging & Operations"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-center text-xs">
                  <div className="p-2.5 rounded-xl bg-white border border-[#e7e0d8]">
                    <div className="text-[10px] text-slate-400 uppercase font-bold">Maker Payout Allocation</div>
                    <div className="font-black text-[#C85A32] text-sm tabular-nums">{formatINR(makerShare)}</div>
                    <div className="text-[10px] text-slate-500 font-semibold">{makerEarningPercent}% of craft price</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white border border-[#e7e0d8]">
                    <div className="text-[10px] text-slate-400 uppercase font-bold">Platform &amp; Fulfillment</div>
                    <div className="font-black text-[#1E293B] text-sm tabular-nums">{formatINR(platformLogisticsShare)}</div>
                    <div className="text-[10px] text-slate-500 font-semibold">{100 - makerEarningPercent}% ops &amp; gateway</div>
                  </div>
                </div>

                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Under ArtisansKart&apos;s commercial framework, makers receive {makerEarningPercent}% of their agreed base price, subject to the finalized commercial agreement. Checkout totals add {currencySymbol}{packagingFee} protective packaging and {currencySymbol}{shippingFee} shipping (waived on orders over {currencySymbol}{freeShippingThreshold}).
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* =========================================================
          BELOW THE MAIN STAGE: TABS FOR DETAILS & REVIEWS
      ========================================================= */}
      <section ref={reviewsSectionRef} className="pt-8 border-t border-[#e7e0d8]">
        {/* Tab Headers */}
        <div className="flex items-center gap-2 sm:gap-4 overflow-x-auto border-b border-[#e7e0d8] pb-px no-scrollbar">
          {[
            { id: 'desc', label: 'Description & Craft Story' },
            { id: 'maker', label: 'Maker Details & Studio' },
            { id: 'shipping', label: 'Shipping & Delivery' },
            { id: 'reviews', label: `Customer Reviews (${liveReviewCount})` },
          ].map((tab) => {
            const isTabActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`relative pb-3 px-3 sm:px-4 text-xs sm:text-sm font-bold transition whitespace-nowrap cursor-pointer ${
                  isTabActive ? 'text-[#C85A32]' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {tab.label}
                {isTabActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#C85A32] rounded-full transition-all duration-200" />
                )}
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div className="py-6 sm:py-8 max-w-4xl text-slate-700 leading-relaxed text-sm">
          {activeTab === 'desc' && (
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-slate-900">The Artisan's Vision</h3>
              <p>{product.description || 'Authentic artisan handcrafted creation created with meticulous care.'}</p>
              {product.materials && (
                <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8] inline-block w-full max-w-md">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Materials Used</span>
                  <span className="font-semibold text-slate-800 mt-1 block">{product.materials}</span>
                </div>
              )}
              <p>
                Each piece in our collection is produced on-demand. Minor variations in tone, hand-etched pattern, and natural texture reflect the human hand and make your item uniquely yours.
              </p>
            </div>
          )}

          {activeTab === 'maker' && (
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-slate-900">Artisan Profile</h3>
              <div className="p-6 rounded-3xl bg-white border border-[#e7e0d8] shadow-xs flex flex-col sm:flex-row items-start sm:items-center gap-5">
                <div className="w-16 h-16 rounded-full bg-[#C85A32]/10 border border-[#C85A32]/30 overflow-hidden flex items-center justify-center font-black text-xl text-[#C85A32] shrink-0">
                  {publicMaker && !publicMaker.hidePhoto && publicMaker.avatarUrl ? (
                    <OptimizedImage
                      src={publicMaker.avatarUrl}
                      alt={product.maker}
                      optimizeWidth={96}
                      width={64}
                      height={64}
                      className="w-full h-full object-cover"
                    />
                  ) : publicMaker?.hidePhoto && publicMaker.studioLogoUrl ? (
                    <OptimizedImage
                      src={publicMaker.studioLogoUrl}
                      alt={publicMaker.studio || product.maker}
                      optimizeWidth={96}
                      width={64}
                      height={64}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    product.maker[0]
                  )}
                </div>
                <div className="space-y-1.5 flex-1">
                  <h4 className="text-base font-black text-[#1E293B]">{product.maker}</h4>
                  <p className="text-xs text-slate-500">{product.school || 'Independent Craft Studio'}</p>
                  <p className="text-xs text-slate-600 pt-1">
                    Verified independent creator on ArtisansKart. Under our commercial agreement framework, makers receive {makerEarningPercent}% of their agreed base price, supporting sustainable handmade craft production.
                  </p>
                  <div className="pt-2">
                    <Link
                      to={`/makers/${slugify(product.maker || 'independent-artisan')}`}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#C85A32] hover:underline"
                    >
                      Explore all crafts by {product.maker} →
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'shipping' && (
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-slate-900">Shipping &amp; Delivery Details</h3>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8] space-y-1">
                  <h4 className="font-bold flex items-center gap-1.5 text-xs uppercase text-[#C85A32]">
                    <Truck className="w-4 h-4" /> Pan-India Courier Delivery
                  </h4>
                  <p className="text-xs text-slate-600">
                    Prepared in 2–4 working days and dispatched via Delhivery, BlueDart, or India Post through NimbusPost. Shipping is {currencySymbol}{shippingFee} under {currencySymbol}{freeShippingThreshold} and FREE above {currencySymbol}{freeShippingThreshold}.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8] space-y-1">
                  <h4 className="font-bold flex items-center gap-1.5 text-xs uppercase text-emerald-700">
                    <PackageCheck className="w-4 h-4 text-emerald-600" /> Safe Transit Packaging
                  </h4>
                  <p className="text-xs text-slate-600">
                    Wrapped with shock-resistant cushioning ({currencySymbol}{packagingFee} packaging per physical order) and protected by free studio remake or refund against verified transit damage.{' '}
                    <Link to="/shipping-policy" className="text-[#C85A32] font-semibold hover:underline">
                      Read full shipping policy
                    </Link>
                    .
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'reviews' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Customer Reviews</h3>
                  <p className="text-xs text-slate-500">
                    Authentic reviews submitted by patrons who ordered this piece.
                  </p>
                </div>
                {liveReviewCount > 0 && liveAverageRating > 0 && (
                  <span className="text-2xl font-black text-[#1E293B] flex items-center gap-1 tabular-nums">
                    <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
                    {liveAverageRating} / 5.0
                  </span>
                )}
              </div>

              {isLoadingReviews ? (
                <div className="p-6 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8] text-xs text-slate-500">
                  Loading patron reviews...
                </div>
              ) : persistedReviews.length === 0 ? (
                <div className="p-6 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8] text-xs text-slate-600">
                  No written customer reviews yet for this piece. Purchased this craft? Share your honest experience below.
                </div>
              ) : (
                <div className="space-y-3">
                  {persistedReviews.map((rev) => (
                    <div key={rev.id} className="p-4 rounded-2xl bg-white border border-[#e7e0d8] space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-800">
                          {rev.authorName}
                          {rev.authorCity ? ` • ${rev.authorCity}` : ''}
                          {rev.verifiedPurchase ? ' • Verified Buyer' : ''}
                        </span>
                        <span className="text-amber-500 font-bold">
                          {'★'.repeat(Math.round(rev.rating))}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Submit Genuine Review Form */}
              <form
                onSubmit={handleSubmitReview}
                className="p-5 sm:p-6 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8] space-y-4"
              >
                <h4 className="text-sm font-bold text-[#1E293B]">Write a Customer Review</h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Your Name *</label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={60}
                      value={reviewAuthorName}
                      onChange={(e) => setReviewAuthorName(e.target.value)}
                      placeholder="Full name"
                      className="w-full px-3 py-2 rounded-xl border border-[#e7e0d8] bg-white focus:outline-none focus:border-[#C85A32]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">City (Optional)</label>
                    <input
                      type="text"
                      maxLength={40}
                      value={reviewAuthorCity}
                      onChange={(e) => setReviewAuthorCity(e.target.value)}
                      placeholder="e.g. Pune"
                      className="w-full px-3 py-2 rounded-xl border border-[#e7e0d8] bg-white focus:outline-none focus:border-[#C85A32]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Order Number (Optional)</label>
                    <input
                      type="text"
                      maxLength={32}
                      value={reviewOrderNumber}
                      onChange={(e) => setReviewOrderNumber(e.target.value)}
                      placeholder="e.g. AK-2026-..."
                      className="w-full px-3 py-2 rounded-xl border border-[#e7e0d8] bg-white focus:outline-none focus:border-[#C85A32]"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <span className="font-semibold text-slate-700">Rating:</span>
                  {[1, 2, 3, 4, 5].map((starVal) => (
                    <button
                      key={starVal}
                      type="button"
                      onClick={() => setReviewRating(starVal)}
                      aria-label={`Rate ${starVal} stars`}
                      className="p-1 cursor-pointer"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          starVal <= reviewRating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>

                <div className="text-xs">
                  <label className="block font-semibold text-slate-700 mb-1">Your Review *</label>
                  <textarea
                    required
                    rows={3}
                    minLength={8}
                    maxLength={1000}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Share craft quality, packaging, and finish details..."
                    className="w-full px-3 py-2 rounded-xl border border-[#e7e0d8] bg-white focus:outline-none focus:border-[#C85A32]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingReview}
                  className="px-5 py-2.5 rounded-xl bg-[#1E293B] hover:bg-[#C85A32] text-white text-xs font-bold transition cursor-pointer disabled:opacity-50"
                >
                  {isSubmittingReview ? 'Submitting...' : 'Submit Review'}
                </button>
              </form>
            </div>
          )}
        </div>
      </section>

      {/* =========================================================
          RELATED PRODUCTS CAROUSEL
      ========================================================= */}
      {relatedProducts.length > 0 && (
        <section className="pt-8 border-t border-[#e7e0d8] space-y-6">
          <ScrollReveal className="flex items-end justify-between">
            <div>
              <span className="badge-sage text-xs px-3 py-1 rounded-full font-semibold uppercase tracking-wider">
                Handpicked Pairings
              </span>
              <h2 className="text-2xl font-black text-[#1E293B] mt-1">You May Also Like</h2>
            </div>
            <Link to="/marketplace" className="text-xs font-bold text-[#C85A32] hover:underline">
              View All Crafts →
            </Link>
          </ScrollReveal>

          <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5" stagger={0.05}>
            {relatedProducts.map((rel) => (
              <StaggerItem key={rel.id}>
                <StorefrontProductCard product={rel} showDescription={false} />
              </StaggerItem>
            ))}
          </StaggerGrid>
        </section>
      )}

      {/* =========================================================
          FULL-SCREEN LIGHTBOX MODAL
      ========================================================= */}
      {isLightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 bg-black/90 z-[70] flex items-center justify-center p-4 select-none"
          onClick={() => setIsLightboxOpen(false)}
        >
          <button
            onClick={() => setIsLightboxOpen(false)}
            aria-label="Close photo view"
            className="absolute top-6 right-6 w-11 h-11 rounded-full bg-white/20 hover:bg-white/40 text-white flex items-center justify-center transition cursor-pointer z-30"
          >
            <X className="w-6 h-6" />
          </button>

          {galleryImages.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveImageIndex((prev) => (prev - 1 + galleryImages.length) % galleryImages.length);
                }}
                className="absolute left-6 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/20 hover:bg-white/40 text-white flex items-center justify-center transition cursor-pointer z-30"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveImageIndex((prev) => (prev + 1) % galleryImages.length);
                }}
                className="absolute right-6 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/20 hover:bg-white/40 text-white flex items-center justify-center transition cursor-pointer z-30"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}

          <div
            className="page-enter max-w-4xl max-h-[85vh] flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <OptimizedImage
              src={galleryImages[activeImageIndex]}
              alt={product.title}
              priority={true}
              optimizeWidth={1280}
              responsiveWidths={[640, 960, 1280]}
              sizes="90vw"
              className="max-w-full max-h-[85vh] object-contain rounded-2xl shadow-2xl"
            />
          </div>
        </div>
      )}

      {/* =========================================================
          ADMIN ONLY IMAGE MANAGEMENT MODAL (Supabase Storage)
      ========================================================= */}
      {isAuthorizedToEdit && isManagePhotosOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 bg-black/50 z-[70] flex items-center justify-center p-4"
          onClick={() => setIsManagePhotosOpen(false)}
        >
          <div
            className="bg-white rounded-3xl p-6 sm:p-8 max-w-xl w-full space-y-6 shadow-2xl border border-[#e7e0d8] max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b pb-4">
              <div>
                <h3 className="text-lg font-black text-[#1E293B]">Manage Craft Photographs</h3>
                <p className="text-xs text-slate-500">Add, replace, or set primary images for "{product.title}".</p>
              </div>
              <button
                onClick={() => setIsManagePhotosOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Multi-Photo Manager */}
            <div className="space-y-4">
              {galleryImages.length > 1 && (
                <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="text-xs text-slate-600">
                    <strong>{galleryImages.length} pictures</strong> ({galleryImages.length - 1} extra {galleryImages.length - 1 === 1 ? 'picture' : 'pictures'})
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveAllExtraImages}
                    className="text-xs font-bold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove All Extra Pictures</span>
                  </button>
                </div>
              )}

              <Suspense fallback={<div className="p-6 text-xs text-slate-500">Loading photo studio...</div>}>
                <MultiImageUploader
                  images={galleryImages}
                  primaryImage={product.image}
                  onChange={(updatedList, newPrimary) => {
                    const toSave: Product = {
                      ...product,
                      image: newPrimary || updatedList[0] || '',
                      images: updatedList,
                    };
                    updateProduct(toSave);
                    setActiveImageIndex(0);
                    showToast(`Updated craft gallery (${updatedList.length} photographs)!`, 'check-circle');
                  }}
                  minImages={1}
                  maxImages={8}
                  label="Craft Photo Gallery"
                  helperText="Upload photos from your device or web URLs. Star the primary image, and use the trash icon or delete button to remove any extra pictures."
                />
              </Suspense>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setIsManagePhotosOpen(false)}
                className="px-5 py-2.5 rounded-full bg-[#1E293B] text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
