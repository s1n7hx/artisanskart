import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, HelpCircle } from 'lucide-react';
import { HOW_IT_WORKS } from '../data';
import { useApp } from '../context/AppContext';
import { SEO } from '../components/SEO';

export const HowItWorksPage: React.FC = () => {
  const navigate = useNavigate();
  const { currentUser } = useApp();

  const faqs = [
    {
      q: 'How long does made-on-demand production take?',
      a: 'Because pieces are handcrafted individually by independent artisans, studio preparation typically takes 2 to 4 working days before dispatch. You can track live crafting and courier milestones anytime using your Order Number.',
    },
    {
      q: 'How are makers compensated on ArtisansKart?',
      a: 'Under our transparent commercial policy, makers receive 90% of their agreed base price, subject to the finalized commercial agreement. Customer retail prices account for platform margin, ₹30 protective packaging, ₹49 shipping (free over ₹499), and gateway/promo costs.',
    },
    {
      q: 'What happens if a ceramic or delicate craft arrives damaged?',
      a: 'We pack parcels with protective cushioning, and if any item arrives broken or damaged in transit, report it within 48 hours with unboxing photos for a free studio remake or 100% refund.',
    },
    {
      q: 'How does shipping and order tracking work?',
      a: 'All orders ship via NimbusPost courier partners (Delhivery, BlueDart, India Post). Shipping is ₹49 on orders up to ₹499 and free on orders above ₹499.',
    },
  ];

  return (
    <div className="space-y-16 md:space-y-20 py-8">
      <SEO
        title="How It Works — Handcrafted From Studio to Doorstep | ArtisansKart"
        description="Learn how ArtisansKart works. From individual Indian maker studios to protective packaging and pan-India courier delivery."
        canonicalPath="/how-it-works"
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'How It Works', path: '/how-it-works' },
        ]}
      />

      {/* Page Header */}
      <section className="max-w-4xl mx-auto px-4 md:px-8 text-center pt-6">
        <span className="text-xs font-semibold uppercase tracking-widest text-[#5c6a58]">
          Transparent Process
        </span>
        <h1 className="font-display text-4xl md:text-6xl font-bold text-[#1E293B] mt-3 tracking-tight">
          How ArtisansKart Works
        </h1>
        <p className="text-slate-600 text-base md:text-lg max-w-2xl mx-auto mt-4 leading-relaxed">
          From the creator's workbench to your doorstep — the 5-step journey behind every handcrafted order.
        </p>
      </section>

      {/* The 5 Steps */}
      <section className="max-w-5xl mx-auto px-4 md:px-8">
        <div className="bg-white rounded-3xl border border-[#e7e0d8] p-6 md:p-14 shadow-xs">
          <div className="space-y-10">
            {HOW_IT_WORKS.map((item, idx) => (
              <div
                key={item.n}
                className="flex flex-col sm:flex-row items-start gap-6 pb-10 border-b border-[#f0eae1] last:border-b-0 last:pb-0"
              >
                <div className="shrink-0 w-18 h-18 md:w-22 md:h-22 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8] flex items-center justify-center">
                  <span className="font-display font-bold text-[#C85A32] select-none text-3xl md:text-4xl">
                    {item.n}
                  </span>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs uppercase font-bold tracking-widest text-[#5c6a58]">
                      Stage {idx + 1}
                    </span>
                  </div>
                  <h2 className="text-xl md:text-2xl font-bold text-[#1E293B] mb-2">{item.t}</h2>
                  <p className="text-slate-600 leading-relaxed text-sm md:text-base max-w-2xl">
                    {item.d}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Frequently Asked Questions */}
      <section className="max-w-4xl mx-auto px-4 md:px-8">
        <div className="text-center mb-10">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#5c6a58]">
            Common Questions
          </span>
          <h2 className="font-display text-3xl font-bold text-[#1E293B] mt-2">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="space-y-4">
          {faqs.map((faq, idx) => (
            <div key={idx} className="bg-white rounded-2xl p-6 border border-[#e7e0d8] shadow-xs">
              <h3 className="text-base md:text-lg font-bold text-[#1E293B] flex items-start gap-3">
                <HelpCircle className="w-5 h-5 text-[#C85A32] shrink-0 mt-0.5" />
                <span>{faq.q}</span>
              </h3>
              <p className="text-slate-600 text-sm mt-3 ml-8 leading-relaxed">{faq.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Action Banner */}
      <section className="max-w-5xl mx-auto px-4 md:px-8 text-center pb-8">
        <div className="bg-[#FAF9F6] border border-[#e7e0d8] rounded-3xl p-8 md:p-12">
          <h2 className="font-display text-2xl md:text-3xl font-bold text-[#1E293B] mb-3">
            Ready to Explore Handmade Originals?
          </h2>
          <p className="text-slate-600 text-sm max-w-lg mx-auto mb-6">
            Shop curated crafts or apply to open your own independent maker storefront on ArtisansKart.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              to="/marketplace"
              className="btn-terracotta text-sm font-semibold px-6 py-3 rounded-xl flex items-center gap-2"
            >
              <span>Shop All Creations</span>
              <ArrowRight className="w-4 h-4" />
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
              className="bg-white border border-[#e7e0d8] text-[#1E293B] hover:border-[#1E293B] text-sm font-semibold px-6 py-3 rounded-xl cursor-pointer transition"
            >
              Apply as Maker / Creator
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
