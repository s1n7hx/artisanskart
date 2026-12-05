import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShieldCheck, ArrowRight, Flower2, Scissors, Palette, Paintbrush, Gift } from 'lucide-react';
import { SEO } from '../components/SEO';
import { ABOUT_TEXT } from '../data';
import { useApp } from '../context/AppContext';
import { ScrollReveal, StaggerGrid, StaggerItem } from '../components/MotionPrimitives';

export const AboutPage: React.FC = () => {
  const { cmsPages, websiteSettings, makerEarningPercent } = useApp();
  const cms = cmsPages?.['about'];
  const content = cms?.content || {};
  const currency = websiteSettings?.currencySymbol || '₹';
  const packagingFee = websiteSettings?.packagingFee ?? 30;
  const shippingFee = websiteSettings?.shippingFee ?? 49;
  const freeShippingThreshold = websiteSettings?.freeShippingThreshold ?? 499;
  const siteName = websiteSettings?.siteName || 'ArtisansKart';

  const heroBadge = content.heroBadge || 'Our Story & Purpose';
  const heroTitle = content.heroTitle || cms?.title || 'About Us';
  const heroSubtitle = content.heroSubtitle || cms?.subtitle || ABOUT_TEXT;

  const defaultHighlights = [
    {
      title: `${makerEarningPercent || 90}% Agreed Base Price`,
      description: `Makers receive ${makerEarningPercent || 90}% of their agreed base price, subject to the finalized commercial agreement. Storefront retail prices transparently include platform curation margin, ${currency}${packagingFee} protective packaging, ${currency}${shippingFee} courier shipping (waived over ${currency}${freeShippingThreshold}), and gateway fees.`,
      badge: 'Clear payout accounting with zero hidden surprises.',
    },
    {
      title: 'Independent Studio Showcase',
      description: `Each verified creator gets a dedicated public studio profile and storefront on ${siteName} so buyers can discover the person and story behind every piece.`,
      badge: 'Supporting independent artisans across India.',
    },
    {
      title: 'Protected Shipping & Craft Quality',
      description:
        'Every order ships in shock-resistant protective wrapping through verified NimbusPost carriers, backed by free replacement or refund if damaged in transit.',
      badge: 'Verified doorstep delivery across Indian PIN codes.',
    },
  ];

  const highlights: Array<{ title: string; description: string; badge?: string }> =
    content.highlights && content.highlights.length > 0
      ? content.highlights.map((h, i) => ({
          title: h.title,
          description: h.description,
          badge: defaultHighlights[i]?.badge,
        }))
      : defaultHighlights;

  const pillarIcons = [Heart, Palette, ShieldCheck];
  const pillarIconClasses = [
    'bg-[#C85A32]/10 text-[#C85A32]',
    'bg-[#8A9A86]/20 text-[#5c6a58]',
    'bg-[#1E293B]/10 text-[#1E293B]',
  ];

  return (
    <div className="space-y-16 md:space-y-20 py-8">
      <SEO
        title={cms?.seoTitle || `About Us — Empowering Independent Indian Artisans | ${siteName}`}
        description={
          cms?.seoDescription ||
          `Learn about ${siteName}, India's marketplace empowering independent makers, artisans, and craft studios with fair base-price earnings, direct patron connections, and sustainable commerce.`
        }
        canonicalPath="/about"
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'About Us', path: '/about' },
        ]}
      />

      {/* Signature Classic About Hero Section */}
      <section className="relative min-h-[55vh] flex flex-col items-center justify-center text-center px-5 md:px-10 py-14 overflow-hidden">
        <div className="float-icon hidden sm:block absolute top-[8%] left-[6%] text-[#C85A32] select-none pointer-events-none">
          <Flower2 className="w-16 h-16 md:w-20 md:h-20 stroke-[1.5]" />
        </div>
        <div className="float-icon float-delay-1 hidden sm:block absolute bottom-[12%] left-[10%] text-[#8A9A86] select-none pointer-events-none">
          <Scissors className="w-12 h-12 md:w-16 md:h-16 stroke-[1.5]" />
        </div>
        <div className="float-icon float-delay-2 hidden sm:block absolute top-[8%] right-[6%] text-[#8A9A86] select-none pointer-events-none">
          <Paintbrush className="w-16 h-16 md:w-20 md:h-20 stroke-[1.5]" />
        </div>
        <div className="float-icon float-delay-3 hidden sm:block absolute bottom-[12%] right-[10%] text-[#C85A32] select-none pointer-events-none">
          <Gift className="w-14 h-14 md:w-16 md:h-16 stroke-[1.5]" />
        </div>

        <span className="inline-block badge-sage px-4 py-1 rounded-full text-xs font-semibold uppercase tracking-widest mb-4">
          {heroBadge}
        </span>
        <h1
          className="about-heading font-black uppercase leading-none tracking-tight"
          style={{ fontSize: 'clamp(2.5rem, 8vw, 5.5rem)' }}
        >
          {heroTitle}
        </h1>
        <p className="mt-6 max-w-2xl mx-auto font-medium leading-relaxed text-slate-600 text-base md:text-xl whitespace-pre-line">
          {heroSubtitle}
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            to="/makers"
            className="btn-terracotta font-semibold px-8 py-3.5 rounded-full text-sm md:text-base inline-flex items-center gap-2"
          >
            <span>Meet the Makers</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/marketplace"
            className="bg-white border border-[#e7e0d8] hover:border-[#1E293B] text-[#1E293B] font-semibold px-8 py-3.5 rounded-full text-sm md:text-base transition"
          >
            Browse Crafts
          </Link>
        </div>
      </section>

      {/* Three Guiding Pillars */}
      <section className="max-w-7xl mx-auto px-4 md:px-8">
        <ScrollReveal className="text-center max-w-xl mx-auto mb-12">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#C85A32]">
            Our Guiding Pillars
          </span>
          <h2 className="text-3xl md:text-4xl font-black uppercase text-[#1E293B] mt-2">
            Transparent Economics for Handmade Goods
          </h2>
        </ScrollReveal>

        <StaggerGrid className="grid md:grid-cols-3 gap-6" stagger={0.07}>
          {highlights.map((pillar, idx) => {
            const Icon = pillarIcons[idx % pillarIcons.length];
            const colorCls = pillarIconClasses[idx % pillarIconClasses.length];
            return (
              <StaggerItem key={`${pillar.title}-${idx}`}>
                <div className="bg-white rounded-3xl p-8 border border-[#e7e0d8] shadow-xs hover:border-[#C85A32]/40 transition h-full">
                  <div className={`w-12 h-12 rounded-full ${colorCls} flex items-center justify-center mb-5`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold text-[#1E293B] mb-2.5">{pillar.title}</h3>
                  <p className="text-slate-600 text-sm leading-relaxed mb-4 whitespace-pre-line">
                    {pillar.description}
                  </p>
                  {pillar.badge && (
                    <div className="bg-[#FAF9F6] p-3 rounded-2xl text-xs font-semibold text-slate-700">
                      {pillar.badge}
                    </div>
                  )}
                </div>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      </section>

      {/* Optional Body Paragraphs */}
      {content.bodyParagraphs && content.bodyParagraphs.length > 0 && (
        <section className="max-w-5xl mx-auto px-4 md:px-8 space-y-4">
          {content.bodyParagraphs.map((para, idx) => (
            <ScrollReveal key={idx} delay={idx * 0.05}>
              <div className="bg-white rounded-3xl p-6 md:p-8 border border-[#e7e0d8] shadow-xs">
                <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">{para}</p>
              </div>
            </ScrollReveal>
          ))}
        </section>
      )}

      {/* Bottom Action Section */}
      <section className="max-w-5xl mx-auto px-4 md:px-8 text-center pb-8">
        <ScrollReveal className="bg-[#1E293B] text-white rounded-[2.5rem] p-8 md:p-12 shadow-xl">
          <h2 className="text-3xl md:text-4xl font-black uppercase mb-4">
            Ready to Support Independent Makers?
          </h2>
          <p className="text-white/75 max-w-xl mx-auto text-sm md:text-base mb-8">
            Browse handmade originals or visit individual craft studio storefronts to discover your next thoughtful gift.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link
              to="/marketplace"
              className="group btn-terracotta text-sm font-semibold px-7 py-3.5 rounded-full flex items-center gap-2"
            >
              <span>Explore Marketplace</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              to="/makers"
              className="bg-white/10 hover:bg-white/20 text-white border border-white/25 text-sm font-semibold px-7 py-3.5 rounded-full transition"
            >
              Meet Our Makers
            </Link>
          </div>
        </ScrollReveal>
      </section>
    </div>
  );
};
