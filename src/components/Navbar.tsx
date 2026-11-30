import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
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

export const Navbar: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const {
    cartCount,
    wishlistCount,
    setIsCartOpen,
    searchTerm,
    setSearchTerm,
    currentUser,
    userRole,
    setIsAuthModalOpen,
  } = useApp();

  const isMaster =
    (currentUser?.email || '').trim().toLowerCase() === 'ssumollah@gmail.com' ||
    userRole === 'master_admin';
  const hasAdminAccess = userRole === 'admin' || userRole === 'master_admin' || isMaster;

  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    if (location.pathname !== '/marketplace' && e.target.value.trim().length > 0) {
      navigate('/marketplace');
    }
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
      isActive
        ? 'bg-[#C85A32] text-white'
        : 'text-[#1E293B] hover:text-[#C85A32] hover:bg-black/5'
    }`;

  const mobileNavLinkClass = ({ isActive }: { isActive: boolean }) =>
    `min-h-[44px] px-4 py-3 rounded-xl text-sm font-semibold text-left transition flex items-center justify-between touch-manipulation cursor-pointer ${
      isActive
        ? 'bg-[#C85A32] text-white'
        : 'bg-white border border-[#e7e0d8] text-[#1E293B] hover:border-[#C85A32]'
    }`;

  return (
    <header className="sticky top-0 z-50 glass-panel border-b border-[#e7e0d8]/80 w-full max-w-full overflow-x-clip">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Zone 1: Brand Wordmark */}
        <NavLink
          to="/"
          className="flex items-center gap-2.5 shrink-0 text-left cursor-pointer group touch-manipulation min-w-0"
        >
          <div className="w-9 h-9 rounded-xl overflow-hidden bg-white border border-[#e7e0d8] flex items-center justify-center shrink-0">
            <img
              src="/assets/aistudio/Elegant_Copper_Ribbon_Monogram_A_be868c52.png"
              alt="ArtisansKart"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="leading-none">
            <span className="font-display font-bold text-lg sm:text-xl tracking-tight text-[#1E293B] block">
              ArtisansKart<span className="text-[#C85A32]">.in</span>
            </span>
            <span className="hidden xl:block text-[10px] text-slate-500 font-medium tracking-wide mt-0.5">
              Handmade by Independent Creators
            </span>
          </div>
        </NavLink>

        {/* Zone 2: Clean Center Navigation (5 core storefront destinations) */}
        <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
          <NavLink to="/marketplace" className={navLinkClass}>
            Shop
          </NavLink>
          <NavLink to="/collections" className={navLinkClass}>
            Collections
          </NavLink>
          <NavLink to="/makers" className={navLinkClass}>
            Makers
          </NavLink>
          <NavLink to="/about" className={navLinkClass}>
            Our Story
          </NavLink>
          <NavLink to="/track" className={navLinkClass}>
            Track Order
          </NavLink>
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

        {/* Zone 3: Search + Saved + Cart + Account + Mobile Menu */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Desktop Compact Search */}
          <div className="hidden md:block relative w-44 xl:w-56">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              id="searchInput"
              type="text"
              value={searchTerm}
              onChange={handleSearchChange}
              placeholder="Search crafts..."
              aria-label="Search handmade crafts"
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-[#e7e0d8] text-xs placeholder:text-slate-400 transition focus:border-[#C85A32]"
            />
          </div>

          {/* Saved Wishlist Quick Filter Link */}
          <button
            type="button"
            onClick={() => navigate('/marketplace?saved=true')}
            className="relative min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl bg-white border border-[#e7e0d8] flex items-center justify-center hover:border-[#C85A32] transition cursor-pointer touch-manipulation"
            aria-label={`Saved crafts (${wishlistCount})`}
            title="Saved Wishlist"
          >
            <Heart className={`w-4 h-4 ${wishlistCount > 0 ? 'text-[#C85A32] fill-[#C85A32]' : 'text-[#1E293B]'}`} />
            {wishlistCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-slate-900 text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] px-1 flex items-center justify-center tabular-nums">
                {wishlistCount}
              </span>
            )}
          </button>

          {/* Cart Button */}
          <button
            id="cartBtn"
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="relative min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl bg-white border border-[#e7e0d8] flex items-center justify-center hover:border-[#C85A32] transition cursor-pointer touch-manipulation"
            aria-label={`Open shopping cart (${cartCount} items)`}
          >
            <ShoppingBag className="w-4 h-4 text-[#1E293B]" />
            {cartCount > 0 && (
              <span
                id="cartCount"
                className="absolute -top-1.5 -right-1.5 bg-[#C85A32] text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] px-1 flex items-center justify-center tabular-nums"
              >
                {cartCount}
              </span>
            )}
          </button>

          {/* Account / Sign In Button */}
          <button
            id="authProfileBtn"
            type="button"
            onClick={() => setIsAuthModalOpen(true)}
            className="min-h-[44px] flex items-center gap-2 px-3 rounded-xl bg-white border border-[#e7e0d8] hover:border-[#C85A32] transition cursor-pointer touch-manipulation text-xs font-semibold text-slate-800"
            aria-label="Account and Sign In"
          >
            <User className="w-4 h-4 text-[#C85A32]" />
            <span className="hidden sm:inline max-w-[90px] truncate">
              {currentUser ? currentUser.name.split(' ')[0] : 'Sign In'}
            </span>
          </button>

          {/* Mobile Drawer Trigger */}
          <button
            id="mobileMenuToggleBtn"
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setMobileMenuOpen((prev) => !prev);
            }}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            className={`lg:hidden min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl border flex items-center justify-center transition cursor-pointer touch-manipulation ${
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
      <div className="md:hidden px-4 pb-3">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            id="searchInputMobile"
            type="text"
            value={searchTerm}
            onChange={handleSearchChange}
            placeholder="Search pottery, crochet, makers..."
            aria-label="Search crafts on mobile"
            className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-xl bg-white border border-[#e7e0d8] text-sm placeholder:text-slate-400 focus:border-[#C85A32]"
          />
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          id="mobileNavDrawer"
          className="lg:hidden border-t border-[#e7e0d8] bg-[#FAF9F6] px-4 py-5 shadow-xl max-h-[82vh] overflow-y-auto space-y-3"
        >
          <div className="grid grid-cols-2 gap-2.5">
            <NavLink to="/" end onClick={() => setMobileMenuOpen(false)} className={mobileNavLinkClass}>
              <span>Home</span>
            </NavLink>
            <NavLink to="/marketplace" onClick={() => setMobileMenuOpen(false)} className={mobileNavLinkClass}>
              <span>Shop Crafts</span>
            </NavLink>
            <NavLink to="/collections" onClick={() => setMobileMenuOpen(false)} className={mobileNavLinkClass}>
              <span>Collections</span>
            </NavLink>
            <NavLink to="/makers" onClick={() => setMobileMenuOpen(false)} className={mobileNavLinkClass}>
              <span>Makers</span>
            </NavLink>
            <NavLink to="/about" onClick={() => setMobileMenuOpen(false)} className={mobileNavLinkClass}>
              <span>Our Story</span>
            </NavLink>
            <NavLink to="/how-it-works" onClick={() => setMobileMenuOpen(false)} className={mobileNavLinkClass}>
              <span>How It Works</span>
            </NavLink>
            <NavLink to="/track" onClick={() => setMobileMenuOpen(false)} className={mobileNavLinkClass}>
              <span>Track Order</span>
            </NavLink>
            <NavLink to="/contact" onClick={() => setMobileMenuOpen(false)} className={mobileNavLinkClass}>
              <span>Contact</span>
            </NavLink>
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
              className="flex-1 min-h-[44px] btn-terracotta text-xs font-bold py-2.5 px-4 rounded-xl cursor-pointer touch-manipulation"
            >
              Become a Maker
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                navigate('/login');
              }}
              className="min-h-[44px] px-4 bg-white border border-[#e7e0d8] text-xs font-bold rounded-xl text-[#1E293B] cursor-pointer touch-manipulation"
            >
              {currentUser ? 'Account' : 'Sign In'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
