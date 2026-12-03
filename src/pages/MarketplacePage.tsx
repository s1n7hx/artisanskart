import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  User,
  ShoppingCart,
  Search,
  X,
  Heart,
  SlidersHorizontal,
  ArrowUpDown,
  Zap,
  Images,
  Check,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getProductSlug, slugify } from '../types';
import { SEO } from '../components/SEO';

const FALLBACK_CRAFT_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600"><rect width="600" height="600" fill="#FAF9F6"/><circle cx="300" cy="270" r="72" fill="#E7E0D8"/><text x="300" y="395" text-anchor="middle" font-family="sans-serif" font-size="18" fill="#64748B">Handcrafted Creation</text></svg>`
  );

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'rating';
type PriceRangeOption = 'all' | 'under-300' | '300-600' | 'above-600';

export const MarketplacePage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    products,
    activeCategory,
    setActiveCategory,
    searchTerm,
    setSearchTerm,
    addToCart,
    cartCount,
    setIsCartOpen,
    wishlist,
    wishlistCount,
    toggleWishlist,
    isWishlisted,
    showToast,
    categories: cmsCategories,
    websiteSettings,
  } = useApp();

  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [priceRange, setPriceRange] = useState<PriceRangeOption>('all');
  const [savedOnly, setSavedOnly] = useState(searchParams.get('saved') === 'true');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [justAddedId, setJustAddedId] = useState<number | null>(null);

  // Sync URL query params (`?category=...` & `?saved=true`)
  useEffect(() => {
    const catParam = searchParams.get('category');
    if (catParam) {
      setActiveCategory(catParam);
    }
    setSavedOnly(searchParams.get('saved') === 'true');
  }, [searchParams, setActiveCategory]);

  const allCategories = useMemo(() => {
    const activeCmsNames = (cmsCategories || [])
      .filter((c) => c.isActive !== false)
      .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
      .map((c) => c.name);
    const dynamicTypes = products.map((p) => p.category).filter(Boolean);
    return Array.from(new Set(['All', ...activeCmsNames, ...dynamicTypes]));
  }, [products, cmsCategories]);

  const term = searchTerm.trim().toLowerCase();

  // Instant search suggestions (max 5 products)
  const searchSuggestions = useMemo(() => {
    if (!term || term.length < 2) return [];
    return products
      .filter(
        (p) =>
          p.title.toLowerCase().includes(term) ||
          p.maker.toLowerCase().includes(term) ||
          p.category.toLowerCase().includes(term)
      )
      .slice(0, 5);
  }, [products, term]);

  const filtered = useMemo(() => {
    const base = products.filter((p) => {
      if (savedOnly && !wishlist.includes(p.id)) {
        return false;
      }

      const catOk =
        activeCategory === 'All' ||
        p.category === activeCategory ||
        (activeCategory === 'Paintings' &&
          (p.category.toLowerCase().includes('paint') || p.category.toLowerCase().includes('canvas'))) ||
        (activeCategory === 'Other Crafts' &&
          !['Clay Crafts', 'Hand-painted Cards', 'Paintings', 'Accessories', 'Keychains'].includes(
            p.category
          ));

      const searchOk =
        !term ||
        p.title.toLowerCase().includes(term) ||
        p.category.toLowerCase().includes(term) ||
        p.maker.toLowerCase().includes(term) ||
        (p.school || '').toLowerCase().includes(term) ||
        (p.description || '').toLowerCase().includes(term);

      let priceOk = true;
      if (priceRange === 'under-300') priceOk = p.price < 300;
      else if (priceRange === '300-600') priceOk = p.price >= 300 && p.price <= 600;
      else if (priceRange === 'above-600') priceOk = p.price > 600;

      return catOk && searchOk && priceOk;
    });

    if (sortBy === 'price-asc') {
      return [...base].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...base].sort((a, b) => b.price - a.price);
    }
    if (sortBy === 'rating') {
      return [...base].sort((a, b) => b.rating - a.rating || b.reviews - a.reviews);
    }
    return base;
  }, [products, savedOnly, wishlist, activeCategory, term, priceRange, sortBy]);

  const currencySymbol = websiteSettings?.currencySymbol || '₹';
  const freeShippingThreshold = Number(websiteSettings?.freeShippingThreshold ?? 499);
  const formatINR = (n: number) => `${currencySymbol}${Math.round(n).toLocaleString('en-IN')}`;

  const handleToggleSavedOnly = () => {
    const next = !savedOnly;
    setSavedOnly(next);
    const nextParams = new URLSearchParams(searchParams);
    if (next) nextParams.set('saved', 'true');
    else nextParams.delete('saved');
    setSearchParams(nextParams, { replace: true });
  };

  const handleResetFilters = () => {
    setActiveCategory('All');
    setSearchTerm('');
    setPriceRange('all');
    setSortBy('featured');
    if (savedOnly) handleToggleSavedOnly();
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

  const hasActiveFilter =
    activeCategory !== 'All' || Boolean(term) || priceRange !== 'all' || sortBy !== 'featured' || savedOnly;

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 md:py-10 space-y-7">
      <SEO
        title="Buy Handmade Crafts & Unique Gifts Online in India | ArtisansKart"
        description={`Explore authentic handmade crafts, home decor, clay art, crochet items, and handmade accessories created by independent Indian artisans. Free shipping above ${formatINR(freeShippingThreshold)}.`}
        canonicalPath="/marketplace"
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Marketplace', path: '/marketplace' },
        ]}
      />

      {/* Classic Bold Marketplace Header */}
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <span className="inline-block badge-sage px-4 py-1 rounded-full text-xs font-semibold uppercase tracking-widest">
          Artisan Crafts Catalog
        </span>
        <h1 className="text-3xl md:text-5xl font-black uppercase text-[#1E293B] tracking-tight heading-balance">
          The Marketplace
        </h1>
        <p className="text-slate-600 text-sm md:text-base leading-relaxed">
          Authentic pieces crafted on demand by independent Indian makers, shipped pan-India with transparent fair-trade support.
        </p>
      </div>

      {/* Category Pills (Smooth horizontal scroll on mobile, centered wrap on desktop) */}
      <div
        id="categoryPills"
        className="flex items-center sm:flex-wrap sm:justify-center gap-2 overflow-x-auto no-scrollbar pb-1 px-1"
      >
        {allCategories.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setActiveCategory(c)}
            className={`pill-btn btn-press px-5 py-2 rounded-full text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
              c === activeCategory
                ? 'active shadow-sm'
                : 'bg-white border border-[#e7e0d8] text-[#1E293B]'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Discovery Controls: Search, Price, Sort, Wishlist */}
      <div className="bg-white rounded-3xl border border-[#e7e0d8] p-4 sm:p-5 space-y-3 shadow-xs">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          {/* Search Input with Live Dropdown Suggestions */}
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => setTimeout(() => setIsSearchFocused(false), 180)}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search handmade clay, crochet, paintings, or maker..."
              className="w-full pl-10 pr-9 py-2.5 rounded-full bg-[#FAF9F6] border border-[#e7e0d8] text-sm focus:outline-none focus:border-[#C85A32]"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                aria-label="Clear search"
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            {isSearchFocused && searchSuggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-[#e7e0d8] rounded-2xl shadow-xl z-30 overflow-hidden divide-y divide-[#f0eae1]">
                {searchSuggestions.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onMouseDown={() => navigate(`/product/${getProductSlug(s)}`)}
                    className="w-full px-3.5 py-2.5 flex items-center gap-3 hover:bg-[#FAF9F6] text-left cursor-pointer"
                  >
                    <img
                      src={s.image || FALLBACK_CRAFT_SVG}
                      alt={s.title}
                      className="w-9 h-9 rounded-full object-cover bg-slate-100 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-[#1E293B] truncate">{s.title}</p>
                      <p className="text-[11px] text-slate-500 truncate">
                        by {s.maker} • {s.category}
                      </p>
                    </div>
                    <span className="text-xs font-black text-[#C85A32] tabular-nums shrink-0">
                      {formatINR(s.price)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Price Range Select */}
          <div className="md:col-span-3 flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-slate-400 shrink-0 hidden sm:block" />
            <select
              aria-label="Filter by price range"
              value={priceRange}
              onChange={(e) => setPriceRange(e.target.value as PriceRangeOption)}
              className="w-full px-4 py-2.5 rounded-full bg-[#FAF9F6] border border-[#e7e0d8] text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#C85A32] cursor-pointer"
            >
              <option value="all">All Prices</option>
              <option value="under-300">Under ₹300</option>
              <option value="300-600">₹300 – ₹600</option>
              <option value="above-600">Above ₹600</option>
            </select>
          </div>

          {/* Sort Select */}
          <div className="md:col-span-2 flex items-center gap-2">
            <ArrowUpDown className="w-4 h-4 text-slate-400 shrink-0 hidden sm:block" />
            <select
              aria-label="Sort creations"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="w-full px-4 py-2.5 rounded-full bg-[#FAF9F6] border border-[#e7e0d8] text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#C85A32] cursor-pointer"
            >
              <option value="featured">Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>
          </div>

          {/* Saved Wishlist Filter */}
          <div className="md:col-span-2">
            <button
              type="button"
              onClick={handleToggleSavedOnly}
              className={`btn-press w-full py-2.5 px-4 rounded-full text-xs font-semibold border transition flex items-center justify-center gap-1.5 cursor-pointer ${
                savedOnly
                  ? 'bg-rose-50 border-rose-300 text-rose-700'
                  : 'bg-[#FAF9F6] border-[#e7e0d8] text-slate-700 hover:border-[#C85A32]'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${savedOnly ? 'fill-rose-500 text-rose-500' : ''}`} />
              <span>Saved ({wishlistCount})</span>
            </button>
          </div>
        </div>

        {/* Results Meta Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs text-slate-500 border-t border-[#f0eae1]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-slate-800 tabular-nums">{filtered.length} creations</span>
            <span>in {activeCategory}</span>
            {savedOnly && <span className="text-rose-600 font-semibold">• Wishlist Only</span>}
            {priceRange !== 'all' && (
              <span className="text-[#C85A32] font-semibold">
                •{' '}
                {priceRange === 'under-300'
                  ? 'Under ₹300'
                  : priceRange === '300-600'
                  ? '₹300–₹600'
                  : 'Above ₹600'}
              </span>
            )}
            {hasActiveFilter && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#C85A32] hover:underline ml-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            )}
          </div>

          {cartCount > 0 && (
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="text-xs font-bold text-[#C85A32] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>{cartCount} item(s) in cart →</span>
            </button>
          )}
        </div>
      </div>

      {/* Classic Product Grid */}
      {filtered.length > 0 ? (
        <div id="productGrid" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filtered.map((p) => {
            const productSlug = getProductSlug(p);
            const makerSlug = slugify(p.maker || 'independent-artisan');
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
                      to={`/makers/${makerSlug}`}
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
                    <p className="text-xl font-black text-[#1E293B] tabular-nums">
                      {formatINR(p.price)}
                    </p>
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
          })}
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-12 text-center border border-[#e7e0d8] max-w-lg mx-auto">
          <div className="w-14 h-14 rounded-full bg-[#FAF9F6] text-slate-400 flex items-center justify-center mx-auto mb-4 border border-[#e7e0d8]">
            <Search className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold text-[#1E293B] mb-2">No matching crafts found</h3>
          <p className="text-slate-500 text-sm mb-6">
            Try clearing your search, price range, or saved wishlist filter to view other artisan creations.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="btn-terracotta text-xs md:text-sm font-semibold px-7 py-3 rounded-full cursor-pointer"
          >
            Reset All Filters
          </button>
        </div>
      )}
    </div>
  );
};
