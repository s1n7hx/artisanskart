import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useScroll, useMotionValueEvent } from 'motion/react';
import {
  ShoppingBag,
  Search,
  Hammer,
  ShieldCheck,
  Menu,
  X,
  Heart,
  User,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CRAFT_EASE } from './MotionPrimitives';

export const Navbar: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, 'change', (latest) => {
    const next = latest > 14;
    if (next !== scrolled) setScrolled(next);
  });
  const {
    cartCount,
    wishlistCount,
    setIsCartOpen,
    searchTerm,
    setSearchTerm,
    currentUser,
    userRole,
    setIsAuthModalOpen,
    websiteSettings,
    navigationLinks,
  } = useApp();

  const headerLinks = React.useMemo(() => {
    const enabled = (navigationLinks || [])
      .filter((l) => l.location === 'header' && l.isEnabled !== false)
      .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
    return enabled;
  }, [navigationLinks]);

  const isMaster =
    (currentUser?.email || '').trim().toLowerCase() === 'ssumollah@gmail.com' ||
    userRole === 'master_admin';
  const hasAdminAccess = userRole === 'admin' || userRole === 'master_admin' || isMaster;

  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    if (location.pathname !== '/marketplace' && e.target.value.trim().length > 0) {
      navigate('/marketplace');
    }
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `px-3.5 py-1.5 rounded-full text-[13px] font-semibold whitespace-nowrap transition-all duration-150 cursor-pointer btn-press ${
      isActive
        ? 'bg-[#C85A32] text-white shadow-xs'
        : 'text-[#1E293B] hover:text-[#C85A32] hover:bg-black/5'
    }`;

  const mobileNavLinkClass = ({ isActive }: { isActive: boolean }) =>
    `min-h-[44px] px-4 py-2.5 rounded-full text-sm font-semibold text-left transition flex items-center justify-between touch-manipulation cursor-pointer ${
      isActive
        ? 'bg-[#C85A32] text-white'
        : 'bg-white border border-[#e7e0d8] text-[#1E293B] hover:border-[#C85A32]'
    }`;

  const brandName = websiteSettings?.siteName || 'ArtisansKart';
  const brandLogo =
    websiteSettings?.logoUrl || '/assets/aistudio/Elegant_Copper_Ribbon_Monogram_A_be868c52.png';
  const brandTagline = websiteSettings?.tagline || 'Handmade by Independent Creators';
  const announcement = websiteSettings?.announcementBar;

  return (
    <header
      className={`sticky top-0 z-50 glass-panel border-t-0 border-x-0 border-b border-[#e7e0d8]/80 w-full max-w-[100vw] transition-shadow duration-300 ${
        scrolled ? 'shadow-md bg-[#FAF9F6]/95' : ''
      }`}
    >
      {announcement?.enabled && announcement.message && (
        <div className="bg-[#1E293B] text-white text-xs py-2 px-4 text-center flex items-center justify-center gap-2 flex-wrap">
          <span className="font-medium">{announcement.message}</span>
          {announcement.linkPath && announcement.linkLabel && (
            <NavLink
              to={announcement.linkPath}
              className="underline font-bold text-[#E6A373] hover:text-white transition"
            >
              {announcement.linkLabel}
            </NavLink>
          )}
        </div>
      )}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4 min-w-0">
        {/* Zone 1: Brand Wordmark */}
        <NavLink
          to="/"
          className="flex items-center gap-2 sm:gap-2.5 text-left cursor-pointer group touch-manipulation min-w-0 flex-1 lg:flex-initial"
        >
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full overflow-hidden bg-white border border-[#e7e0d8] flex items-center justify-center shrink-0">
            <img
              src={brandLogo}
              alt={brandName}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="leading-none min-w-0">
            <span className="font-black text-base sm:text-xl tracking-tight text-[#1E293B] block truncate">
              {brandName}
              {!brandName.toLowerCase().includes('.in') && <span className="text-[#C85A32]">.in</span>}
            </span>
            <span className="hidden xl:block text-[10px] text-slate-500 font-medium tracking-wide mt-0.5 truncate max-w-[200px]">
              {brandTagline}
            </span>
          </div>
        </NavLink>

        {/* Zone 2: Desktop Navigation */}
        <nav className="hidden lg:flex items-center gap-1 shrink-0" aria-label="Main navigation">
          {headerLinks
            .filter((l) => l.path !== '/')
            .map((link) => (
              <NavLink key={link.id} to={link.path} className={navLinkClass}>
                {link.label}
              </NavLink>
            ))}
          {!headerLinks.some((l) => l.path === '/track') && (
            <NavLink to="/track" className={navLinkClass}>
              Track Order
            </NavLink>
          )}
          {(userRole === 'maker' || hasAdminAccess) && (
            <NavLink to="/maker" className={navLinkClass}>
              Maker Portal
            </NavLink>
          )}
          {hasAdminAccess && (
            <NavLink to="/admin" className={navLinkClass}>
              Admin
            </NavLink>
          )}
        </nav>

        {/* Zone 3: Compact Search + Saved (sm+) + Cart + Account + Mobile Menu */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Desktop Compact Search */}
          <div className="hidden md:block relative w-40 xl:w-52">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              id="searchInput"
              type="text"
              value={searchTerm}
              onChange={handleSearchChange}
              placeholder="Search crafts..."
              aria-label="Search handmade crafts"
              className="w-full pl-9 pr-3 py-1.5 rounded-full bg-white border border-[#e7e0d8] text-xs placeholder:text-slate-400 transition focus:border-[#C85A32]"
            />
          </div>

          {/* Saved Wishlist Quick Filter Link */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => navigate('/marketplace?saved=true')}
            className="hidden sm:flex relative w-10 h-10 rounded-full bg-white border border-[#e7e0d8] items-center justify-center hover:border-[#C85A32] transition cursor-pointer touch-manipulation"
            aria-label={`Saved crafts (${wishlistCount})`}
            title="Saved Wishlist"
          >
            <Heart className={`w-4 h-4 transition-colors ${wishlistCount > 0 ? 'text-[#C85A32] fill-[#C85A32]' : 'text-[#1E293B]'}`} />
            <AnimatePresence mode="popLayout">
              {wishlistCount > 0 && (
                <motion.span
                  key={wishlistCount}
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.5, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 520, damping: 24 }}
                  className="absolute -top-1 -right-1 bg-slate-900 text-white text-[10px] font-bold rounded-full min-w-[17px] h-[17px] px-1 flex items-center justify-center tabular-nums"
                >
                  {wishlistCount}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>

          {/* Cart Button */}
          <motion.button
            id="cartBtn"
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => setIsCartOpen(true)}
            className="relative w-10 h-10 rounded-full bg-white border border-[#e7e0d8] flex items-center justify-center hover:border-[#C85A32] transition cursor-pointer touch-manipulation shrink-0"
            aria-label={`Open shopping cart (${cartCount} items)`}
          >
            <ShoppingBag className="w-4 h-4 text-[#1E293B]" />
            <AnimatePresence mode="popLayout">
              {cartCount > 0 && (
                <motion.span
                  key={cartCount}
                  id="cartCount"
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.5, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 520, damping: 22 }}
                  className="absolute -top-1 -right-1 bg-[#C85A32] text-white text-[10px] font-bold rounded-full min-w-[17px] h-[17px] px-1 flex items-center justify-center tabular-nums"
                >
                  {cartCount}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>

          {/* Account / Sign In Button */}
          <button
            id="authProfileBtn"
            type="button"
            onClick={() => setIsAuthModalOpen(true)}
            className="h-10 w-10 sm:w-auto sm:px-3.5 rounded-full bg-white border border-[#e7e0d8] flex items-center justify-center gap-1.5 hover:border-[#C85A32] transition cursor-pointer touch-manipulation text-xs font-semibold text-slate-800 shrink-0"
            aria-label="Account and Sign In"
          >
            <User className="w-4 h-4 text-[#C85A32] shrink-0" />
            <span className="hidden sm:inline max-w-[85px] truncate">
              {currentUser ? currentUser.name.split(' ')[0] : 'Sign In'}
            </span>
          </button>

          {/* Mobile Drawer Trigger — Guaranteed zero clipping on all mobile viewports */}
          <button
            id="mobileMenuToggleBtn"
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setMobileMenuOpen((prev) => !prev);
            }}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            className={`lg:hidden w-10 h-10 rounded-full border flex items-center justify-center transition cursor-pointer touch-manipulation shrink-0 ${
              mobileMenuOpen
                ? 'bg-[#C85A32] border-[#C85A32] text-white'
                : 'bg-white border-[#e7e0d8] text-[#1E293B] hover:border-[#C85A32]'
            }`}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Search Bar */}
      <div className="md:hidden px-3 pb-2.5">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            id="searchInputMobile"
            type="text"
            value={searchTerm}
            onChange={handleSearchChange}
            placeholder="Search pottery, crochet, makers..."
            aria-label="Search crafts on mobile"
            className="w-full h-10 pl-9 pr-3 py-1.5 rounded-full bg-white border border-[#e7e0d8] text-sm placeholder:text-slate-400 focus:border-[#C85A32]"
          />
        </div>
      </div>

      {/* Mobile Navigation Drawer + Backdrop */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              key="mobile-backdrop"
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden fixed inset-x-0 top-16 bottom-0 bg-black/30 backdrop-blur-[2px] z-40"
            />
            <motion.div
              key="mobile-drawer"
              id="mobileNavDrawer"
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.24, ease: CRAFT_EASE }}
              className="lg:hidden relative z-50 border-t border-[#e7e0d8] bg-[#FAF9F6] px-4 py-5 shadow-2xl max-h-[82vh] overflow-y-auto space-y-3"
            >
            <div className="grid grid-cols-2 gap-2.5">
            {headerLinks.map((link) => (
              <NavLink
                key={link.id}
                to={link.path}
                end={link.path === '/'}
                onClick={() => setMobileMenuOpen(false)}
                className={mobileNavLinkClass}
              >
                <span className="truncate">{link.label}</span>
              </NavLink>
            ))}
            {!headerLinks.some((l) => l.path === '/track') && (
              <NavLink to="/track" onClick={() => setMobileMenuOpen(false)} className={mobileNavLinkClass}>
                <span>Track Order</span>
              </NavLink>
            )}
            {!headerLinks.some((l) => l.path === '/contact') && (
              <NavLink to="/contact" onClick={() => setMobileMenuOpen(false)} className={mobileNavLinkClass}>
                <span>Contact</span>
              </NavLink>
            )}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                navigate('/marketplace?saved=true');
              }}
              className="min-h-[44px] px-4 py-2.5 rounded-full text-sm font-semibold text-left bg-white border border-[#e7e0d8] text-[#1E293B] hover:border-[#C85A32] transition flex items-center justify-between touch-manipulation cursor-pointer"
            >
              <span className="flex items-center gap-1.5">
                <Heart className="w-4 h-4 text-[#C85A32]" /> Saved
              </span>
              {wishlistCount > 0 && (
                <span className="text-xs font-bold text-[#C85A32]">{wishlistCount}</span>
              )}
            </button>
            {(userRole === 'maker' || hasAdminAccess) && (
              <NavLink to="/maker" onClick={() => setMobileMenuOpen(false)} className={mobileNavLinkClass}>
                <span className="flex items-center gap-1.5">
                  <Hammer className="w-4 h-4 text-[#C85A32]" /> Maker Portal
                </span>
              </NavLink>
            )}
            {hasAdminAccess && (
              <NavLink to="/admin" onClick={() => setMobileMenuOpen(false)} className={mobileNavLinkClass}>
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#C85A32]" /> Admin Portal
                </span>
              </NavLink>
            )}
          </div>

          <div className="flex gap-2.5 pt-2 border-t border-[#e7e0d8]">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                navigate(currentUser ? '/become-a-maker' : '/login?redirectTo=/become-a-maker');
              }}
              className="flex-1 min-h-[44px] btn-terracotta text-xs font-bold py-2.5 px-4 rounded-full cursor-pointer touch-manipulation"
            >
              Become a Maker
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                navigate('/login');
              }}
              className="min-h-[44px] px-5 bg-white border border-[#e7e0d8] text-xs font-bold rounded-full text-[#1E293B] cursor-pointer touch-manipulation"
            >
              {currentUser ? 'Account' : 'Sign In'}
            </button>
          </div>
          </motion.div>
        </>
        )}
      </AnimatePresence>
    </header>
  );
};
