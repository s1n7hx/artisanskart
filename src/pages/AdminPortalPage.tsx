import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ShieldAlert, ArrowLeft, Lock } from 'lucide-react';
import { useApp, MASTER_ADMIN_EMAIL } from '../context/AppContext';
import type { AdminPermissionKey, Order } from '../types';
import {
  ALL_ADMIN_PERMISSION_META,
  DEFAULT_ADMIN_PERMISSIONS_CLIENT,
} from '../constants/cmsDefaults';
import { fetchApprovedMakers, UserProfile } from '../services/supabase';
import { SEO } from '../components/SEO';
import { AdminLayout } from '../components/admin/AdminLayout';

const DashboardOverviewSection = lazy(() =>
  import('../components/admin/DashboardOverviewSection').then((m) => ({ default: m.DashboardOverviewSection }))
);
const ProductCatalogSection = lazy(() =>
  import('../components/admin/ProductCatalogSection').then((m) => ({ default: m.ProductCatalogSection }))
);
const CategoriesCollectionsSection = lazy(() =>
  import('../components/admin/CategoriesCollectionsSection').then((m) => ({ default: m.CategoriesCollectionsSection }))
);
const HomepageEditorSection = lazy(() =>
  import('../components/admin/HomepageEditorSection').then((m) => ({ default: m.HomepageEditorSection }))
);
const WebsiteContentCmsSection = lazy(() =>
  import('../components/admin/WebsiteContentCmsSection').then((m) => ({ default: m.WebsiteContentCmsSection }))
);
const MakerManagementSection = lazy(() =>
  import('../components/admin/MakerManagementSection').then((m) => ({ default: m.MakerManagementSection }))
);
const MakerApplicationsSection = lazy(() =>
  import('../components/admin/MakerApplicationsSection').then((m) => ({ default: m.MakerApplicationsSection }))
);
const OrdersManagementSection = lazy(() =>
  import('../components/admin/OrdersManagementSection').then((m) => ({ default: m.OrdersManagementSection }))
);
const CustomerManagementSection = lazy(() =>
  import('../components/admin/CustomerManagementSection').then((m) => ({ default: m.CustomerManagementSection }))
);
const ReviewsRatingsSection = lazy(() =>
  import('../components/admin/ReviewsRatingsSection').then((m) => ({ default: m.ReviewsRatingsSection }))
);
const PromotionsCouponsSection = lazy(() =>
  import('../components/admin/PromotionsCouponsSection').then((m) => ({ default: m.PromotionsCouponsSection }))
);
const ShippingManagementSection = lazy(() =>
  import('../components/admin/ShippingManagementSection').then((m) => ({ default: m.ShippingManagementSection }))
);
const PaymentManagementSection = lazy(() =>
  import('../components/admin/PaymentManagementSection').then((m) => ({ default: m.PaymentManagementSection }))
);
const EmailSupportSection = lazy(() =>
  import('../components/admin/EmailSupportSection').then((m) => ({ default: m.EmailSupportSection }))
);
const SeoManagementSection = lazy(() =>
  import('../components/admin/SeoManagementSection').then((m) => ({ default: m.SeoManagementSection }))
);
const MediaLibrarySection = lazy(() =>
  import('../components/admin/MediaLibrarySection').then((m) => ({ default: m.MediaLibrarySection }))
);
const GlobalSettingsSection = lazy(() =>
  import('../components/admin/GlobalSettingsSection').then((m) => ({ default: m.GlobalSettingsSection }))
);
const AdminPermissionsSection = lazy(() =>
  import('../components/admin/AdminPermissionsSection').then((m) => ({ default: m.AdminPermissionsSection }))
);
const ActivityLogsSection = lazy(() =>
  import('../components/admin/ActivityLogsSection').then((m) => ({ default: m.ActivityLogsSection }))
);

const ALL_SECTION_KEYS: AdminPermissionKey[] = ALL_ADMIN_PERMISSION_META.map((m) => m.key);

