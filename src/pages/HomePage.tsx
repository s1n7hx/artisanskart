import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Heart,
  Leaf,
  User,
  ShoppingCart,
  Star,
  Truck,
  Building2,
  Zap,
  Images,
  Check,
  PackageCheck,
} from 'lucide-react';
import { Hero } from '../components/Hero';
import { Marquee } from '../components/Marquee';
import { useApp } from '../context/AppContext';
import { SEO } from '../components/SEO';
import { Product, getProductSlug, slugify } from '../types';
import {
  fetchPublicMakers,
  fetchProductReviewsApi,
  PublicMakerStorefront,
  PersistedProductReview,
} from '../services/supabase';

const FALLBACK_CRAFT_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600"><rect width="600" height="600" fill="#FAF9F6"/><circle cx="300" cy="270" r="72" fill="#E7E0D8"/><text x="300" y="395" text-anchor="middle" font-family="sans-serif" font-size="18" fill="#64748B">Handcrafted Creation</text></svg>`
  );

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const {
    products,
    addToCart,
    toggleWishlist,
    isWishlisted,
    setActiveCategory,
    currentUser,
    usersList,
    showToast,
    categories,
    collections,
    homepageConfig,
    websiteSettings,
  } = useApp();

  const [homeCategory, setHomeCategory] = useState<string>('All');
  const [featuredMakers, setFeaturedMakers] = useState<PublicMakerStorefront[]>([]);
  const [recentReviews, setRecentReviews] = useState<PersistedProductReview[]>([]);
  const [justAddedId, setJustAddedId] = useState<number | null>(null);

  const currencySymbol = websiteSettings?.currencySymbol || '₹';
  const freeThreshold = Number(websiteSettings?.freeShippingThreshold ?? 499);
  const shippingFee = Number(websiteSettings?.shippingFee ?? 49);
  const packagingFee = Number(websiteSettings?.packagingFee ?? 30);

  // Reload featured makers whenever live catalog or user directory changes
  useEffect(() => {
    let active = true;
    fetchPublicMakers()
      .then((list) => {
        if (!active) return;
        const approved = list.filter((m) => m.isApproved !== false);
        const withProducts = approved.filter((m) => m.productsCount > 0);
        setFeaturedMakers((withProducts.length > 0 ? withProducts : approved).slice(0, 3));
      })
      .catch(() => {});

    fetchProductReviewsApi()
      .then((res) => {
        if (active && Array.isArray(res.reviews)) {
          setRecentReviews(res.reviews.slice(0, 3));
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [products, usersList]);

  const handleOpenMaker = () => {
    if (!currentUser) {
      navigate('/login?redirectTo=/become-a-maker');
    } else {
      navigate('/become-a-maker');
    }
  };

  const handleQuickAdd = (e: React.MouseEvent, id: number, title: string) => {
    e.stopPropagation();
    addToCart(id);
    setJustAddedId(id);
    showToast(`Added "${title}" to cart!`, 'shopping-cart');
    setTimeout(() => {
      setJustAddedId((curr) => (curr === id ? null : curr));
    }, 1400);
  };

  const formatMoney = (n: number) => `${currencySymbol}${Math.round(n).toLocaleString('en-IN')}`;

  // Dynamic category filter pills from CMS Categories
  const categoryPills = useMemo(() => {
    const activeNames = (categories || [])
      .filter((c) => c.isActive !== false)
      .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
      .map((c) => c.name);
    const productCats = products.map((p) => p.category).filter(Boolean);
    return Array.from(new Set(['All', ...activeNames, ...productCats])).slice(0, 8);
  }, [categories, products]);

  // Dynamic published collections filtered by homepage featured selection
  const featuredCollections = useMemo(() => {
    const publishedList = (collections || [])
      .filter((c) => c.published !== false)
      .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));

    const configuredIds = homepageConfig?.featuredCollectionIds || [];
    if (configuredIds.length > 0) {
      const selected = publishedList.filter((c) => c.id && configuredIds.includes(c.id));
      if (selected.length > 0) return selected;
    }
    const flagged = publishedList.filter((c) => c.isFeaturedHome !== false);
    return flagged.length > 0 ? flagged : publishedList.slice(0, 4);
  }, [collections, homepageConfig?.featuredCollectionIds]);

  const spotlightProducts = useMemo(() => {
    if (homeCategory === 'All' && Array.isArray(homepageConfig?.featuredProductIds) && homepageConfig.featuredProductIds.length > 0) {
      const curated = homepageConfig.featuredProductIds
        .map((id) => products.find((p) => p.id === id))
        .filter((p): p is Product => Boolean(p));
      if (curated.length > 0) {
        const rest = products.filter((p) => !curated.some((c) => c.id === p.id));
        return [...curated, ...rest].slice(0, 8);
      }
    }

    const base =
      homeCategory === 'All'
        ? products
        : products.filter((p) => {
            if (p.category === homeCategory) return true;
            if (
              homeCategory === 'Paintings' &&
              (p.category.toLowerCase().includes('paint') || p.category.toLowerCase().includes('canvas'))
            ) {
              return true;
            }
            return false;
          });
    return base.slice(0, 8);
  }, [products, homeCategory, homepageConfig?.featuredProductIds]);

  const bestSellingProducts = useMemo(() => {
    const ids = homepageConfig?.bestSellingProductIds || [];
    return ids.map((id) => products.find((p) => p.id === id)).filter((p): p is Product => Boolean(p)).slice(0, 4);
  }, [products, homepageConfig?.bestSellingProductIds]);

  const newArrivalProducts = useMemo(() => {
    const ids = homepageConfig?.newArrivalProductIds || [];
    return ids.map((id) => products.find((p) => p.id === id)).filter((p): p is Product => Boolean(p)).slice(0, 4);
  }, [products, homepageConfig?.newArrivalProductIds]);

  const activePromoBanners = useMemo(
    () => (homepageConfig?.promoBanners || []).filter((b) => b.enabled && (b.title || b.imageUrl)),
    [homepageConfig?.promoBanners]
  );

  // Ordered sections from Homepage Editor
  const orderedSections = useMemo(() => {
    const sections = homepageConfig?.sections || [];
    if (sections.length === 0) {
      return [
        { id: 'hero', enabled: true, sortOrder: 1 },
        { id: 'marquee', enabled: true, sortOrder: 2 },
        { id: 'trust_strip', enabled: true, sortOrder: 3 },
        { id: 'marketplace', enabled: true, sortOrder: 4 },
        { id: 'collections', enabled: true, sortOrder: 5 },
        { id: 'makers_directory', enabled: true, sortOrder: 6 },
        { id: 'promo_banners', enabled: true, sortOrder: 7 },
        { id: 'newsletter', enabled: true, sortOrder: 8 },
      ];
    }
    return [...sections].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
  }, [homepageConfig?.sections]);

  const renderProductCard = (p: Product) => {
    const productSlug = getProductSlug(p);
    const makerTargetSlug = slugify(p.maker || 'independent-artisan');
    const wishlisted = isWishlisted(p.id);
    const isJustAdded = justAddedId === p.id;

    return (
      <div
        key={p.id}
        onClick={() => navigate(`/product/${productSlug}`)}
        className="bg-white rounded-2xl overflow-hidden card-hover border border-[#e7e0d8] flex flex-col justify-between group cursor-pointer hover:border-[#C85A32]/45"
      >
        <div>
          <div className="relative aspect-[4/3] overflow-hidden bg-[#FAF9F6]">
            <img
              src={p.image || FALLBACK_CRAFT_SVG}
              alt={`${p.title} — Handmade ${p.category} by ${p.maker}`}
              referrerPolicy="no-referrer"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = FALLBACK_CRAFT_SVG;
              }}
              className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
              loading="lazy"
            />
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleWishlist(p.id);
              }}
              aria-label={wishlisted ? `Remove ${p.title} from wishlist` : `Save ${p.title} to wishlist`}
              className={`btn-press absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center transition shadow-sm cursor-pointer ${
                wishlisted
                  ? 'bg-rose-50 text-rose-600 border border-rose-200'
                  : 'bg-white/95 text-slate-600 hover:text-rose-600 border border-[#e7e0d8]'
              }`}
            >
              <Heart className={`w-4 h-4 ${wishlisted ? 'fill-rose-500' : ''}`} />
            </button>
            {p.images && p.images.length > 1 && (
              <span className="absolute bottom-2.5 right-2.5 bg-black/65 backdrop-blur-xs text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-sm">
                <Images className="w-3 h-3" /> {p.images.length} photos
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
              <span className="truncate">Made by {p.maker}</span>
            </Link>

            <h3 className="font-bold text-base leading-snug mb-1 text-[#1E293B] line-clamp-1 group-hover:text-[#C85A32] transition">
              {p.title}
            </h3>
            <p className="text-xs text-slate-400 mb-2 line-clamp-1">{p.category}</p>

            {p.description && (
              <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed mb-2">
                {p.description}
              </p>
            )}

            {p.reviews > 0 && (
              <div className="flex items-center gap-1 mb-1">
                <span className="text-amber-500 text-xs font-bold">★ {p.rating}</span>
                <span className="text-xs text-slate-400">({p.reviews})</span>
              </div>
            )}
          </div>
        </div>

        <div className="p-4 pt-2 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-baseline gap-2">
              <p className="text-xl font-black text-[#1E293B] tabular-nums">
                {formatMoney(p.price)}
              </p>
              {p.originalPrice && p.originalPrice > p.price && (
                <span className="text-xs text-slate-400 line-through tabular-nums">
                  {formatMoney(p.originalPrice)}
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
            <button
              type="button"
              onClick={(e) => handleQuickAdd(e, p.id, p.title)}
              className={`btn-press px-3 py-2.5 rounded-full text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                isJustAdded
                  ? 'bg-emerald-600 border border-emerald-600 text-white'
                  : 'border border-[#1E293B] text-[#1E293B] hover:bg-[#1E293B] hover:text-white'
              }`}
            >
              {isJustAdded ? (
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
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                addToCart(p.id);
                navigate(`/checkout?product=${productSlug}&qty=1`);
              }}
              className="btn-press px-3 py-2.5 rounded-full bg-[#C85A32] text-white hover:bg-[#b04a25] text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Zap className="w-3.5 h-3.5 fill-current" />
              <span>Order Now</span>
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderSection = (sectionId: string) => {
    switch (sectionId) {
      case 'hero':
        return (
          <Hero
            key="hero"
            onExploreMarketplace={() => navigate('/marketplace')}
            onOpenMakerSignup={handleOpenMaker}
          />
        );

      case 'marquee':
        return <Marquee key="marquee" />;

      case 'trust_strip':
        return (
          <section key="trust_strip" aria-label="ArtisansKart Guarantees" className="max-w-7xl mx-auto px-4 md:px-8">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="bg-white rounded-2xl border border-[#e7e0d8] p-4 flex items-center gap-3 shadow-2xs">
                <div className="w-10 h-10 rounded-full bg-[#C85A32]/10 text-[#C85A32] flex items-center justify-center shrink-0">
                  <Heart className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#1E293B] truncate">90% Maker Payout</p>
                  <p className="text-[11px] text-slate-500 truncate">Of agreed base price</p>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-[#e7e0d8] p-4 flex items-center gap-3 shadow-2xs">
                <div className="w-10 h-10 rounded-full bg-[#8A9A86]/20 text-[#465743] flex items-center justify-center shrink-0">
                  <Leaf className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#1E293B] truncate">Made on Demand</p>
                  <p className="text-[11px] text-slate-500 truncate">2–4 day studio crafting</p>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-[#e7e0d8] p-4 flex items-center gap-3 shadow-2xs">
                <div className="w-10 h-10 rounded-full bg-[#1E293B]/10 text-[#1E293B] flex items-center justify-center shrink-0">
                  <Truck className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#1E293B] truncate">
                    Free Ship &gt; {formatMoney(freeThreshold)}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {formatMoney(shippingFee)} flat pan-India courier
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-[#e7e0d8] p-4 flex items-center gap-3 shadow-2xs">
                <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                  <PackageCheck className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#1E293B] truncate">Damage Protected</p>
                  <p className="text-[11px] text-slate-500 truncate">Free remake or refund</p>
                </div>
              </div>
            </div>
          </section>
        );

      case 'promo_banners':
        if (activePromoBanners.length === 0) return null;
        return (
          <section key="promo_banners" className="max-w-7xl mx-auto px-4 md:px-8 space-y-4">
            {activePromoBanners.map((banner) => (
              <div
                key={banner.id}
                className="rounded-3xl bg-[#1E293B] text-white p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6 border border-white/10 shadow-lg"
              >
                <div className="space-y-2 max-w-2xl">
                  {banner.badge && (
                    <span className="inline-block text-[10px] font-bold uppercase tracking-widest bg-[#C85A32] text-white px-3 py-1 rounded-full">
                      {banner.badge}
                    </span>
                  )}
                  <h3 className="text-2xl md:text-3xl font-black">{banner.title}</h3>
                  {banner.subtitle && (
                    <p className="text-sm text-white/75 leading-relaxed">{banner.subtitle}</p>
                  )}
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  {banner.imageUrl && (
                    <img
                      src={banner.imageUrl}
                      alt={banner.title}
                      className="w-20 h-20 rounded-2xl object-cover border border-white/20 hidden sm:block"
                    />
                  )}
                  {banner.ctaPath && banner.ctaLabel && (
                    <Link
                      to={banner.ctaPath}
                      className="btn-terracotta px-6 py-3 rounded-full text-xs md:text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap"
                    >
                      <span>{banner.ctaLabel}</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </section>
        );

      case 'marketplace':
        return (
          <section key="marketplace" className="max-w-7xl mx-auto px-4 md:px-8 space-y-12">
            <div>
              <div className="text-center mb-7">
                <span className="inline-block badge-sage px-4 py-1 rounded-full text-xs font-semibold uppercase tracking-wider mb-3">
                  Handmade With Care
                </span>
                <h2 className="text-3xl md:text-5xl font-black uppercase tracking-tight text-[#1E293B] heading-balance">
                  The Marketplace
                </h2>
                <p className="text-slate-600 mt-2 max-w-2xl mx-auto text-sm md:text-base">
                  Original handmade pieces crafted individually by independent Indian makers across studio batches.
                </p>
              </div>

              {/* Dynamic Category Filter Pills */}
              <div className="flex items-center sm:flex-wrap sm:justify-center gap-2 mb-9 overflow-x-auto no-scrollbar pb-1 px-1">
                {categoryPills.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setHomeCategory(cat)}
                    className={`pill-btn btn-press px-5 py-2 rounded-full text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                      cat === homeCategory
                        ? 'active shadow-sm'
                        : 'bg-white border border-[#e7e0d8] text-[#1E293B]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {spotlightProducts.map((p) => renderProductCard(p))}
              </div>

              <div className="text-center mt-10">
                <Link
                  to="/marketplace"
                  onClick={() => setActiveCategory(homeCategory)}
                  className="inline-flex items-center gap-2 btn-terracotta text-sm font-semibold px-8 py-3.5 rounded-full shadow-md"
                >
                  <span>Explore Full Marketplace</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {bestSellingProducts.length > 0 && (
              <div className="space-y-6 pt-4 border-t border-[#e7e0d8]">
                <div className="flex items-end justify-between">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-widest text-[#C85A32]">
                      Patron Favorites
                    </span>
                    <h3 className="text-2xl md:text-3xl font-black uppercase text-[#1E293B] mt-1">
                      Best-Selling Crafts
                    </h3>
                  </div>
                  <Link to="/marketplace" className="text-xs font-bold text-[#C85A32] hover:underline">
                    View All &rarr;
                  </Link>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {bestSellingProducts.map((p) => renderProductCard(p))}
                </div>
              </div>
            )}

            {newArrivalProducts.length > 0 && (
              <div className="space-y-6 pt-4 border-t border-[#e7e0d8]">
                <div className="flex items-end justify-between">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-widest text-[#5c6a58]">
                      Fresh Off The Workbench
                    </span>
                    <h3 className="text-2xl md:text-3xl font-black uppercase text-[#1E293B] mt-1">
                      New Arrivals
                    </h3>
                  </div>
                  <Link to="/marketplace" className="text-xs font-bold text-[#C85A32] hover:underline">
                    Explore Catalog &rarr;
                  </Link>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {newArrivalProducts.map((p) => renderProductCard(p))}
                </div>
              </div>
            )}
          </section>
        );

      case 'collections':
        return (
          <section
            key="collections"
            className="bg-[#1E293B] rounded-[2.5rem] md:rounded-[3.5rem] px-4 md:px-10 py-16 md:py-22 text-white mx-2 sm:mx-4 md:mx-6 overflow-hidden"
          >
            <div className="max-w-6xl mx-auto">
              <div className="text-center mb-12 md:mb-14">
                <span className="text-[#8A9A86] text-xs font-semibold uppercase tracking-widest">
                  Curated Series
                </span>
                <h2
                  className="font-black uppercase text-white tracking-tight mt-2 heading-balance"
                  style={{ fontSize: 'clamp(2.25rem, 6vw, 4.5rem)', lineHeight: 1 }}
                >
                  Collections
                </h2>
                <p className="text-white/70 text-sm md:text-base max-w-xl mx-auto mt-3">
                  Terracotta ceramics, hand-hooked crochet florals, folk art paper goods, and crafted accessories from verified Indian studios.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8">
                {featuredCollections.map((c, idx) => {
                  const targetCategory = c.category || c.cat || 'All';
                  const numLabel = c.n || String(idx + 1).padStart(2, '0');
                  const coverPrimary = c.img1 || c.coverImage || c.featuredImage || FALLBACK_CRAFT_SVG;
                  const coverSecondary = c.img2 || c.featuredImage || coverPrimary;
                  const coverMain = c.img3 || c.coverImage || c.featuredImage || coverPrimary;

                  return (
                    <div
                      key={c.id || c.title || idx}
                      className="rounded-[2rem] border-2 border-white/15 bg-[#1E293B] p-5 md:p-7 shadow-2xl flex flex-col justify-between hover:border-white/30 transition"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                          <div className="flex items-center gap-3.5">
                            <span className="text-white font-black text-3xl md:text-4xl leading-none tabular-nums">
                              {numLabel}
                            </span>
                            <div>
                              <p className="text-[#8A9A86] text-[11px] uppercase tracking-widest font-semibold">
                                {c.cat || c.category || 'Curated'}
                              </p>
                              <h3 className="text-white text-lg md:text-xl font-bold">{c.title}</h3>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveCategory(targetCategory);
                              navigate(`/marketplace?category=${encodeURIComponent(targetCategory)}`);
                            }}
                            className="btn-press border-2 border-white/40 text-white rounded-full px-5 py-2 text-xs font-semibold uppercase tracking-wider hover:bg-white/10 transition cursor-pointer"
                          >
                            Shop Category
                          </button>
                        </div>
                        <p className="text-white/65 text-xs md:text-sm mb-5 leading-relaxed">{c.desc}</p>
                      </div>

                      <div className="flex gap-3 h-[190px] sm:h-[220px]">
                        <div className="w-2/5 flex flex-col gap-3">
                          <img
                            src={coverPrimary}
                            alt={c.title}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).src = FALLBACK_CRAFT_SVG;
                            }}
                            className="rounded-[1.25rem] object-cover w-full h-[44%]"
                          />
                          <img
                            src={coverSecondary}
                            alt={c.title}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).src = FALLBACK_CRAFT_SVG;
                            }}
                            className="rounded-[1.25rem] object-cover w-full h-[56%]"
                          />
                        </div>
                        <div className="w-3/5">
                          <img
                            src={coverMain}
                            alt={c.title}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).src = FALLBACK_CRAFT_SVG;
                            }}
                            className="rounded-[1.25rem] object-cover w-full h-full"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="text-center mt-10 flex flex-wrap justify-center gap-3">
                <Link
                  to="/collections"
                  className="btn-terracotta text-sm font-semibold px-7 py-3.5 rounded-full inline-flex items-center gap-2 shadow-lg"
                >
                  <span>Browse Curated Collections</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/track"
                  className="btn-press bg-white/10 hover:bg-white/20 text-white border border-white/25 text-sm font-semibold px-7 py-3.5 rounded-full transition"
                >
                  Track Existing Order
                </Link>
              </div>
            </div>
          </section>
        );

      case 'makers_directory':
        if (featuredMakers.length === 0) return null;
        return (
          <section key="makers_directory" className="max-w-7xl mx-auto px-4 md:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <span className="text-xs font-semibold uppercase tracking-widest text-[#5c6a58]">
                  Independent Craft Studios
                </span>
                <h2 className="text-3xl md:text-4xl font-black uppercase text-[#1E293B] mt-1">
                  Featured Makers
                </h2>
              </div>
              <Link
                to="/makers"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#e7e0d8] bg-white text-xs sm:text-sm font-bold text-[#1E293B] hover:border-[#C85A32] hover:text-[#C85A32] transition self-start sm:self-auto"
              >
                <span>Meet All Makers</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {featuredMakers.map((maker) => {
                const showPersonalPhoto = Boolean(maker.avatarUrl && !maker.hidePhoto);
                const showStudioLogo = Boolean(maker.hidePhoto && maker.studioLogoUrl);
                return (
                  <Link
                    key={maker.id || maker.slug}
                    to={`/makers/${maker.slug}`}
                    className="group bg-white rounded-2xl border border-[#e7e0d8] p-6 hover:border-[#C85A32]/50 card-hover flex flex-col justify-between space-y-4"
                  >
                    <div className="flex items-center gap-4">
                      {showPersonalPhoto ? (
                        <img
                          src={maker.avatarUrl}
                          alt={maker.name}
                          className="w-14 h-14 rounded-full object-cover border border-[#e7e0d8] shrink-0"
                          referrerPolicy="no-referrer"
                        />
                      ) : showStudioLogo ? (
                        <img
                          src={maker.studioLogoUrl}
                          alt={maker.studio}
                          className="w-14 h-14 rounded-full object-cover border border-[#e7e0d8] shrink-0"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-full bg-[#C85A32]/10 border border-[#C85A32]/20 text-[#C85A32] text-2xl font-black flex items-center justify-center shrink-0">
                          {maker.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#C85A32]">
                          {maker.craftSpecialty}
                        </span>
                        <h3 className="text-xl font-bold text-[#1E293B] group-hover:text-[#C85A32] transition truncate">
                          {maker.name}
                        </h3>
                        <p className="text-xs text-slate-500 flex items-center gap-1 truncate">
                          <Building2 className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{maker.studio}</span>
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#f0eae1] flex items-center justify-between text-xs font-bold text-slate-700 group-hover:text-[#C85A32] transition">
                      <span>
                        {maker.productsCount} {maker.productsCount === 1 ? 'Craft Listed' : 'Crafts Listed'}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        Visit Studio <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        );

      case 'newsletter':
        return (
          <React.Fragment key="newsletter">
            {/* Fair Pricing & How It Works Section */}
            <section className="max-w-7xl mx-auto px-4 md:px-8">
              <div className="bg-white rounded-[2.5rem] border border-[#e7e0d8] p-6 sm:p-10 md:p-14 shadow-xs">
                <div className="text-center max-w-2xl mx-auto mb-10">
                  <span className="inline-block badge-sage px-4 py-1 rounded-full text-xs font-semibold uppercase tracking-widest mb-3">
                    Fair Pricing &amp; Transparency
                  </span>
                  <h2 className="text-3xl md:text-5xl font-black uppercase text-[#1E293B] heading-balance">
                    How ArtisansKart Works
                  </h2>
                  <p className="text-slate-600 mt-3 text-sm md:text-base leading-relaxed">
                    Makers receive 90% of their agreed base price, subject to the finalized commercial agreement. Storefront pricing transparently reflects packaging, pan-India courier fulfillment, and platform operations.
                  </p>
                </div>

                <div className="grid md:grid-cols-3 gap-6">
                  <div className="bg-[#FAF9F6] rounded-2xl p-6 border border-[#e7e0d8]">
                    <div className="w-11 h-11 rounded-full bg-[#C85A32]/10 flex items-center justify-center text-[#C85A32] mb-4">
                      <Heart className="w-5 h-5" />
                    </div>
                    <h3 className="text-lg font-bold text-[#1E293B] mb-2">90% Agreed Base Price</h3>
                    <p className="text-slate-600 text-sm leading-relaxed">
                      Makers set and confirm their craft base price upfront and receive 90% of that agreed amount upon order fulfillment.
                    </p>
                  </div>

                  <div className="bg-[#FAF9F6] rounded-2xl p-6 border border-[#e7e0d8]">
                    <div className="w-11 h-11 rounded-full bg-[#8A9A86]/20 flex items-center justify-center text-[#5c6a58] mb-4">
                      <Leaf className="w-5 h-5" />
                    </div>
                    <h3 className="text-lg font-bold text-[#1E293B] mb-2">Made-On-Demand Craftsmanship</h3>
                    <p className="text-slate-600 text-sm leading-relaxed">
                      Every piece is handcrafted individually in studio batches without factory deadstock, typically ready for dispatch in 2–4 working days.
                    </p>
                  </div>

                  <div className="bg-[#FAF9F6] rounded-2xl p-6 border border-[#e7e0d8]">
                    <div className="w-11 h-11 rounded-full bg-[#1E293B]/10 flex items-center justify-center text-[#1E293B] mb-4">
                      <Truck className="w-5 h-5" />
                    </div>
                    <h3 className="text-lg font-bold text-[#1E293B] mb-2">Clear Shipping &amp; Safe Transit</h3>
                    <p className="text-slate-600 text-sm leading-relaxed">
                      Pan-India NimbusPost courier delivery ({formatMoney(shippingFee)} flat, free over{' '}
                      {formatMoney(freeThreshold)}) plus {formatMoney(packagingFee)} protective packaging with remake or refund protection against transit damage.
                    </p>
                  </div>
                </div>

                <div className="text-center mt-10 flex flex-wrap justify-center gap-3">
                  <Link
                    to="/how-it-works"
                    className="btn-terracotta inline-flex items-center gap-2 text-sm font-semibold px-7 py-3 rounded-full"
                  >
                    <span>See 5-Step Process</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/about"
                    className="btn-press inline-flex items-center gap-2 bg-white border border-[#e7e0d8] hover:border-[#1E293B] text-sm font-semibold text-[#1E293B] px-7 py-3 rounded-full transition"
                  >
                    <span>About ArtisansKart</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </section>

            {/* Genuine Customer Reviews (Only rendered when authentic reviews exist) */}
            {recentReviews.length > 0 && (
              <section className="max-w-7xl mx-auto px-4 md:px-8">
                <div className="mb-8">
                  <span className="text-xs font-semibold uppercase tracking-widest text-[#C85A32]">
                    Patron Stories
                  </span>
                  <h2 className="text-3xl font-black uppercase text-[#1E293B] mt-1">
                    Recent Customer Reviews
                  </h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {recentReviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="bg-white rounded-2xl border border-[#e7e0d8] p-6 space-y-3 shadow-xs"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-1 text-amber-500">
                          {Array.from({ length: Math.round(rev.rating) }).map((_, i) => (
                            <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          ))}
                        </div>
                        {rev.verifiedPurchase && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                            <ShieldCheck className="w-3.5 h-3.5" /> Verified Buyer
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-slate-600 leading-relaxed">&ldquo;{rev.comment}&rdquo;</p>
                      <div className="pt-2 border-t border-[#f0eae1] text-xs">
                        <span className="font-bold text-[#1E293B]">{rev.authorName}</span>
                        {rev.authorCity && <span className="text-slate-400"> • {rev.authorCity}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Become a Maker CTA */}
            <section className="max-w-7xl mx-auto px-4 md:px-8 pb-10">
              <div className="bg-linear-to-br from-[#FAF9F6] to-[#f4ebe1] rounded-[2.5rem] border border-[#e7e0d8] p-8 md:p-12 flex flex-col md:flex-row items-center justify-between gap-8">
                <div className="max-w-xl">
                  <span className="text-xs font-semibold uppercase tracking-widest text-[#5c6a58]">
                    Partner With Us
                  </span>
                  <h2 className="text-2xl md:text-3xl font-black uppercase text-[#1E293B] mt-2 mb-3 heading-balance">
                    Are you an independent maker or craft studio?
                  </h2>
                  <p className="text-slate-600 text-sm leading-relaxed">
                    Showcase your pottery, crochet work, jewelry, and handmade art across India. ArtisansKart manages Razorpay payments, patron support, and NimbusPost courier pickup while you focus on creating.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={handleOpenMaker}
                    className="btn-terracotta text-xs md:text-sm font-semibold px-7 py-3.5 rounded-full flex items-center gap-2 cursor-pointer shadow-md"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Apply as Maker</span>
                  </button>
                  <Link
                    to="/makers"
                    className="btn-press bg-white border border-[#e7e0d8] text-[#1E293B] hover:border-[#1E293B] text-xs md:text-sm font-semibold px-7 py-3.5 rounded-full transition"
                  >
                    View Creator Directory
                  </Link>
                </div>
              </div>
            </section>
          </React.Fragment>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-14 md:space-y-20">
      <SEO
        title="ArtisansKart — Discover Unique Handmade Products Online in India"
        description={`Discover authentic handmade crafts, ceramic tableware, crochet gifts, accessories, and home decor crafted by independent Indian artisans. Free pan-India shipping above ${formatMoney(freeThreshold)}.`}
        canonicalPath="/"
      />

      {orderedSections
        .filter((s) => s.enabled !== false)
        .map((s) => renderSection(s.id))}
    </div>
  );
};
