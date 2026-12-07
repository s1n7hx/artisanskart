import React, { Suspense, useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Hammer } from 'lucide-react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { Toast } from './Toast';
import { ScrollToTop } from './ScrollToTop';
import { ScrollProgressBar, BackToTopButton } from './MotionPrimitives';
import { useApp } from '../context/AppContext';
import { submitMakerApplication } from '../services/supabase';

const MotionScope = React.lazy(() =>
  import('./MotionScope').then((mod) => ({ default: mod.MotionScope }))
);
const CartDrawer = React.lazy(() =>
  import('./CartDrawer').then((mod) => ({ default: mod.CartDrawer }))
);
const Modals = React.lazy(() =>
  import('./Modals').then((mod) => ({ default: mod.Modals }))
);
const AuthModal = React.lazy(() =>
  import('./AuthModal').then((mod) => ({ default: mod.AuthModal }))
);

export const Layout: React.FC = () => {
  const {
    products,
    cart,
    addToCart,
    changeQty,
    removeFromCart,
    quickViewProduct,
    setQuickViewId,
    isCartOpen,
    setIsCartOpen,
    isMakerSignupOpen,
    setIsMakerSignupOpen,
    isCheckoutOpen,
    setIsCheckoutOpen,
    toasts,
    showToast,
    confirmCheckout,
    currentUser,
    userRole,
    websiteSettings,
    isAuthModalOpen,
  } = useApp();

  const location = useLocation();
  const navigate = useNavigate();
  const isAdminPage = location.pathname.startsWith('/admin');
  const isAuthPage = location.pathname.startsWith('/login') || location.pathname.startsWith('/signin') || location.pathname.startsWith('/auth');
  const isPrivileged = userRole === 'admin' || userRole === 'master_admin';
  const showMaintenanceOverlay =
    Boolean(websiteSettings?.maintenanceMode?.enabled) && !isAdminPage && !isAuthPage && !isPrivileged;

  // IntersectionObserver to smoothly trigger .fade-in on scroll and route changes
  useEffect(() => {
    const fadeEls = document.querySelectorAll('.fade-in');
    if (fadeEls.length === 0) return;

    if (!('IntersectionObserver' in window)) {
      fadeEls.forEach((el) => el.classList.add('in-view'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in-view');
          }
        });
      },
      { rootMargin: '0px 0px -40px 0px', threshold: 0.1 }
    );

    fadeEls.forEach((el) => observer.observe(el));

    return () => {
      observer.disconnect();
    };
  }, [location.pathname]);

  const handleSubmitMakerSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      setIsMakerSignupOpen(false);
      navigate('/login?redirectTo=/become-a-maker');
      return;
    }

    try {
      const formEl = e.target as HTMLFormElement;
      const formData = new FormData(formEl);
      const fullName = String(formData.get('full_name') || currentUser.name || '').trim();
      const applicantEmail = String(formData.get('applicant_email') || currentUser.email || '').trim();
      const phone = String(formData.get('phone') || '').trim();
      const school = String(formData.get('school') || '').trim();
      const gradeClass = String(formData.get('grade_class') || '').trim();
      const craftType = String(formData.get('craft_type') || '').trim();
      const message = String(formData.get('message') || '').trim();

      await submitMakerApplication({
        applicant_id: currentUser.id,
        user_id: currentUser.id,
        full_name: fullName,
        applicant_name: fullName,
        email: applicantEmail,
        applicant_email: applicantEmail,
        phone,
        applicant_phone: phone,
        school,
        studio_name: school,
        craft_type: craftType,
        category: craftType,
        portfolio_url: gradeClass,
        grade_class: gradeClass,
        message,
        description: message,
      });

      setIsMakerSignupOpen(false);
      showToast("Application submitted! Master Admin review is underway.", 'party-popper');
    } catch (err: any) {
      showToast(err.message || 'Could not submit application.', 'alert-circle');
    }
  };

  if (showMaintenanceOverlay) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] text-[#1E293B] flex flex-col items-center justify-center p-6 text-center space-y-6">
        <div className="w-16 h-16 rounded-full bg-[#C85A32]/10 text-[#C85A32] flex items-center justify-center">
          <Hammer className="w-8 h-8" />
        </div>
        <div className="max-w-md space-y-2">
          <p className="text-xs font-extrabold uppercase tracking-widest text-[#C85A32]">
            {websiteSettings?.siteName || 'ArtisansKart'} · Scheduled Studio Maintenance
          </p>
          <h1 className="text-3xl font-black text-[#1E293B]">We&apos;ll Be Right Back</h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            {websiteSettings?.maintenanceMode?.message ||
              'ArtisansKart is undergoing scheduled maintenance. Please check back shortly.'}
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-3 text-xs">
          <a
            href={`mailto:${websiteSettings?.supportEmail || 'hello@artisanskart.in'}`}
            className="px-5 py-2.5 rounded-full bg-white border border-[#e7e0d8] font-bold text-slate-700 hover:border-[#C85A32] transition"
          >
            Contact {websiteSettings?.supportEmail || 'hello@artisanskart.in'}
          </a>
          <button
            type="button"
            onClick={() => navigate('/login?redirectTo=/admin')}
            className="px-5 py-2.5 rounded-full bg-[#1E293B] text-white font-bold hover:bg-slate-800 transition cursor-pointer"
          >
            Admin Sign In
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1E293B] flex flex-col font-sans max-w-full overflow-x-clip">
      <ScrollProgressBar />
      <ScrollToTop />

      {/* Persistent Header with Route Navigation */}
      <Navbar />

      {/* Main Page Route Outlet */}
      <main className="flex-1">
        <div key={location.pathname} className="page-enter">
          <Outlet />
        </div>
      </main>

      {/* Persistent Footer */}
      <Footer />

      {/* Floating Scroll Back to Top */}
      <BackToTopButton />

      {/* Deferred Cart Drawer — mounted only when opened */}
      {isCartOpen && (
        <Suspense fallback={null}>
          <MotionScope>
            <CartDrawer
              isOpen={isCartOpen}
              onClose={() => setIsCartOpen(false)}
              cart={cart}
              products={products}
              onChangeQty={changeQty}
              onRemove={removeFromCart}
              onProceedCheckout={() => {
                setIsCartOpen(false);
                navigate('/checkout');
              }}
            />
          </MotionScope>
        </Suspense>
      )}

      {/* Deferred Modals — mounted only when opened */}
      {(quickViewProduct || isMakerSignupOpen || isCheckoutOpen) && (
        <Suspense fallback={null}>
          <Modals
            quickViewProduct={quickViewProduct}
            onCloseQuickView={() => setQuickViewId(null)}
            onAddToCart={addToCart}
            isMakerSignupOpen={isMakerSignupOpen}
            onCloseMakerSignup={() => setIsMakerSignupOpen(false)}
            onSubmitMakerSignup={handleSubmitMakerSignup}
            isCheckoutOpen={isCheckoutOpen}
            onCloseCheckout={() => setIsCheckoutOpen(false)}
            onConfirmCheckout={confirmCheckout}
            cart={cart}
            products={products}
          />
        </Suspense>
      )}

      {/* Deferred Auth & Role Switcher Modal */}
      {isAuthModalOpen && (
        <Suspense fallback={null}>
          <AuthModal />
        </Suspense>
      )}

      {/* Persistent Toast Notifications */}
      <Toast toasts={toasts} />
    </div>
  );
};
