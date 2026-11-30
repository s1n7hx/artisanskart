import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, ShieldCheck, ArrowUpRight, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const Footer: React.FC = () => {
  const navigate = useNavigate();
  const { setActiveCategory, currentUser, userRole } = useApp();

  const handleCategoryClick = (category: string) => {
    setActiveCategory(category);
  };

  return (
    <footer className="bg-[#1E293B] text-white/80 px-6 md:px-10 py-14 mt-16 border-t border-slate-800">
      <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-10">
        {/* Brand Overview */}
        <div className="lg:col-span-2 space-y-4">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl overflow-hidden bg-white border border-slate-700 flex items-center justify-center shrink-0">
              <img
                src="/assets/aistudio/Elegant_Copper_Ribbon_Monogram_A_be868c52.png"
                alt="ArtisansKart"
                className="w-full h-full object-cover"
              />
            </div>
            <span className="font-display text-xl font-bold text-white tracking-tight">
              ArtisansKart<span className="text-[#C85A32]">.in</span>
            </span>
          </Link>
          <p className="text-sm text-white/65 max-w-sm leading-relaxed">
            India&apos;s marketplace for independent handmade creators — connecting small-batch potters, crochet artists, painters, and makers directly with buyers across India.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <a
              href="mailto:hello@artisanskart.in"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E6A373] hover:text-white transition"
            >
              <Mail className="w-3.5 h-3.5" />
              hello@artisanskart.in
            </a>
            <span className="text-white/25">·</span>
            <Link
              to="/contact"
              className="inline-flex items-center gap-1 text-xs font-medium text-white/80 hover:text-white transition"
            >
              Support Center <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Shop Craft */}
        <div>
          <p className="font-semibold text-white mb-3 text-xs uppercase tracking-wider">
            Shop Craft
          </p>
          <ul className="space-y-2.5 text-sm text-white/65">
            <li>
              <Link to="/marketplace" onClick={() => handleCategoryClick('Crochet')} className="hover:text-white transition">
                Crochet Creations
              </Link>
            </li>
            <li>
              <Link to="/marketplace" onClick={() => handleCategoryClick('Clay Crafts')} className="hover:text-white transition">
                Clay Crafts &amp; Pottery
              </Link>
            </li>
            <li>
              <Link to="/marketplace" onClick={() => handleCategoryClick('Hand-painted Cards')} className="hover:text-white transition">
                Hand-painted Cards
              </Link>
            </li>
            <li>
              <Link to="/marketplace" onClick={() => handleCategoryClick('Accessories')} className="hover:text-white transition">
                Jewelry &amp; Accessories
              </Link>
            </li>
            <li>
              <Link to="/collections" className="text-[#E6A373] hover:text-white font-medium transition">
                Browse Curated Sets &rarr;
              </Link>
            </li>
          </ul>
        </div>

        {/* For Independent Makers */}
        <div>
          <p className="font-semibold text-white mb-3 text-xs uppercase tracking-wider">
            Makers &amp; Community
          </p>
          <ul className="space-y-2.5 text-sm text-white/65">
            <li>
              <Link to="/makers" className="hover:text-white transition">
                Creator Directory
              </Link>
            </li>
            <li>
              <Link to="/how-it-works" className="hover:text-white transition">
                How Maker Pricing Works
              </Link>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigate(currentUser ? '/become-a-maker' : '/login?redirectTo=/become-a-maker')}
                className="hover:text-white transition text-left cursor-pointer inline-flex items-center gap-1 text-[#E6A373]"
              >
                <Sparkles className="w-3.5 h-3.5" /> Apply as a Maker
              </button>
            </li>
            {(userRole === 'maker' || userRole === 'admin' || userRole === 'master_admin') && (
              <li>
                <Link to="/maker" className="hover:text-white transition">
                  Maker Portal Dashboard
                </Link>
              </li>
            )}
            <li>
              <Link to="/about" className="hover:text-white transition">
                About ArtisansKart
              </Link>
            </li>
            {(userRole === 'admin' || userRole === 'master_admin') && (
              <li>
                <Link to="/admin" className="text-[#E6A373] hover:text-white transition inline-flex items-center gap-1.5 font-medium">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#C85A32]" />
                  <span>Admin CMS</span>
                </Link>
              </li>
            )}
          </ul>
        </div>

        {/* Help & Trust Policies */}
        <div>
          <p className="font-semibold text-white mb-3 text-xs uppercase tracking-wider">
            Customer Care &amp; Policies
          </p>
          <ul className="space-y-2.5 text-sm text-white/65">
            <li>
              <Link to="/track" className="hover:text-white transition text-white/90 font-medium">
                Track Your Order
              </Link>
            </li>
            <li>
              <Link to="/shipping-policy" className="hover:text-white transition">
                Shipping Policy
              </Link>
            </li>
            <li>
              <Link to="/returns-refund-policy" className="hover:text-white transition">
                Returns &amp; Refunds
              </Link>
            </li>
            <li>
              <Link to="/cancellation-policy" className="hover:text-white transition">
                Cancellation Policy
              </Link>
            </li>
            <li>
              <Link to="/privacy-policy" className="hover:text-white transition">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link to="/terms-and-conditions" className="hover:text-white transition">
                Terms &amp; Conditions
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="max-w-7xl mx-auto border-t border-slate-800 mt-12 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/50">
        <p>© 2026 ArtisansKart.in — India&apos;s Marketplace for Independent Handmade Creators.</p>
        <p>Secure payments powered by Razorpay · Tracked dispatch across India via NimbusPost.</p>
      </div>
    </footer>
  );
};