function resolveInitialSection(pathname: string, search: string): AdminPermissionKey {
  const params = new URLSearchParams(search || '');
  const paramSection = (params.get('section') || params.get('tab') || '').trim().toLowerCase();

  const aliasMap: Record<string, AdminPermissionKey> = {
    overview: 'overview',
    dashboard: 'overview',
    products: 'products',
    catalog: 'products',
    categories: 'categories_collections',
    collections: 'categories_collections',
    categories_collections: 'categories_collections',
    homepage: 'homepage',
    cms: 'cms',
    content: 'cms',
    makers: 'makers',
    commission: 'makers',
    policy: 'makers',
    applications: 'applications',
    orders: 'orders',
    customers: 'customers',
    reviews: 'reviews',
    promotions: 'promotions',
    coupons: 'promotions',
    shipping: 'shipping',
    payments: 'payments',
    email: 'email_support',
    support: 'email_support',
    email_support: 'email_support',
    seo: 'seo',
    media: 'media',
    settings: 'settings',
    permissions: 'permissions',
    users: 'permissions',
    activity: 'activity_logs',
    activity_logs: 'activity_logs',
  };

  if (paramSection && aliasMap[paramSection]) {
    return aliasMap[paramSection];
  }

  const lowerPath = pathname.toLowerCase();
  if (lowerPath.includes('/applications')) return 'applications';
  if (lowerPath.includes('/users')) return 'permissions';
  if (lowerPath.includes('/commission') || lowerPath.includes('/policy')) return 'makers';
  if (lowerPath.includes('/cms')) return 'homepage';

  return 'overview';
}

