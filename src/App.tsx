import React, { Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { MakerRouteGuard, AdminRouteGuard } from './components/RouteGuards';

const MotionScope = React.lazy(() =>
  import('./components/MotionScope').then((mod) => ({ default: mod.MotionScope }))
);
const AboutPage = React.lazy(() =>
  import('./pages/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const HowItWorksPage = React.lazy(() =>
  import('./pages/HowItWorksPage').then((m) => ({ default: m.HowItWorksPage }))
);
const CollectionsPage = React.lazy(() =>
  import('./pages/CollectionsPage').then((m) => ({ default: m.CollectionsPage }))
);
const MarketplacePage = React.lazy(() =>
  import('./pages/MarketplacePage').then((m) => ({ default: m.MarketplacePage }))
);
const MakerStorefrontPage = React.lazy(() =>
  import('./pages/MakerStorefrontPage').then((m) => ({ default: m.MakerStorefrontPage }))
);
const PolicyPage = React.lazy(() =>
  import('./pages/PolicyPage').then((m) => ({ default: m.PolicyPage }))
);
const MakerPortalPage = React.lazy(() =>
  import('./pages/MakerPortalPage').then((m) => ({ default: m.MakerPortalPage }))
);
const AdminPortalPage = React.lazy(() =>
  import('./pages/AdminPortalPage').then((m) => ({ default: m.AdminPortalPage }))
);
const ContactPage = React.lazy(() =>
  import('./pages/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const LoginPage = React.lazy(() =>
  import('./pages/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const AuthCallbackPage = React.lazy(() =>
  import('./pages/AuthCallbackPage').then((m) => ({ default: m.AuthCallbackPage }))
);
const PendingApprovalPage = React.lazy(() =>
  import('./pages/PendingApprovalPage').then((m) => ({ default: m.PendingApprovalPage }))
);
const BecomeAMakerPage = React.lazy(() =>
  import('./pages/BecomeAMakerPage').then((m) => ({ default: m.BecomeAMakerPage }))
);
const ProductDetailPage = React.lazy(() =>
  import('./pages/ProductDetailPage').then((m) => ({ default: m.ProductDetailPage }))
);
const CheckoutPage = React.lazy(() =>
  import('./pages/CheckoutPage').then((m) => ({ default: m.CheckoutPage }))
);
const OrderTrackingPage = React.lazy(() =>
  import('./pages/OrderTrackingPage').then((m) => ({ default: m.OrderTrackingPage }))
);
const OrderConfirmationPage = React.lazy(() =>
  import('./pages/OrderConfirmationPage').then((m) => ({ default: m.OrderConfirmationPage }))
);
const NotFoundPage = React.lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

const RouteLoadingFallback: React.FC = () => (
  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 flex flex-col items-center justify-center gap-3 text-slate-500">
    <div className="w-8 h-8 rounded-full border-2 border-[#e7e0d8] border-t-[#C85A32] animate-spin" />
    <span className="text-xs font-semibold tracking-wide">Loading craft studio...</span>
  </div>
);

const withMotion = (node: React.ReactNode) => (
  <Suspense fallback={<RouteLoadingFallback />}>
    <MotionScope>{node}</MotionScope>
  </Suspense>
);

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Suspense fallback={<RouteLoadingFallback />}>
          <Routes>
            <Route path="/" element={<Layout />}>
              <Route index element={<HomePage />} />
              <Route path="about" element={<AboutPage />} />
              <Route path="how-it-works" element={withMotion(<HowItWorksPage />)} />
              <Route path="collections" element={withMotion(<CollectionsPage />)} />
              <Route path="marketplace" element={withMotion(<MarketplacePage />)} />
              <Route path="makers" element={withMotion(<MakerStorefrontPage />)} />
              <Route path="makers/:makerSlug" element={withMotion(<MakerStorefrontPage />)} />
              <Route path="product/:slug" element={<ProductDetailPage />} />
              <Route path="checkout" element={<CheckoutPage />} />
              <Route path="order-confirmation/:orderNumber" element={<OrderConfirmationPage />} />
              <Route path="order-confirmation" element={<OrderConfirmationPage />} />
              <Route path="order/:orderNumber" element={<OrderConfirmationPage />} />
              <Route path="track" element={<OrderTrackingPage />} />
              <Route path="track/:orderNumber" element={<OrderTrackingPage />} />
              <Route path="track-order" element={<OrderTrackingPage />} />
              <Route path="orders" element={<OrderTrackingPage />} />
              <Route path="shipping-policy" element={<PolicyPage type="shipping" />} />
              <Route path="returns-refund-policy" element={<PolicyPage type="returns" />} />
              <Route path="cancellation-policy" element={<PolicyPage type="cancellation" />} />
              <Route path="privacy-policy" element={<PolicyPage type="privacy" />} />
              <Route path="terms-and-conditions" element={<PolicyPage type="terms" />} />
              <Route
                path="maker"
                element={
                  <MakerRouteGuard>
                    <MakerPortalPage />
                  </MakerRouteGuard>
                }
              />
              <Route path="become-a-maker" element={<BecomeAMakerPage />} />
              <Route path="apply-maker" element={<BecomeAMakerPage />} />
              <Route path="sell-crafts" element={<BecomeAMakerPage />} />
              <Route path="become-maker" element={<BecomeAMakerPage />} />
              <Route
                path="admin"
                element={
                  <AdminRouteGuard>
                    <AdminPortalPage />
                  </AdminRouteGuard>
                }
              />
              <Route
                path="admin/cms"
                element={
                  <AdminRouteGuard>
                    <AdminPortalPage />
                  </AdminRouteGuard>
                }
              />
              <Route
                path="admin/users"
                element={
                  <AdminRouteGuard>
                    <AdminPortalPage />
                  </AdminRouteGuard>
                }
              />
              <Route
                path="admin/applications"
                element={
                  <AdminRouteGuard>
                    <AdminPortalPage />
                  </AdminRouteGuard>
                }
              />
              <Route path="pending-approval" element={<PendingApprovalPage />} />
              <Route path="login" element={<LoginPage />} />
              <Route path="signin" element={<LoginPage />} />
              <Route path="auth" element={<LoginPage />} />
              <Route path="auth/callback" element={<AuthCallbackPage />} />
              <Route path="contact" element={<ContactPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AppProvider>
  );
}
