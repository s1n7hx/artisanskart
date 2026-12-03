import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Building2,
  Heart,
  Package,
  Search,
  ShoppingCart,
  Sparkles,
  Star,
  User,
  Zap,
  Check,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  fetchPublicMakerBySlug,
  fetchPublicMakers,
  PublicMakerStorefront,
} from '../services/supabase';
import { getProductSlug, slugify } from '../types';
import { SEO } from '../components/SEO';

const FALLBACK_CRAFT_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600"><rect width="600" height="600" fill="#FAF9F6"/><circle cx="300" cy="270" r="72" fill="#E7E0D8"/><text x="300" y="395" text-anchor="middle" font-family="sans-serif" font-size="18" fill="#64748B">Handcrafted Creation</text></svg>`
  );

export const MakerStorefrontPage: React.FC = () => {
  const { makerSlug } = useParams<{ makerSlug?: string }>();
  const navigate = useNavigate();
  const { products, addToCart, toggleWishlist, isWishlisted, showToast, websiteSettings } = useApp();
  const currencySymbol = websiteSettings?.currencySymbol || '₹';

  const [makers, setMakers] = useState<PublicMakerStorefront[]>([]);
  const [selectedMaker, setSelectedMaker] = useState<PublicMakerStorefront | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategoryFilter, setActiveCategoryFilter] = useState('All');
  const [justAddedId, setJustAddedId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setNotFound(false);
    setActiveCategoryFilter('All');

    if (makerSlug) {
      fetchPublicMakerBySlug(makerSlug)
        .then((res) => {
          if (!active) return;
          if (!res) {
            setNotFound(true);
            setSelectedMaker(null);
          } else {
            setSelectedMaker(res);
          }
        })
        .catch(() => {
          if (active) setNotFound(true);
        })
        .finally(() => {
          if (active) setIsLoading(false);
        });
    } else {
      fetchPublicMakers()
        .then((list) => {
          if (active) setMakers(list);
        })
        .catch(() => {
          if (active) setMakers([]);
        })
        .finally(() => {
          if (active) setIsLoading(false);
        });
    }

    return () => {
      active = false;
    };
  }, [makerSlug, products]);

  const formatINR = (n: number) => `${currencySymbol}${Math.round(n).toLocaleString('en-IN')}`;

  const handleQuickAdd = (e: React.MouseEvent, id: number, title: string) => {
    e.stopPropagation();
    addToCart(id);
    setJustAddedId(id);
    showToast(`Added "${title}" to cart!`, 'shopping-cart');
    setTimeout(() => {
      setJustAddedId((curr) => (curr === id ? null : curr));
    }, 1400);
  };

  const filteredMakers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return makers.filter((m) => {
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.studio.toLowerCase().includes(q) ||
        m.craftSpecialty.toLowerCase().includes(q) ||
        m.categories.some((c) => c.toLowerCase().includes(q))
      );
    });
  }, [makers, searchQuery]);

  const makerFilteredProducts = useMemo(() => {
    if (!selectedMaker) return [];
    if (activeCategoryFilter === 'All') return selectedMaker.products;
    return selectedMaker.products.filter((p) => p.category === activeCategoryFilter);
  }, [selectedMaker, activeCategoryFilter]);

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8 animate-pulse">
        <div className="h-10 w-64 bg-[#e7e0d8]/60 rounded-full" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 rounded-3xl bg-white border border-[#e7e0d8]" />
          ))}
        </div>
      </div>
    );
  }

  // Individual Maker Storefront Route (/makers/:makerSlug)
  if (makerSlug) {
    if (notFound || !selectedMaker) {
      return (
        <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-5">
          <SEO
            title="Maker Studio Not Found | ArtisansKart"
            description="The independent craft studio you are looking for could not be located."
            canonicalPath={`/makers/${makerSlug}`}
            noIndex
          />
          <div className="w-16 h-16 rounded-full bg-amber-50 text-[#C85A32] border border-amber-200 flex items-center justify-center mx-auto">
            <User className="w-8 h-8" />
          </div>
          <h1 className="text-3xl font-black uppercase text-[#1E293B]">Maker Storefront Not Found</h1>
          <p className="text-sm text-slate-600">
            This creator storefront may have changed or moved. Explore all active independent studios on ArtisansKart.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link
              to="/makers"
              className="btn-terracotta px-6 py-3 rounded-full text-xs font-bold transition"
            >
              Browse All Makers
            </Link>
            <Link
              to="/marketplace"
              className="px-6 py-3 rounded-full border border-[#e7e0d8] text-slate-700 text-xs font-bold hover:bg-white transition"
            >
              Back to Marketplace
            </Link>
          </div>
        </div>
      );
    }

    const makerCategories = ['All', ...selectedMaker.categories];
    const showMakerAvatar = Boolean(selectedMaker.avatarUrl && !selectedMaker.hidePhoto);
    const makerSchema = {
      '@type': 'Person',
      name: selectedMaker.name,
      description:
        selectedMaker.bio ||
        `${selectedMaker.name} creates handmade ${selectedMaker.craftSpecialty} at ${selectedMaker.studio} on ArtisansKart.`,
      url: `https://artisanskart.in/makers/${selectedMaker.slug}`,
      affiliation: {
        '@type': 'Organization',
        name: selectedMaker.studio || 'ArtisansKart Independent Craft Studio',
      },
    };

    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
        <SEO
          title={`${selectedMaker.name} — Handmade ${selectedMaker.craftSpecialty} Studio | ArtisansKart`}
          description={
            selectedMaker.bio
              ? `${selectedMaker.bio.slice(0, 145)} Shop authentic handmade creations by ${selectedMaker.name} on ArtisansKart.`
              : `Explore authentic handmade ${selectedMaker.craftSpecialty} creations crafted by ${selectedMaker.name} (${selectedMaker.studio}) on ArtisansKart.`
          }
          canonicalPath={`/makers/${selectedMaker.slug}`}
          ogImage={showMakerAvatar ? selectedMaker.avatarUrl : selectedMaker.products[0]?.image}
          schema={makerSchema}
          breadcrumbs={[
            { name: 'Home', path: '/' },
            { name: 'Makers', path: '/makers' },
            { name: selectedMaker.name, path: `/makers/${selectedMaker.slug}` },
          ]}
        />

        {/* Back breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex items-center justify-between text-xs text-slate-500 border-b border-[#e7e0d8] pb-4">
          <div className="flex items-center gap-2">
            <Link to="/" className="hover:text-[#C85A32] transition">Home</Link>
            <span aria-hidden="true">/</span>
            <Link to="/makers" className="hover:text-[#C85A32] transition">Makers</Link>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-slate-800">{selectedMaker.name}</span>
          </div>
          <Link
            to="/makers"
            className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-[#C85A32] transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> All Makers
          </Link>
        </nav>

        {/* Studio Banner */}
        <section className="bg-white rounded-[2rem] border border-[#e7e0d8] p-6 sm:p-10 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center gap-6 justify-between">
            <div className="flex items-start sm:items-center gap-5">
              {showMakerAvatar ? (
                <img
                  src={selectedMaker.avatarUrl}
                  alt={selectedMaker.name}
                  className="w-20 h-20 sm:w-24 sm:h-24 rounded-full object-cover border-2 border-[#e7e0d8] shrink-0 shadow-xs"
                  referrerPolicy="no-referrer"
                />
              ) : selectedMaker.hidePhoto && selectedMaker.studioLogoUrl ? (
                <img
                  src={selectedMaker.studioLogoUrl}
                  alt={selectedMaker.studio || selectedMaker.name}
                  className="w-20 h-20 sm:w-24 sm:h-24 rounded-full object-cover border-2 border-[#e7e0d8] shrink-0 shadow-xs"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div
                  aria-label={`${selectedMaker.name} Studio Monogram`}
                  className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-[#C85A32]/10 border-2 border-[#C85A32]/25 flex items-center justify-center text-3xl font-black text-[#C85A32] shrink-0"
                >
                  {selectedMaker.name.charAt(0).toUpperCase()}
                </div>
              )}

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#5c6a58]">
                  <span className="inline-flex items-center gap-1">
                    <Award className="w-3.5 h-3.5" />
                    {selectedMaker.isApproved ? 'Verified Independent Maker' : 'Independent Craft Studio'}
                  </span>
                  <span aria-hidden="true" className="text-slate-300">•</span>
                  <span>{selectedMaker.craftSpecialty}</span>
                </div>
                <h1 className="text-3xl sm:text-4xl font-black uppercase text-[#1E293B] tracking-tight">
                  {selectedMaker.name}
                </h1>
                <p className="text-sm text-slate-500 flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-[#C85A32]" />
                  <span>{selectedMaker.studio}</span>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 shrink-0 sm:w-auto w-full">
              <div className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8] text-center">
                <div className="text-xl font-black text-[#1E293B] tabular-nums">{selectedMaker.productsCount}</div>
                <div className="text-[11px] font-medium text-slate-500">Listed Crafts</div>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8] text-center">
                {selectedMaker.reviewCount > 0 ? (
                  <>
                    <div className="text-xl font-black text-[#C85A32] tabular-nums flex items-center justify-center gap-1">
                      <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                      {selectedMaker.averageRating}
                    </div>
                    <div className="text-[11px] font-medium text-slate-500">
                      {selectedMaker.reviewCount} {selectedMaker.reviewCount === 1 ? 'Review' : 'Reviews'}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="text-sm font-bold text-slate-700">New Studio</div>
                    <div className="text-[11px] text-slate-500">Fresh creations</div>
                  </>
                )}
              </div>
            </div>
          </div>

          {selectedMaker.bio && (
            <p className="mt-6 pt-6 border-t border-[#e7e0d8] text-sm text-slate-600 leading-relaxed max-w-3xl">
              {selectedMaker.bio}
            </p>
          )}
        </section>

        {/* Studio Creations */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-black uppercase text-[#1E293B]">
                Creations by {selectedMaker.name}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500">
                Handcrafted to order and dispatched safely across India.
              </p>
            </div>

            {makerCategories.length > 2 && (
              <div className="flex flex-wrap gap-1.5">
                {makerCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategoryFilter(cat)}
                    className={`btn-press px-4 py-2 rounded-full text-xs font-semibold transition cursor-pointer ${
                      activeCategoryFilter === cat
                        ? 'bg-[#C85A32] text-white shadow-xs'
                        : 'bg-white border border-[#e7e0d8] text-slate-700 hover:border-[#C85A32]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>

          {makerFilteredProducts.length === 0 ? (
            <div className="bg-white rounded-3xl border border-[#e7e0d8] p-12 text-center space-y-3">
              <Package className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-700">No pieces currently published in this studio</p>
              <Link
                to="/marketplace"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#C85A32] hover:underline"
              >
                Explore full marketplace <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {makerFilteredProducts.map((p) => {
                const wishlisted = isWishlisted(p.id);
                const slug = getProductSlug(p);
                const isJustAdded = justAddedId === p.id;
                return (
                  <div
                    key={p.id}
                    onClick={() => navigate(`/product/${slug}`)}
                    className="card-hover group bg-white rounded-2xl overflow-hidden border border-[#e7e0d8] flex flex-col justify-between cursor-pointer hover:border-[#C85A32]/45"
                  >
                    <div>
                      <div className="relative aspect-[4/3] overflow-hidden bg-[#FAF9F6]">
                        <img
                          src={p.image || FALLBACK_CRAFT_SVG}
                          alt={`${p.title} — Handmade ${p.category} by ${selectedMaker.name}`}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = FALLBACK_CRAFT_SVG;
                          }}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleWishlist(p.id);
                          }}
                          aria-label={wishlisted ? `Remove ${p.title} from wishlist` : `Save ${p.title} to wishlist`}
                          className={`btn-press absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center transition shadow-xs cursor-pointer ${
                            wishlisted
                              ? 'bg-rose-50 text-rose-600 border border-rose-200'
                              : 'bg-white/95 text-slate-600 hover:text-rose-600 border border-[#e7e0d8]'
                          }`}
                        >
                          <Heart className={`w-4 h-4 ${wishlisted ? 'fill-rose-500' : ''}`} />
                        </button>
                      </div>

                      <div className="p-4 pb-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5c6a58]">
                          {p.category}
                        </span>
                        <h3 className="font-bold text-[#1E293B] text-base mt-1 line-clamp-1 group-hover:text-[#C85A32] transition">
                          {p.title}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {p.reviews > 0 ? `★ ${p.rating} (${p.reviews})` : 'Made on order'}
                        </p>
                      </div>
                    </div>

                    <div className="p-4 pt-2 space-y-2.5">
                      <div className="flex items-center justify-between pt-2 border-t border-[#f0eae1]">
                        <span className="text-xl font-black text-[#1E293B] tabular-nums">
                          {formatINR(p.price)}
                        </span>
                        <Link
                          to={`/product/${slug}`}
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
                            navigate(`/checkout?product=${slug}&qty=1`);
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
          )}
        </section>

        {/* Genuine Maker Reviews */}
        {selectedMaker.reviews && selectedMaker.reviews.length > 0 && (
          <section className="pt-6 border-t border-[#e7e0d8] space-y-5">
            <h2 className="text-2xl font-black uppercase text-[#1E293B]">
              Verified Patron Reviews
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {selectedMaker.reviews.map((rev) => (
                <div key={rev.id} className="bg-white rounded-2xl border border-[#e7e0d8] p-5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">
                      {rev.authorName}
                      {rev.authorCity ? ` • ${rev.authorCity}` : ''}
                    </span>
                    <span className="text-amber-500 font-bold">
                      {'★'.repeat(Math.round(rev.rating))}
                    </span>
                  </div>
                  {rev.productTitle && (
                    <p className="text-[11px] font-semibold text-[#C85A32]">Craft: {rev.productTitle}</p>
                  )}
                  <p className="text-xs text-slate-600 leading-relaxed">{rev.comment}</p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  // Makers Directory Route (/makers)
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14 space-y-10">
      <SEO
        title="Meet Independent Indian Makers & Craft Studios | ArtisansKart"
        description="Discover independent Indian artisans, ceramicists, crochet makers, and craft studios verified on ArtisansKart. Shop directly from studio storefronts."
        canonicalPath="/makers"
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Makers', path: '/makers' },
        ]}
      />

      <div className="max-w-3xl mx-auto text-center space-y-3">
        <span className="inline-block badge-sage px-4 py-1 rounded-full text-xs font-semibold uppercase tracking-widest">
          Independent Craft Directory
        </span>
        <h1 className="text-3xl sm:text-5xl font-black uppercase text-[#1E293B] heading-balance">
          Makers Behind ArtisansKart
        </h1>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
          Browse every active creator studio, explore their signature medium, and shop original pieces handcrafted across India.
        </p>

        {/* Search studios */}
        <div className="max-w-md mx-auto pt-3 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 translate-y-[-10%]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search makers by name, studio, or craft..."
            className="w-full pl-11 pr-4 py-3 rounded-full bg-white border border-[#e7e0d8] text-sm focus:outline-none focus:border-[#C85A32]"
          />
        </div>
      </div>

      {filteredMakers.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#e7e0d8] p-12 text-center space-y-3 max-w-lg mx-auto">
          <Sparkles className="w-8 h-8 text-slate-300 mx-auto" />
          <h2 className="font-bold text-slate-800 text-lg">No Matching Makers Found</h2>
          <p className="text-xs text-slate-500">
            Try clearing your search filter to see all independent artisan studios.
          </p>
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="btn-terracotta px-6 py-2.5 rounded-full text-xs font-bold cursor-pointer"
            >
              Show All Makers
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMakers.map((maker) => {
            const targetSlug = maker.slug || slugify(maker.name);
            const previewImg = maker.products[0]?.image;
            const showAvatar = Boolean(maker.avatarUrl && !maker.hidePhoto);
            return (
              <Link
                key={maker.id || targetSlug}
                to={`/makers/${targetSlug}`}
                className="group bg-white rounded-2xl border border-[#e7e0d8] overflow-hidden hover:border-[#C85A32]/50 card-hover flex flex-col"
              >
                {/* Preview Strip */}
                <div className="h-44 bg-[#FAF9F6] relative overflow-hidden border-b border-[#e7e0d8]">
                  {previewImg ? (
                    <img
                      src={previewImg}
                      alt={`${maker.name} — ${maker.craftSpecialty}`}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-300">
                      <Sparkles className="w-8 h-8" />
                    </div>
                  )}
                  <span className="absolute top-3 left-3 bg-white/95 text-[#1E293B] text-[11px] font-semibold px-3 py-1 rounded-full border border-[#e7e0d8]">
                    {maker.productsCount} {maker.productsCount === 1 ? 'Craft' : 'Crafts'}
                  </span>
                </div>

                {/* Studio Details */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="flex items-start gap-3.5">
                    {showAvatar ? (
                      <img
                        src={maker.avatarUrl}
                        alt={maker.name}
                        className="w-11 h-11 rounded-full object-cover border border-[#e7e0d8] shrink-0"
                        referrerPolicy="no-referrer"
                      />
                    ) : maker.hidePhoto && maker.studioLogoUrl ? (
                      <img
                        src={maker.studioLogoUrl}
                        alt={maker.studio || maker.name}
                        className="w-11 h-11 rounded-full object-cover border border-[#e7e0d8] shrink-0"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-full bg-[#C85A32]/10 border border-[#C85A32]/20 text-[#C85A32] font-black text-lg flex items-center justify-center shrink-0">
                        {maker.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#C85A32] truncate">
                          {maker.craftSpecialty}
                        </span>
                        {maker.reviewCount > 0 && (
                          <span className="text-xs font-bold text-slate-700 flex items-center gap-1 shrink-0">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            {maker.averageRating}
                          </span>
                        )}
                      </div>
                      <h2 className="text-lg font-bold text-[#1E293B] group-hover:text-[#C85A32] transition truncate">
                        {maker.name}
                      </h2>
                      <p className="text-xs text-slate-500 flex items-center gap-1 truncate">
                        <Building2 className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{maker.studio}</span>
                      </p>
                      {maker.bio && (
                        <p className="text-xs text-slate-600 line-clamp-2 pt-1 leading-relaxed">
                          {maker.bio}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#f0eae1] flex items-center justify-between text-xs font-bold text-[#1E293B] group-hover:text-[#C85A32] transition">
                    <span>Visit Studio Storefront</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};
