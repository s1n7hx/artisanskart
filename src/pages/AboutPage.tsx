import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShieldCheck, ArrowRight, Flower2, Scissors, Palette } from 'lucide-react';
import { SEO } from '../components/SEO';

export const AboutPage: React.FC = () => {
  return (
    <div className="space-y-16 md:space-y-20 py-8">
      <SEO
        title="About Us — Empowering Independent Indian Artisans | ArtisansKart"
        description="Learn about ArtisansKart, India's marketplace empowering independent makers, artisans, and craft studios with fair base-price earnings, direct patron connections, and sustainable commerce."
        canonicalPath="/about"
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'About Us', path: '/about' },
        ]}
      />

      {/* Page Header */}
      <section className="max-w-5xl mx-auto px-4 md:px-8 text-center pt-6">
        <span className="text-xs font-semibold uppercase tracking-widest text-[#5c6a58]">
          Our Story &amp; Purpose
        </span>
        <h1 className="font-display text-4xl md:text-6xl font-bold text-[#1E293B] mt-3 tracking-tight">
          Where Independent Creativity Meets Fair Commerce
        </h1>
        <p className="text-slate-600 text-base md:text-lg max-w-2xl mx-auto mt-4 leading-relaxed">
          ArtisansKart was built on a straightforward principle: independent makers, homemakers, and craft studios create remarkable handmade originals that deserve direct patronage without unfair middleman deductions.
        </p>
      </section>

      {/* Manifesto Section */}
      <section className="relative bg-[#FAF9F6] border-y border-[#e7e0d8] px-5 md:px-10 py-16 md:py-24 overflow-hidden">
        <div className="float-icon hidden sm:block absolute top-10 left-[8%] text-[#C85A32] select-none pointer-events-none p-4 rounded-2xl bg-white/90 shadow-sm border border-[#e7e0d8]">
          <Flower2 className="w-8 h-8" />
        </div>
        <div
          className="float-icon hidden sm:block absolute bottom-10 right-[8%] text-[#8A9A86] select-none pointer-events-none p-4 rounded-2xl bg-white/90 shadow-sm border border-[#e7e0d8]"
          style={{ animationDelay: '1s' }}
        >
          <Scissors className="w-8 h-8" />
        </div>

        <div className="max-w-3xl mx-auto text-center space-y-5 relative z-10">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#C85A32]">
            Our Manifesto
          </span>
          <h2 className="font-display text-3xl md:text-5xl font-bold text-[#1E293B] leading-tight">
            "Handmade is a dialogue between human hands and patient materials."
          </h2>
          <p className="text-slate-600 text-base md:text-lg leading-relaxed">
            In an era of mass-produced inventory and automated warehouses, ArtisansKart celebrates deliberate craft. Every crochet stitch, ceramic glaze, and hand-painted detail carries the individual signature of its maker.
          </p>
        </div>
      </section>

      {/* Three Guiding Pillars */}
      <section className="max-w-7xl mx-auto px-4 md:px-8">
        <div className="text-center max-w-xl mx-auto mb-12">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#C85A32]">
            Our Guiding Pillars
          </span>
          <h2 className="font-display text-3xl md:text-4xl font-bold text-[#1E293B] mt-2">
            Transparent Economics for Handmade Goods
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="bg-white rounded-3xl p-8 border border-[#e7e0d8] shadow-xs">
            <div className="w-12 h-12 rounded-2xl bg-[#C85A32]/10 flex items-center justify-center text-[#C85A32] mb-5">
              <Heart className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-[#1E293B] mb-2.5">90% Agreed Base Price</h3>
            <p className="text-slate-600 text-sm leading-relaxed mb-4">
              Makers receive 90% of their agreed base price, subject to the finalized commercial agreement. Storefront retail prices transparently include platform curation margin, ₹30 protective packaging, ₹49 courier shipping (waived over ₹499), and gateway fees.
            </p>
            <div className="bg-[#FAF9F6] p-3 rounded-xl text-xs font-semibold text-slate-700">
              Clear payout accounting with zero hidden surprises.
            </div>
          </div>

          <div className="bg-white rounded-3xl p-8 border border-[#e7e0d8] shadow-xs">
            <div className="w-12 h-12 rounded-2xl bg-[#8A9A86]/20 flex items-center justify-center text-[#5c6a58] mb-5">
              <Palette className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-[#1E293B] mb-2.5">Independent Studio Showcase</h3>
            <p className="text-slate-600 text-sm leading-relaxed mb-4">
              Each verified creator gets a dedicated public studio profile and storefront on ArtisansKart so buyers can discover the person and story behind every piece.
            </p>
            <div className="bg-[#FAF9F6] p-3 rounded-xl text-xs font-semibold text-slate-700">
              Supporting independent artisans across India.
            </div>
          </div>

          <div className="bg-white rounded-3xl p-8 border border-[#e7e0d8] shadow-xs">
            <div className="w-12 h-12 rounded-2xl bg-[#1E293B]/10 flex items-center justify-center text-[#1E293B] mb-5">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-[#1E293B] mb-2.5">Protected Shipping &amp; Craft Quality</h3>
            <p className="text-slate-600 text-sm leading-relaxed mb-4">
              Every order ships in shock-resistant protective wrapping through verified NimbusPost carriers, backed by free replacement or refund if damaged in transit.
            </p>
            <div className="bg-[#FAF9F6] p-3 rounded-xl text-xs font-semibold text-slate-700">
              Verified doorstep delivery across Indian PIN codes.
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Action Section */}
      <section className="max-w-5xl mx-auto px-4 md:px-8 text-center pb-8">
        <div className="bg-[#1E293B] text-white rounded-3xl p-8 md:p-12 shadow-xl">
          <h2 className="font-display text-3xl md:text-4xl font-bold mb-4">
            Ready to Support Independent Makers?
          </h2>
          <p className="text-white/75 max-w-xl mx-auto text-sm md:text-base mb-8">
            Browse handmade originals or visit individual craft studio storefronts to discover your next thoughtful gift.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link
              to="/marketplace"
              className="btn-terracotta text-sm font-semibold px-6 py-3 rounded-xl flex items-center gap-2"
            >
              <span>Explore Marketplace</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/makers"
              className="bg-white/10 hover:bg-white/20 text-white border border-white/20 text-sm font-semibold px-6 py-3 rounded-xl transition"
            >
              Meet Our Makers
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
