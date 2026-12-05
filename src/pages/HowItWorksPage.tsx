import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, HelpCircle, ChevronDown } from 'lucide-react';
import { HOW_IT_WORKS } from '../data';
import { useApp } from '../context/AppContext';
import { SEO } from '../components/SEO';
import { ScrollReveal, CRAFT_EASE } from '../components/MotionPrimitives';

export const HowItWorksPage: React.FC = () => {
  const navigate = useNavigate();
  const { currentUser, cmsPages, websiteSettings, makerEarningPercent } = useApp();
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const cms = cmsPages?.['how-it-works'];
  const content = cms?.content || {};
  const currency = websiteSettings?.currencySymbol || '₹';
  const packagingFee = websiteSettings?.packagingFee ?? 30;
  const shippingFee = websiteSettings?.shippingFee ?? 49;
  const freeShippingThreshold = websiteSettings?.freeShippingThreshold ?? 499;
  const siteName = websiteSettings?.siteName || 'ArtisansKart';

  const defaultFaqs = [
    {
      q: 'How long does made-on-demand production take?',
      a: 'Because pieces are handcrafted individually by independent artisans, studio preparation typically takes 2 to 4 working days before dispatch. You can track live crafting and courier milestones anytime using your Order Number.',
    },
    {
      q: `How are makers compensated on ${siteName}?`,
      a: `Under our transparent commercial policy, makers receive ${makerEarningPercent || 90}% of their agreed base price, subject to the finalized commercial agreement. Customer retail prices account for platform margin, ${currency}${packagingFee} protective packaging, ${currency}${shippingFee} shipping (free over ${currency}${freeShippingThreshold}), and gateway/promo costs.`,
    },
    {
      q: 'What happens if a ceramic or delicate craft arrives damaged?',
      a: 'We pack parcels with protective cushioning, and if any item arrives broken or damaged in transit, report it within 48 hours with unboxing photos for a free studio remake or 100% refund.',
    },
    {
      q: 'How does shipping and order tracking work?',
      a: `All orders ship via NimbusPost courier partners (Delhivery, BlueDart, India Post). Shipping is ${currency}${shippingFee} on orders up to ${currency}${freeShippingThreshold} and free on orders above ${currency}${freeShippingThreshold}.`,
    },
  ];

  const steps =
    content.steps && content.steps.length > 0
      ? content.steps.map((s, idx) => ({ n: s.n || `0${idx + 1}`, t: s.title, d: s.description }))
      : HOW_IT_WORKS;
  const faqs =
    content.faqs && content.faqs.length > 0
      ? content.faqs.map((f) => ({ q: f.question, a: f.answer }))
      : defaultFaqs;

  const heroBadge = content.heroBadge || 'Transparent Process';
  const heroTitle = content.heroTitle || cms?.title || 'How It Works';
  const heroSubtitle =
    content.heroSubtitle ||
    cms?.subtitle ||
    "From the creator's workbench to your doorstep — the journey behind every handcrafted order.";

  return (
    <div className="space-y-16 md:space-y-20 py-8">
      <SEO
        title={cms?.seoTitle || `How It Works — Handcrafted From Studio to Doorstep | ${siteName}`}
        description={
          cms?.seoDescription ||
          `Learn how ${siteName} works. From individual Indian maker studios to protective packaging and pan-India courier delivery.`
        }
        canonicalPath="/how-it-works"
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'How It Works', path: '/how-it-works' },
        ]}
      />

      {/* Classic Bold Uppercase Header */}
      <section className="max-w-4xl mx-auto px-4 md:px-8 text-center pt-6">
        <span className="inline-block badge-sage px-4 py-1 rounded-full text-xs font-semibold uppercase tracking-widest">
          {heroBadge}
        </span>
        <h1
          className="font-black uppercase text-[#1E293B] mt-3 tracking-tight"
          style={{ fontSize: 'clamp(2.25rem, 7vw, 4.5rem)', lineHeight: 0.98 }}
        >
          {heroTitle}
        </h1>
        <p className="text-slate-600 text-base md:text-lg max-w-2xl mx-auto mt-4 leading-relaxed">
          {heroSubtitle}
        </p>
      </section>

      {/* Signature White Band with Giant Terracotta Numerals */}
      <section className="max-w-5xl mx-auto px-4 md:px-8">
        <div className="bg-white rounded-[2.5rem] border border-[#e7e0d8] px-6 md:px-14 py-10 md:py-16 shadow-xs">
          <div className="divide-y divide-black/10">
            {steps.map((item, idx) => (
              <ScrollReveal key={`${item.n}-${idx}`} delay={idx * 0.05} className="py-8 first:pt-0 last:pb-0">
                <div className="flex flex-col sm:flex-row items-start gap-6">
                  <span
                    className="font-black text-[#C85A32] shrink-0 select-none tabular-nums"
                    style={{ fontSize: 'clamp(2.5rem, 8vw, 84px)', lineHeight: 0.9 }}
                  >
                    {item.n || `0${idx + 1}`}
                  </span>
                  <div>
                    <h2 className="font-bold uppercase text-lg md:text-2xl mb-2 text-[#1E293B]">
                      {item.t}
                    </h2>
                    <p className="text-slate-600 leading-relaxed max-w-xl text-sm md:text-base whitespace-pre-line">
                      {item.d}
                    </p>
                  </div>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Accordion FAQs */}
      <section className="max-w-4xl mx-auto px-4 md:px-8">
        <ScrollReveal className="text-center mb-10">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#5c6a58]">
            Common Questions
          </span>
          <h2 className="text-3xl font-black uppercase text-[#1E293B] mt-2">
            Frequently Asked Questions
          </h2>
        </ScrollReveal>

        <div className="space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div
                key={idx}
                className={`bg-white rounded-2xl border transition-colors shadow-xs overflow-hidden ${
                  isOpen ? 'border-[#C85A32]/50' : 'border-[#e7e0d8] hover:border-[#C85A32]/30'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full p-5 sm:p-6 text-left flex items-center justify-between gap-4 cursor-pointer"
                >
                  <span className="text-base md:text-lg font-bold text-[#1E293B] flex items-start gap-3">
                    <HelpCircle className="w-5 h-5 text-[#C85A32] shrink-0 mt-0.5" />
                    <span>{faq.q}</span>
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 text-slate-400 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[#C85A32]' : ''
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.24, ease: CRAFT_EASE }}
                      className="overflow-hidden"
                    >
                      <p className="text-slate-600 text-sm px-6 pb-6 pl-14 leading-relaxed whitespace-pre-line">
                        {faq.a}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>

      {/* Action Banner */}
      <section className="max-w-5xl mx-auto px-4 md:px-8 text-center pb-8">
        <ScrollReveal className="bg-[#FAF9F6] border border-[#e7e0d8] rounded-[2.5rem] p-8 md:p-12">
          <h2 className="text-2xl md:text-3xl font-black uppercase text-[#1E293B] mb-3">
            Ready to Explore Handmade Originals?
          </h2>
          <p className="text-slate-600 text-sm max-w-lg mx-auto mb-6">
            Shop curated crafts or apply to open your own independent maker storefront on {siteName}.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              to="/marketplace"
              className="group btn-terracotta text-sm font-semibold px-7 py-3.5 rounded-full flex items-center gap-2"
            >
              <span>Shop All Creations</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <button
              type="button"
              onClick={() => {
                if (!currentUser) {
                  navigate('/login?redirectTo=/become-a-maker');
                } else {
                  navigate('/become-a-maker');
                }
              }}
              className="bg-white border border-[#e7e0d8] text-[#1E293B] hover:border-[#1E293B] text-sm font-semibold px-7 py-3.5 rounded-full cursor-pointer transition"
            >
              Apply as Maker / Creator
            </button>
          </div>
        </ScrollReveal>
      </section>
    </div>
  );
};