export const AdminPortalPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const {
    heroContent,
    updateHeroContent,
    resetHeroToDefault,
    animationSettings,
    updateAnimationSettings,
    products,
    addNewProduct,
    updateProduct,
    deleteProduct,
    orders,
    showToast,
    usersList,
    refreshUsersList,
    grantUserStatus,
    promoteUserRole,
    addNewUserAccount,
    removeUserAccount,
    currentUser,
    userRole,
    userStatus,
    makerEarningPercent,
    updateMakerEarningPercent,
    refreshOrders,
    websiteSettings,
    homepageConfig,
    navigationLinks,
    categories,
    collections,
    cmsPages,
    refreshSiteBundle,
    refreshCatalogAndMakers,
  } = useApp();

  const [activeSection, setActiveSection] = useState<AdminPermissionKey>(() =>
    resolveInitialSection(location.pathname, location.search)
  );
  const [makersFallback, setMakersFallback] = useState<UserProfile[]>([]);

  useEffect(() => {
    setActiveSection(resolveInitialSection(location.pathname, location.search));
  }, [location.pathname, location.search]);

  useEffect(() => {
    fetchApprovedMakers()
      .then((list) => setMakersFallback(list))
      .catch(() => {});
  }, [usersList, products]);

  const isMasterAdmin =
    (currentUser?.email || '').trim().toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase() ||
    (currentUser?.email || '').trim().toLowerCase() === 'ssumollah@gmail.com' ||
    userRole === 'master_admin';

  const allowedSections = useMemo<AdminPermissionKey[]>(() => {
    if (isMasterAdmin) return ALL_SECTION_KEYS;
    const permMap = {
      ...DEFAULT_ADMIN_PERMISSIONS_CLIENT,
      ...(currentUser?.adminPermissions || {}),
    };
    const filtered = ALL_SECTION_KEYS.filter((k) => Boolean(permMap[k]));
    return filtered.length > 0 ? filtered : ['overview'];
  }, [isMasterAdmin, currentUser?.adminPermissions]);

  useEffect(() => {
    if (!allowedSections.includes(activeSection) && allowedSections.length > 0) {
      setActiveSection(allowedSections[0]);
    }
  }, [allowedSections, activeSection]);

  const getOrderMakerShare = (o: Order) =>
    typeof o.makerShareAmount === 'number' && Number.isFinite(o.makerShareAmount)
      ? o.makerShareAmount
      : Math.round(
          ((o.itemsTotal && o.itemsTotal > 0 ? o.itemsTotal : o.amount) *
            ((o.makerEarningPercent || makerEarningPercent) / 100)) *
            100
        ) / 100;

  const paidOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          String(o.paymentStatus || '').toLowerCase() === 'paid' &&
          o.status !== 'cancelled' &&
          o.status !== 'payment_failed'
      ),
    [orders]
  );

  const totalRevenue = useMemo(
    () => paidOrders.reduce((sum, o) => sum + Number(o.amount || 0), 0),
    [paidOrders]
  );

  const makerSharePaid = useMemo(
    () => paidOrders.reduce((sum, o) => sum + getOrderMakerShare(o), 0),
    [paidOrders, makerEarningPercent]
  );

  const hasActiveAdminAccess =
    isMasterAdmin ||
    (userRole === 'admin' && userStatus === 'approved' && currentUser?.isActive !== false);

  if (!hasActiveAdminAccess) {
    if (userRole === 'admin' && userStatus === 'pending') {
      navigate('/pending-approval');
      return null;
    }

    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-6">
        <SEO
          title="Admin Control Center | ArtisansKart"
          description="Restricted ArtisansKart administrative control panel."
          canonicalPath="/admin"
          noIndex
        />
        <div className="w-16 h-16 bg-red-100 text-red-600 rounded-3xl flex items-center justify-center mx-auto shadow-inner">
          <ShieldAlert className="w-8 h-8 text-[#C85A32]" />
        </div>
        <div className="space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[#C85A32] bg-[#C85A32]/10 px-3 py-1 rounded-full">
            Restricted Area
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-[#1E293B] tracking-tight">
            Administrator Access Required
          </h1>
          <p className="text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
            This portal is reserved for ArtisansKart Master Administrators and authorized Co-Admins.
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#e7e0d8] shadow-sm text-left max-w-md mx-auto space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-400 font-medium">Current Status:</span>
            <span className="font-bold text-slate-700 capitalize">
              {userRole} Account ({userStatus})
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400 font-medium">Signed in User:</span>
            <span className="font-semibold text-slate-700">
              {currentUser ? currentUser.name : 'Guest Visitor'}
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="w-full sm:w-auto px-5 py-2.5 rounded-full border border-slate-300 text-slate-700 font-semibold text-sm hover:bg-slate-100 transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Storefront
          </button>
          <button
            type="button"
            onClick={() => navigate('/login?redirect=/admin')}
            className="w-full sm:w-auto px-5 py-2.5 rounded-full btn-terracotta text-white font-semibold text-sm shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <Lock className="w-4 h-4" /> Sign In with Google
          </button>
        </div>
      </div>
    );
  }

  const currencySymbol = websiteSettings.currencySymbol || '₹';

  const handleSelectSection = (section: AdminPermissionKey) => {
    setActiveSection(section);
  };

  return (
    <>
      <SEO
        title={`Master Admin — ${websiteSettings.siteName || 'ArtisansKart'}`}
        description="Complete ArtisansKart Master Admin Control Center."
        canonicalPath="/admin"
        noIndex
      />

      <AdminLayout
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        allowedSections={allowedSections}
        isMasterAdmin={isMasterAdmin}
        siteName={websiteSettings.siteName || 'ArtisansKart'}
        currencySymbol={currencySymbol}
        totalRevenue={totalRevenue}
        makerSharePaid={makerSharePaid}
        makerEarningPercent={makerEarningPercent}
        badges={{
          products: products.length,
          orders: orders.length,
          permissions: usersList.length,
        }}
      >
        <Suspense
          fallback={
            <div className="bg-white rounded-3xl border border-[#e7e0d8] p-10 animate-pulse space-y-4">
              <div className="h-6 w-48 bg-[#e7e0d8]/70 rounded-full" />
              <div className="h-32 w-full bg-[#FAF9F6] rounded-2xl border border-[#e7e0d8]" />
            </div>
          }
        >
          {activeSection === 'overview' && (
            <DashboardOverviewSection
              onNavigateSection={handleSelectSection}
              currencySymbol={currencySymbol}
            />
          )}

        {activeSection === 'products' && (
          <ProductCatalogSection
            products={products}
            categories={categories}
            collections={collections}
            makersFallback={makersFallback}
            currencySymbol={currencySymbol}
            onAddProduct={addNewProduct}
            onUpdateProduct={updateProduct}
            onDeleteProduct={deleteProduct}
            onRefreshAll={refreshCatalogAndMakers}
            showToast={showToast}
          />
        )}

        {activeSection === 'categories_collections' && (
          <CategoriesCollectionsSection
            categories={categories}
            collections={collections}
            products={products}
            onRefreshSiteBundle={refreshSiteBundle}
            showToast={showToast}
          />
        )}

        {activeSection === 'homepage' && (
          <HomepageEditorSection
            heroContent={heroContent}
            homepageConfig={homepageConfig}
            animationSettings={animationSettings}
            collections={collections}
            products={products}
            onUpdateHeroContent={updateHeroContent}
            onResetHeroToDefault={resetHeroToDefault}
            onUpdateAnimationSettings={updateAnimationSettings}
            onRefreshSiteBundle={refreshSiteBundle}
            showToast={showToast}
          />
        )}

        {activeSection === 'cms' && (
          <WebsiteContentCmsSection
            navigationLinks={navigationLinks}
            cmsPages={cmsPages}
            onRefreshSiteBundle={refreshSiteBundle}
            showToast={showToast}
          />
        )}

        {activeSection === 'makers' && (
          <MakerManagementSection
            makerEarningPercent={makerEarningPercent}
            currencySymbol={currencySymbol}
            onUpdateGlobalCommission={updateMakerEarningPercent}
            onRefreshAll={() => refreshCatalogAndMakers(true)}
            onRefreshUsers={refreshUsersList}
            showToast={showToast}
          />
        )}

        {activeSection === 'applications' && (
          <MakerApplicationsSection
            usersList={usersList}
            makerEarningPercent={makerEarningPercent}
            onRefreshUsers={refreshUsersList}
            onRefreshMakers={() => refreshCatalogAndMakers(true)}
            onNavigateToMakers={() => handleSelectSection('makers')}
            showToast={showToast}
          />
        )}

        {activeSection === 'orders' && (
          <OrdersManagementSection
            orders={orders}
            isMasterAdmin={isMasterAdmin}
            adminEmail={currentUser?.email || MASTER_ADMIN_EMAIL}
            makerEarningPercent={makerEarningPercent}
            currencySymbol={currencySymbol}
            onRefreshOrders={refreshOrders}
            showToast={showToast}
          />
        )}

        {activeSection === 'customers' && (
          <CustomerManagementSection currencySymbol={currencySymbol} />
        )}

        {activeSection === 'reviews' && <ReviewsRatingsSection showToast={showToast} />}

        {activeSection === 'promotions' && (
          <PromotionsCouponsSection currencySymbol={currencySymbol} showToast={showToast} />
        )}

        {activeSection === 'shipping' && (
          <ShippingManagementSection
            websiteSettings={websiteSettings}
            onSaved={refreshSiteBundle}
            showToast={showToast}
          />
        )}

        {activeSection === 'payments' && (
          <PaymentManagementSection
            websiteSettings={websiteSettings}
            onSaved={refreshSiteBundle}
            showToast={showToast}
          />
        )}

        {activeSection === 'email_support' && (
          <EmailSupportSection onSaved={refreshSiteBundle} showToast={showToast} />
        )}

        {activeSection === 'seo' && (
          <SeoManagementSection
            websiteSettings={websiteSettings}
            onSaved={refreshSiteBundle}
            showToast={showToast}
          />
        )}

        {activeSection === 'media' && <MediaLibrarySection showToast={showToast} />}

        {activeSection === 'settings' && (
          <GlobalSettingsSection
            websiteSettings={websiteSettings}
            onSaved={refreshSiteBundle}
            showToast={showToast}
          />
        )}

        {activeSection === 'permissions' && (
          <AdminPermissionsSection
            usersList={usersList}
            isMasterAdmin={isMasterAdmin}
            onAddNewUserAccount={addNewUserAccount}
            onGrantUserStatus={grantUserStatus}
            onPromoteUserRole={promoteUserRole}
            onRemoveUserAccount={removeUserAccount}
            onRefreshUsers={refreshUsersList}
            showToast={showToast}
          />
        )}

          {activeSection === 'activity_logs' && <ActivityLogsSection />}
        </Suspense>
      </AdminLayout>
    </>
  );
};
