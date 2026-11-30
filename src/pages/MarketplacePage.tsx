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
} from 'lucide-react';
import { CATEGORIES } from '../data';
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
  } = useApp();

  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [priceRange, setPriceRange] = useState<PriceRangeOption>('all');
  const [savedOnly, setSavedOnly] = useState(searchParams.get('saved') === 'true');
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  // Sync URL query params (`?category=...` & `?saved=true`)
  useEffect(() => {
    const catParam = searchParams.get('category');
    if (catParam) {
      setActiveCategory(catParam);
    }
    setSavedOnly(searchParams.get('saved') === 'true');
  }, [searchParams, setActiveCategory]);

  const allCategories = useMemo(() => {
    const dynamicTypes = products.map((p) => p.category).filter(Boolean);
    return Array.from(new Set([...CATEGORIES, ...dynamicTypes]));
  }, [products]);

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

  const formatINR = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');

  const handleToggleSavedOnly = () => {
    const next = !savedOnly;
    setSavedOnly(next);
    const nextParams = new URLSearchParams(searchParams);
    if (next) nextParams.set('saved', 'true');
    else nextParams.delete('saved');
    setSearchParams(nextParams, { replace: true });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-10 space-y-8">
      <SEO
        title="Buy Handmade Crafts & Unique Gifts Online in India | ArtisansKart"
        description="Explore authentic handmade crafts, home decor, clay art, crochet items, and handmade accessories created by independent Indian artisans. Free shipping above ₹499."
        canonicalPath="/marketplace"
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Marketplace', path: '/marketplace' },
        ]}
      />

      {/* Marketplace Header */}
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <span className="text-xs font-semibold uppercase tracking-widest text-[#5c6a58]">
          Artisan Crafts Catalog
        </span>
        <h1 className="font-display text-3xl md:text-5xl font-bold text-[#1E293B]">
          The Marketplace
        </h1>
        <p className="text-slate-600 text-sm md:text-base leading-relaxed">
          Authentic pieces crafted on demand by independent Indian makers, shipped pan-India with transparent fair-trade support.
        </p>
      </div>

      {/* Discovery Controls: Search, Price, Sort, Wishlist */}
      <div className="bg-white rounded-2xl border border-[#e7e0d8] p-4 sm:p-5 space-y-4 shadow-xs">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          {/* Search Input with Live Dropdown Suggestions */}
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => setTimeout(() => setIsSearchFocused(false), 180)}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search handmade clay, crochet, paintings, or maker..."
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#e7e0d8] text-sm focus:outline-none focus:border-[#C85A32]"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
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
                      className="w-9 h-9 rounded-lg object-cover bg-slate-100 shrink-0"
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
              className="w-full px-3 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#e7e0d8] text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#C85A32]"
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
              className="w-full px-3 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#e7e0d8] text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#C85A32]"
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
              className={`w-full py-2.5 px-3 rounded-xl text-xs font-semibold border transition flex items-center justify-center gap-1.5 cursor-pointer ${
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

        {/* Category Tabs */}
        <div id="categoryPills" className="flex flex-wrap gap-2 pt-2 border-t border-[#f0eae1]">
          {allCategories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setActiveCategory(c)}
              className={`pill-btn px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition ${
                c === activeCategory
                  ? 'active'
                  : 'bg-[#FAF9F6] border border-[#e7e0d8] text-[#1E293B] hover:border-[#C85A32]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        {/* Results Meta Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 text-xs text-slate-500 border-t border-[#f0eae1]">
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

      {/* Product Grid */}
      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filtered.map((p) => {
            const productSlug = getProductSlug(p);
            const makerSlug = slugify(p.maker || 'independent-artisan');
            const wishlisted = isWishlisted(p.id);

            return (
              <div
                key={p.id}
                onClick={() => navigate(`/product/${productSlug}`)}
                className="product-card group bg-white rounded-2xl overflow-hidden border border-[#e7e0d8] shadow-xs flex flex-col cursor-pointer"
              >
                <div className="relative aspect-square overflow-hidden bg-[#FAF9F6]">
                  <img
                    src={p.image || FALLBACK_CRAFT_SVG}
                    alt={`${p.title} — Handmade ${p.category} by ${p.maker}`}
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = FALLBACK_CRAFT_SVG;
                    }}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleWishlist(p.id);
                    }}
                    aria-label={wishlisted ? `Remove ${p.title} from wishlist` : `Save ${p.title} to wishlist`}
                    className={`absolute top-3 right-3 w-10 h-10 rounded-full flex items-center justify-center transition shadow-xs cursor-pointer ${
                      wishlisted
                        ? 'bg-rose-50 text-rose-600 border border-rose-200'
                        : 'bg-white/90 text-slate-600 hover:text-rose-600 border border-[#e7e0d8]'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${wishlisted ? 'fill-rose-500' : ''}`} />
                  </button>
                </div>

                <div className="p-4 sm:p-5 flex flex-col flex-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5c6a58]">
                    {p.category}
                  </span>

                  <h3 className="font-bold text-[#1E293B] text-base mt-1 mb-1 line-clamp-1 group-hover:text-[#C85A32] transition">
                    {p.title}
                  </h3>

                  <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-3">
                    <User className="w-3.5 h-3.5 text-[#C85A32] shrink-0" />
                    <Link
                      to={`/makers/${makerSlug}`}
                      onClick={(e) => e.stopPropagation()}
                      className="font-medium text-slate-700 hover:text-[#C85A32] hover:underline truncate"
                    >
                      {p.maker}
                    </Link>
                    {p.reviews > 0 && (
                      <>
                        <span className="text-slate-300">•</span>
                        <span className="text-amber-600 font-semibold shrink-0">
                          ★ {p.rating} ({p.reviews})
                        </span>
                      </>
                    )}
                  </div>

                  <div className="mt-auto pt-3 border-t border-[#f0eae1] flex items-center justify-between">
                    <div>
                      <span className="text-[11px] text-slate-400 block">Price</span>
                      <span className="text-lg font-black text-[#1E293B] tabular-nums">
                        {formatINR(p.price)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        addToCart(p.id);
                        showToast(`Added "${p.title}" to cart!`, 'shopping-cart');
                      }}
                      className="w-11 h-11 rounded-xl bg-[#1E293B] text-white flex items-center justify-center hover:bg-[#C85A32] transition cursor-pointer shadow-xs"
                      aria-label={`Add ${p.title} to cart`}
                    >
                      <ShoppingCart className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-12 text-center border border-[#e7e0d8] max-w-lg mx-auto">
          <div className="w-14 h-14 rounded-2xl bg-[#FAF9F6] text-slate-400 flex items-center justify-center mx-auto mb-4 border border-[#e7e0d8]">
            <Search className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold text-[#1E293B] mb-2">No matching crafts found</h3>
          <p className="text-slate-500 text-sm mb-6">
            Try clearing your search, price range, or saved wishlist filter to view other artisan creations.
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveCategory('All');
              setSearchTerm('');
              setPriceRange('all');
              setSortBy('featured');
              if (savedOnly) handleToggleSavedOnly();
            }}
            className="btn-terracotta text-xs md:text-sm font-semibold px-5 py-3 rounded-xl cursor-pointer"
          >
            Reset All Filters
          </button>
        </div>
      )}
    </div>
  );
};
