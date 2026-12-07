import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, PhoneCall, ShieldCheck, ArrowUpRight, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getOptimizedImageUrl } from '../utils/imageOptimizer';

export const Footer: React.FC = () => {
  const navigate = useNavigate();
  const { setActiveCategory, currentUser, userRole, websiteSettings, navigationLinks } = useApp();

  const handleLinkClick = (path: string) => {
    try {
      const url = new URL(path, 'https://artisanskart.in');
      const cat = url.searchParams.get('category');
      if (cat) setActiveCategory(cat);
    } catch {}
  };

  const shopLinks = useMemo(
    () =>
      (navigationLinks || [])
        .filter((l) => l.location === 'footer_shop' && l.isEnabled !== false)
        .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)),
    [navigationLinks]
  );

  const makerLinks = useMemo(
    () =>
      (navigationLinks || [])
        .filter((l) => l.location === 'footer_makers' && l.isEnabled !== false)
        .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)),
    [navigationLinks]
  );

  const supportLinks = useMemo(
    () =>
      (navigationLinks || [])
        .filter((l) => l.location === 'footer_support' && l.isEnabled !== false)
        .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)),
    [navigationLinks]
  );

  const brandName = websiteSettings?.siteName || 'ArtisansKart';
  const brandLogo =
    websiteSettings?.logoUrl || '/assets/aistudio/Elegant_Copper_Ribbon_Monogram_A_be868c52.png';
  const supportEmail = websiteSettings?.supportEmail || 'hello@artisanskart.in';
  const helplinePhone = websiteSettings?.helplinePhone || '';
  const socials = websiteSettings?.socialLinks || {};

  const socialItems = [
    { label: 'Instagram', url: socials.instagram },
    { label: 'Facebook', url: socials.facebook },
    { label: 'YouTube', url: socials.youtube },
    { label: 'Pinterest', url: socials.pinterest },
    { label: 'WhatsApp', url: socials.whatsapp },
  ].filter((s) => Boolean(s.url && s.url.trim()));

  return (
    <footer className="bg-[#1E293B] text-white/80 px-6 md:px-10 py-14 mt-16 border-t border-slate-800">
      <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-10">
        {/* Brand Overview */}
        <div className="lg:col-span-2 space-y-4">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full overflow-hidden bg-white border border-slate-700 flex items-center justify-center shrink-0">
              <img
                src={getOptimizedImageUrl(brandLogo, 96)}
                alt={brandName}
                width={36}
                height={36}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover"
              />
            </div>
            <span className="text-xl font-black text-white tracking-tight">
              {brandName}
              {!brandName.toLowerCase().includes('.in') && <span className="text-[#C85A32]">.in</span>}
            </span>
          </Link>
          <p className="text-sm text-white/65 max-w-sm leading-relaxed">
            {websiteSettings?.tagline ||
              "India's marketplace for independent handmade creators — connecting small-batch potters, crochet artists, painters, and makers directly with buyers across India."}
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href={`mailto:${supportEmail}`}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E6A373] hover:text-white transition"
            >
              <Mail className="w-3.5 h-3.5" />
              {supportEmail}
            </a>
            {helplinePhone && (
              <>
                <span className="text-white/25">·</span>
                <a
                  href={`tel:${helplinePhone.replace(/\s+/g, '')}`}
                  className="inline-flex items-center gap-1 text-xs font-medium text-white/80 hover:text-white transition"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  {helplinePhone}
                </a>
              </>
            )}
            <span className="text-white/25">·</span>
            <Link
              to="/contact"
              className="inline-flex items-center gap-1 text-xs font-medium text-white/80 hover:text-white transition"
            >
              Support Center <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {socialItems.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {socialItems.map((s) => (
                <a
                  key={s.label}
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-[#C85A32] text-[11px] font-semibold text-white/85 hover:text-white transition"
                >
                  {s.label}
                </a>
              ))}
            </div>
          )}
        </div>

        {/* Shop Craft */}
        <div>
          <p className="font-semibold text-white mb-3 text-xs uppercase tracking-wider">
            Shop Craft
          </p>
          <ul className="space-y-2.5 text-sm text-white/65">
            {shopLinks.map((link) => (
              <li key={link.id}>
                <Link
                  to={link.path}
                  onClick={() => handleLinkClick(link.path)}
                  className="hover:text-white transition"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* For Independent Makers */}
        <div>
          <p className="font-semibold text-white mb-3 text-xs uppercase tracking-wider">
            Makers &amp; Community
          </p>
          <ul className="space-y-2.5 text-sm text-white/65">
            {makerLinks.map((link) => (
              <li key={link.id}>
                {link.path === '/become-a-maker' ? (
                  <button
                    type="button"
                    onClick={() => navigate(currentUser ? '/become-a-maker' : '/login?redirectTo=/become-a-maker')}
                    className="hover:text-white transition text-left cursor-pointer inline-flex items-center gap-1 text-[#E6A373]"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> {link.label}
                  </button>
                ) : (
                  <Link to={link.path} className="hover:text-white transition">
                    {link.label}
                  </Link>
                )}
              </li>
            ))}
            {(userRole === 'maker' || userRole === 'admin' || userRole === 'master_admin') && (
              <li>
                <Link to="/maker" className="hover:text-white transition">
                  Maker Portal Dashboard
                </Link>
              </li>
            )}
            {(userRole === 'admin' || userRole === 'master_admin') && (
              <li>
                <Link to="/admin" className="text-[#E6A373] hover:text-white transition inline-flex items-center gap-1.5 font-medium">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#C85A32]" />
                  <span>Admin Control Center</span>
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
            {supportLinks.map((link) => (
              <li key={link.id}>
                <Link to={link.path} className="hover:text-white transition">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="max-w-7xl mx-auto border-t border-slate-800 mt-12 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/50">
        <p>© 2026 {brandName}.in — India&apos;s Marketplace for Independent Handmade Creators.</p>
        <p>Secure payments powered by Razorpay · Tracked dispatch across India via NimbusPost.</p>
      </div>
    </footer>
  );
};
