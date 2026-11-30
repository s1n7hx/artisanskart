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
} from 'lucide-react';
import { Hero } from '../components/Hero';
import { Marquee } from '../components/Marquee';
import { useApp } from '../context/AppContext';
import { SEO } from '../components/SEO';
import { getProductSlug, slugify } from '../types';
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
    showToast,
  } = useApp();

  const [featuredMakers, setFeaturedMakers] = useState<PublicMakerStorefront[]>([]);
  const [recentReviews, setRecentReviews] = useState<PersistedProductReview[]>([]);

  useEffect(() => {
    let active = true;
    fetchPublicMakers()
      .then((list) => {
        if (active) setFeaturedMakers(list.filter((m) => m.productsCount > 0).slice(0, 3));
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
  }, []);

  const handleOpenMaker = () => {
    if (!currentUser) {
      navigate('/login?redirectTo=/become-a-maker');
    } else {
      navigate('/become-a-maker');
    }
  };

  const formatINR = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');

  const spotlightProducts = useMemo(() => products.slice(0, 8), [products]);

  const categoryCards = useMemo(() => {
    const map = new Map<string, { name: string; count: number; image: string }>();
    for (const p of products) {
      const cat = (p.category || 'Handicrafts').trim();
      const existing = map.get(cat);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(cat, { name: cat, count: 1, image: p.image || FALLBACK_CRAFT_SVG });
      }
    }
    return Array.from(map.values()).slice(0, 6);
  }, [products]);

  return (
    <div className="space-y-16 md:space-y-24">
      <SEO
        title="ArtisansKart — Discover Unique Handmade Products Online in India"
        description="Discover authentic handmade crafts, ceramic tableware, crochet gifts, accessories, and home decor crafted by independent Indian artisans. Free pan-India shipping above ₹499."
        canonicalPath="/"
      />

      {/* Interactive Hero */}
      <Hero
        onExploreMarketplace={() => navigate('/marketplace')}
        onOpenMakerSignup={handleOpenMaker}
      />

      {/* Dual-row Craft Showcase Marquee */}
      <Marquee />

      {/* Shop by Craft Category */}
      {categoryCards.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 md:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-[#5c6a58]">
                Explore Mediums
              </span>
              <h2 className="font-display text-3xl md:text-4xl font-bold text-[#1E293B] mt-1">
                Shop by Craft Category
              </h2>
            </div>
            <Link
              to="/marketplace"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#C85A32] hover:underline"
            >
              <span>Browse Full Catalog</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {categoryCards.map((cat) => (
              <button
                key={cat.name}
                type="button"
                onClick={() => {
                  setActiveCategory(cat.name);
                  navigate(`/marketplace?category=${encodeURIComponent(cat.name)}`);
                }}
                className="group text-left bg-white rounded-2xl border border-[#e7e0d8] overflow-hidden hover:border-[#C85A32]/60 hover:shadow-md transition cursor-pointer flex flex-col"
              >
                <div className="aspect-square bg-[#FAF9F6] overflow-hidden">
                  <img
                    src={cat.image}
                    alt={`${cat.name} handmade crafts`}
                    loading="lazy"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = FALLBACK_CRAFT_SVG;
                    }}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-3.5">
                  <h3 className="font-bold text-sm text-[#1E293B] group-hover:text-[#C85A32] transition truncate">
                    {cat.name}
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                    {cat.count} {cat.count === 1 ? 'creation' : 'creations'}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Featured Spotlight Creations */}
      <section className="max-w-7xl mx-auto px-4 md:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-[#C85A32]">
              Handmade With Care
            </span>
            <h2 className="font-display text-3xl md:text-4xl font-bold text-[#1E293B] mt-1">
              Spotlight Artisan Creations
            </h2>
            <p className="text-slate-600 mt-1 text-sm md:text-base">
              Original pieces currently crafted across independent Indian studios.
            </p>
          </div>
          <Link
            to="/marketplace"
            className="inline-flex items-center gap-2 btn-terracotta text-xs md:text-sm font-semibold px-5 py-2.5 rounded-xl self-start md:self-auto"
          >
            <span>View Full Marketplace</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {spotlightProducts.map((p) => {
            const productSlug = getProductSlug(p);
            const makerTargetSlug = slugify(p.maker || 'independent-artisan');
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
                      to={`/makers/${makerTargetSlug}`}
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
      </section>

      {/* Featured Makers Strip */}
      {featuredMakers.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 md:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-[#5c6a58]">
                Independent Craft Studios
              </span>
              <h2 className="font-display text-3xl md:text-4xl font-bold text-[#1E293B] mt-1">
                Featured Makers
              </h2>
            </div>
            <Link
              to="/makers"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#C85A32] hover:underline"
            >
              <span>Meet All Makers</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuredMakers.map((maker) => (
              <Link
                key={maker.id || maker.slug}
                to={`/makers/${maker.slug}`}
                className="group bg-white rounded-2xl border border-[#e7e0d8] p-6 hover:border-[#C85A32]/50 hover:shadow-md transition flex flex-col justify-between space-y-4"
              >
                <div className="flex items-center gap-4">
                  {maker.avatarUrl ? (
                    <img
                      src={maker.avatarUrl}
                      alt={maker.name}
                      className="w-14 h-14 rounded-2xl object-cover border border-[#e7e0d8] shrink-0"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-2xl bg-[#C85A32]/10 text-[#C85A32] font-display text-2xl font-bold flex items-center justify-center shrink-0">
                      {maker.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#C85A32]">
                      {maker.craftSpecialty}
                    </span>
                    <h3 className="font-display text-xl font-bold text-[#1E293B] group-hover:text-[#C85A32] transition truncate">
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
                    Visit Studio <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Fair Pricing & How It Works */}
      <section className="max-w-7xl mx-auto px-4 md:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#5c6a58]">
            Fair Pricing &amp; Transparency
          </span>
          <h2 className="font-display text-3xl md:text-4xl font-bold text-[#1E293B] mt-2">
            Built for Independent Makers &amp; Patrons
          </h2>
          <p className="text-slate-600 mt-2 text-sm md:text-base leading-relaxed">
            Makers receive 90% of their agreed base price, subject to the finalized commercial agreement. Storefront pricing transparently reflects packaging, pan-India courier fulfillment, and platform operations.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl p-7 border border-[#e7e0d8] shadow-xs">
            <div className="w-11 h-11 rounded-xl bg-[#C85A32]/10 flex items-center justify-center text-[#C85A32] mb-4">
              <Heart className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-[#1E293B] mb-2">90% Agreed Base Price</h3>
            <p className="text-slate-600 text-sm leading-relaxed">
              Makers set and confirm their craft base price upfront and receive 90% of that agreed amount upon order fulfillment.
            </p>
          </div>

          <div className="bg-white rounded-2xl p-7 border border-[#e7e0d8] shadow-xs">
            <div className="w-11 h-11 rounded-xl bg-[#8A9A86]/20 flex items-center justify-center text-[#5c6a58] mb-4">
              <Leaf className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-[#1E293B] mb-2">Made-On-Demand Craftsmanship</h3>
            <p className="text-slate-600 text-sm leading-relaxed">
              Every piece is handcrafted individually in studio batches without factory deadstock, typically ready for dispatch in 2–4 working days.
            </p>
          </div>

          <div className="bg-white rounded-2xl p-7 border border-[#e7e0d8] shadow-xs">
            <div className="w-11 h-11 rounded-xl bg-[#1E293B]/10 flex items-center justify-center text-[#1E293B] mb-4">
              <Truck className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-[#1E293B] mb-2">Clear Shipping &amp; Safe Transit</h3>
            <p className="text-slate-600 text-sm leading-relaxed">
              Pan-India NimbusPost courier delivery (₹49 flat, free over ₹499) plus ₹30 protective packaging with remake or refund protection against transit damage.
            </p>
          </div>
        </div>

        <div className="text-center mt-8 flex flex-wrap justify-center gap-6">
          <Link
            to="/how-it-works"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#C85A32] hover:underline"
          >
            <span>See 5-Step Process</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/about"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-700 hover:text-[#C85A32]"
          >
            <span>Read Our Mission</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Curated Collections Teaser */}
      <section className="max-w-7xl mx-auto px-4 md:px-8">
        <div className="bg-[#1E293B] text-white rounded-3xl p-8 md:p-14 relative overflow-hidden shadow-xl">
          <div className="max-w-xl relative z-10">
            <span className="text-[#8A9A86] text-xs font-semibold uppercase tracking-widest">
              Curated Series
            </span>
            <h2 className="font-display text-3xl md:text-5xl font-bold tracking-tight mt-3 mb-4">
              Explore Signature Craft Collections
            </h2>
            <p className="text-white/75 text-sm md:text-base mb-8 leading-relaxed">
              Experience the warmth of terracotta ceramics, crocheted florals, botanical prints, and handmade accessories crafted across verified Indian studios.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/collections"
                className="btn-terracotta text-sm font-semibold px-6 py-3 rounded-xl flex items-center gap-2"
              >
                <span>View All Collections</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/track"
                className="bg-white/10 hover:bg-white/20 text-white border border-white/20 text-sm font-semibold px-6 py-3 rounded-xl transition"
              >
                Track Existing Order
              </Link>
            </div>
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
            <h2 className="font-display text-3xl font-bold text-[#1E293B] mt-1">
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
                <p className="text-sm text-slate-600 leading-relaxed">"{rev.comment}"</p>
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
        <div className="bg-linear-to-br from-[#FAF9F6] to-[#f4ebe1] rounded-3xl border border-[#e7e0d8] p-8 md:p-12 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="max-w-xl">
            <span className="text-xs font-semibold uppercase tracking-widest text-[#5c6a58]">
              Partner With Us
            </span>
            <h2 className="font-display text-2xl md:text-3xl font-bold text-[#1E293B] mt-2 mb-3">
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
              className="btn-terracotta text-xs md:text-sm font-semibold px-6 py-3.5 rounded-xl flex items-center gap-2 cursor-pointer shadow-md"
            >
              <Sparkles className="w-4 h-4" />
              <span>Apply as Maker</span>
            </button>
            <Link
              to="/makers"
              className="bg-white border border-[#e7e0d8] text-[#1E293B] hover:border-[#1E293B] text-xs md:text-sm font-semibold px-6 py-3.5 rounded-xl transition"
            >
              View Creator Directory
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
