import React, { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { Sparkles, ShoppingBasket, PencilRuler, Flame, Edit2, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CRAFT_EASE } from './MotionPrimitives';

interface HeroProps {
  onExploreMarketplace: () => void;
  onOpenMakerSignup: () => void;
}

const FALLBACK_HERO_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000" viewBox="0 0 800 1000"><rect width="800" height="1000" fill="#F2ECE4"/><circle cx="400" cy="460" r="110" fill="#E2D5C5"/><text x="400" y="640" text-anchor="middle" font-family="sans-serif" font-size="28" fill="#64748B">ArtisansKart Studio</text></svg>`
  );

export const Hero: React.FC<HeroProps> = ({ onExploreMarketplace, onOpenMakerSignup }) => {
  const {
    heroContent,
    isHeroLoaded,
    animationSettings,
    setIsWpModalOpen,
    userRole,
    products,
    marketplaceStats,
  } = useApp();

  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const mainElRef = useRef<HTMLDivElement>(null);
  const leftElRef = useRef<HTMLDivElement>(null);
  const rightElRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });
  const stageScrollY = useTransform(scrollYProgress, [0, 1], [0, 36]);
  const ringRotate = useTransform(scrollYProgress, [0, 1], [0, 28]);

  const [mainLoaded, setMainLoaded] = useState(false);
  const [leftLoaded, setLeftLoaded] = useState(false);
  const [rightLoaded, setRightLoaded] = useState(false);

  const prevMainRef = useRef(heroContent.mainImage);
  const prevLeftRef = useRef(heroContent.leftImage);
  const prevRightRef = useRef(heroContent.rightImage);

  useEffect(() => {
    if (prevMainRef.current !== heroContent.mainImage) {
      prevMainRef.current = heroContent.mainImage;
      setMainLoaded(false);
    }
    if (prevLeftRef.current !== heroContent.leftImage) {
      prevLeftRef.current = heroContent.leftImage;
      setLeftLoaded(false);
    }
    if (prevRightRef.current !== heroContent.rightImage) {
      prevRightRef.current = heroContent.rightImage;
      setRightLoaded(false);
    }
  }, [heroContent.mainImage, heroContent.leftImage, heroContent.rightImage]);

  useEffect(() => {
    if (!animationSettings.enableMagnet) return;

    const stage = stageRef.current;
    const mainEl = mainElRef.current;
    const leftEl = leftElRef.current;
    const rightEl = rightElRef.current;
    if (!stage || !mainEl) return;

    const padding = 140;
    let active = false;

    const handleMouseMove = (e: MouseEvent) => {
      const rect = stage.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const maxDist = Math.max(rect.width, rect.height) / 2 + padding;

      if (dist < maxDist) {
        active = true;
        mainEl.style.transition = 'transform .25s ease-out';
        mainEl.style.transform = `translate3d(${dx / 22}px, ${dy / 22}px, 0)`;

        if (leftEl) {
          leftEl.style.transition = 'transform .3s ease-out';
          leftEl.style.transform = `translate3d(${-dx / 15}px, ${-dy / 15}px, 0) rotate(-4deg)`;
        }
        if (rightEl) {
          rightEl.style.transition = 'transform .3s ease-out';
          rightEl.style.transform = `translate3d(${dx / 14}px, ${-dy / 16}px, 0) rotate(4deg)`;
        }
      } else if (active) {
        active = false;
        mainEl.style.transition = 'transform .6s ease-in-out';
        mainEl.style.transform = 'translate3d(0,0,0)';
        if (leftEl) {
          leftEl.style.transition = 'transform .6s ease-in-out';
          leftEl.style.transform = 'translate3d(0,0,0) rotate(-5deg)';
        }
        if (rightEl) {
          rightEl.style.transition = 'transform .6s ease-in-out';
          rightEl.style.transform = 'translate3d(0,0,0) rotate(5deg)';
        }
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [animationSettings.enableMagnet]);

  const rawH1 = heroContent.headlineLine1 || '';
  const rawH2 = heroContent.headlineLine2 || '';
  const rawH3 = heroContent.headlineLine3 || '';

  const combined = `${rawH1} ${rawH2} ${rawH3}`.toLowerCase();
  const isLegacyHeadline =
    combined.includes('student') ||
    combined.includes('crafted by student') ||
    combined.includes('loved by you') ||
    combined.includes('campus') ||
    combined.includes('school');

  const sanitizeLine = (text: string) =>
    (text || '')
      .replace(/students?/gi, 'Creators')
      .replace(/crafted\s+by\s+students?,?/gi, 'Made by Creators.')
      .replace(/loved\s+by\s+you\.?/gi, 'Chosen by You.')
      .replace(/campus/gi, 'Studio')
      .replace(/college/gi, 'Guild');

  const displayH1 = isLegacyHeadline ? 'Made by Creators.' : sanitizeLine(rawH1);
  const displayH2 = isLegacyHeadline ? 'Chosen by You.' : sanitizeLine(rawH2);
  const displayH3 = isLegacyHeadline ? '' : sanitizeLine(rawH3);

  const displayBadge = (heroContent.badgeText || '')
    .replace(/students?/gi, 'Artisans')
    .replace(/campus/gi, 'Studio');

  const displaySubhead = (heroContent.subhead || '')
    .replace(/students?/gi, 'independent creators')
    .replace(/campus/gi, 'artisan studio');

  // Factual counts from live catalog/backend
  const liveCatalogCount =
    marketplaceStats?.publishedProductsCount && marketplaceStats.publishedProductsCount > 0
      ? marketplaceStats.publishedProductsCount
      : products.length;
  const liveStudiosCount = marketplaceStats?.activeMakersCount || 0;

  return (
    <section
      ref={sectionRef}
      id="home"
      className="relative flex flex-col justify-center overflow-hidden px-4 md:px-10 pt-8 pb-16 md:py-16"
    >
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_20%_25%,rgba(200,90,50,0.08),transparent_45%),radial-gradient(circle_at_80%_75%,rgba(138,154,134,0.14),transparent_50%)]" />

      <div className="max-w-7xl mx-auto w-full grid md:grid-cols-2 gap-10 items-center">
        <div>
          <motion.span
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: CRAFT_EASE }}
            className="inline-flex items-center gap-1.5 badge-sage px-4 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider mb-5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{displayBadge || "India's Marketplace for Independent Handmade Creators"}</span>
          </motion.span>

          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.06, ease: CRAFT_EASE }}
            className="hero-heading heading-balance font-black uppercase leading-[0.95] tracking-tight text-4xl sm:text-5xl lg:text-[3.75rem] text-[#1E293B]"
          >
            {displayH1}
            {displayH2 && (
              <>
                <br />
                <span className="text-[#C85A32]">{displayH2}</span>
              </>
            )}
            {displayH3 && (
              <>
                <br />
                {displayH3}
              </>
            )}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.14, ease: CRAFT_EASE }}
            className="mt-5 max-w-lg text-slate-600 font-normal text-base md:text-lg leading-relaxed"
          >
            {displaySubhead}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.2, ease: CRAFT_EASE }}
            className="mt-8 flex flex-wrap items-center gap-3"
          >
            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.97 }}
              onClick={onExploreMarketplace}
              className="group btn-terracotta font-semibold px-7 py-3.5 rounded-full text-sm md:text-base flex items-center gap-2 cursor-pointer shadow-sm"
            >
              <ShoppingBasket className="w-4 h-4" />
              <span>Explore Marketplace</span>
              <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
            </motion.button>
            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.97 }}
              onClick={onOpenMakerSignup}
              className="font-semibold px-7 py-3.5 rounded-full text-sm md:text-base border-2 border-[#1E293B]/20 text-[#1E293B] hover:bg-[#1E293B]/5 hover:border-[#1E293B]/40 flex items-center gap-2 cursor-pointer transition"
            >
              <PencilRuler className="w-4 h-4" />
              <span>Become a Maker</span>
            </motion.button>
            {(userRole === 'admin' || userRole === 'master_admin') && (
              <button
                type="button"
                onClick={() => setIsWpModalOpen(true)}
                title="Customize photos, text and animations"
                className="text-xs text-slate-500 hover:text-[#C85A32] flex items-center gap-1.5 px-3.5 py-2.5 rounded-full border border-dashed border-[#E7E0D8] hover:border-[#C85A32] transition bg-white/70 cursor-pointer"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>Edit Hero</span>
              </button>
            )}
          </motion.div>

          {/* Factual Stats Strip */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.28, ease: CRAFT_EASE }}
            className="mt-10 pt-7 border-t border-[#e7e0d8] flex flex-wrap gap-8 sm:gap-10"
          >
            <div>
              <p className="text-2xl sm:text-3xl font-black text-[#C85A32] tabular-nums">90%</p>
              <p className="text-xs text-slate-500 font-medium mt-0.5">Of Agreed Base Price</p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-black text-[#1E293B] tabular-nums">
                {liveCatalogCount > 0 ? liveCatalogCount : 'Curated'}
              </p>
              <p className="text-xs text-slate-500 font-medium mt-0.5">Handmade Pieces</p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-black text-[#8A9A86] tabular-nums">
                {liveStudiosCount > 0 ? liveStudiosCount : 'Pan-India'}
              </p>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                {liveStudiosCount > 0 ? 'Active Creator Studios' : 'Courier Delivery'}
              </p>
            </div>
          </motion.div>
        </div>

        {/* Hero Collage Stage with Scroll-Linked Depth */}
        <motion.div
          style={{ y: stageScrollY }}
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.65, delay: 0.1, ease: CRAFT_EASE }}
        >
          <div
            ref={stageRef}
            id="heroCollageStage"
            className="relative h-[410px] sm:h-[460px] md:h-[520px] flex items-center justify-center group overflow-hidden max-w-full"
          >
            <motion.div
              style={{ rotate: ringRotate }}
              className="absolute w-[300px] sm:w-[370px] md:w-[430px] h-[300px] sm:h-[370px] md:h-[430px] rounded-full border border-dashed border-[#C85A32]/25 pointer-events-none"
            />

            {/* Top-Left Satellite */}
            <div
              ref={leftElRef}
              id="magnetHeroLeft"
              className="magnet-el absolute top-4 left-2 sm:left-5 md:left-2 z-20 w-[130px] sm:w-[160px] md:w-[185px] h-[150px] sm:h-[180px] md:h-[205px] rounded-2xl overflow-hidden shadow-lg border-4 border-white -rotate-5 hover:rotate-0 transition-transform duration-500 bg-slate-100"
            >
              {(!leftLoaded || !isHeroLoaded) && (
                <div className="absolute inset-0 bg-[#f2ece4] animate-pulse z-0" />
              )}
              <img
                src={heroContent.leftImage || FALLBACK_HERO_SVG}
                className={`w-full h-full object-cover transition-opacity duration-500 ${
                  leftLoaded ? 'opacity-100' : 'opacity-0'
                }`}
                alt="Hand-painted artisan studio craft"
                loading="eager"
                fetchPriority="high"
                decoding="async"
                onLoad={() => setLeftLoaded(true)}
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = FALLBACK_HERO_SVG;
                  setLeftLoaded(true);
                }}
              />
              <span className="absolute bottom-2 left-2 bg-[#1E293B]/85 text-white text-[10px] font-semibold px-2.5 py-0.5 rounded-full z-10">
                {heroContent.leftTag}
              </span>
            </div>

            {/* Center Main Portrait */}
            <div
              ref={mainElRef}
              id="magnetHero"
              className="magnet-el relative z-10 w-[215px] sm:w-[265px] md:w-[315px] h-[300px] sm:h-[360px] md:h-[410px] rounded-3xl overflow-hidden shadow-2xl border-4 border-white bg-slate-100"
            >
              {(!mainLoaded || !isHeroLoaded) && (
                <div className="absolute inset-0 bg-[#f2ece4] animate-pulse z-0" />
              )}
              <img
                src={heroContent.mainImage || FALLBACK_HERO_SVG}
                className={`w-full h-full object-cover transition-opacity duration-500 ${
                  mainLoaded ? 'opacity-100' : 'opacity-0'
                }`}
                alt="Independent Indian artisan crafting original handmade goods"
                loading="eager"
                fetchPriority="high"
                decoding="async"
                onLoad={() => setMainLoaded(true)}
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = FALLBACK_HERO_SVG;
                  setMainLoaded(true);
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1E293B]/55 via-transparent to-transparent pointer-events-none" />
              <span className="absolute bottom-3.5 left-4 text-white text-xs font-semibold tracking-wide flex items-center gap-1.5 z-10">
                <Flame className="w-3.5 h-3.5 text-[#C85A32]" />
                {heroContent.mainTag}
              </span>
            </div>

            {/* Bottom-Right Satellite */}
            <div
              ref={rightElRef}
              id="magnetHeroRight"
              className="magnet-el absolute bottom-4 right-2 sm:right-5 md:right-2 z-20 w-[135px] sm:w-[165px] md:w-[190px] h-[155px] sm:h-[185px] md:h-[210px] rounded-2xl overflow-hidden shadow-lg border-4 border-white rotate-5 hover:rotate-0 transition-transform duration-500 bg-slate-100"
            >
              {(!rightLoaded || !isHeroLoaded) && (
                <div className="absolute inset-0 bg-[#f2ece4] animate-pulse z-0" />
              )}
              <img
                src={heroContent.rightImage || FALLBACK_HERO_SVG}
                className={`w-full h-full object-cover transition-opacity duration-500 ${
                  rightLoaded ? 'opacity-100' : 'opacity-0'
                }`}
                alt="Handmade wearable craft accessory"
                loading="eager"
                fetchPriority="high"
                decoding="async"
                onLoad={() => setRightLoaded(true)}
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = FALLBACK_HERO_SVG;
                  setRightLoaded(true);
                }}
              />
              <span className="absolute bottom-2 right-2 bg-[#C85A32]/90 text-white text-[10px] font-semibold px-2.5 py-0.5 rounded-full z-10">
                {heroContent.rightTag}
              </span>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
