import { supabase } from './supabase';
import type {
  AdminActivityLogItem,
  CategoryItem,
  CmsPageRecord,
  CollectionItem,
  ContactInquiry,
  CouponItem,
  HomepageConfig,
  MediaAssetItem,
  NavigationLinkItem,
  Product,
  WebsiteSettings,
} from '../types';

export interface SiteBundlePayload {
  websiteSettings: WebsiteSettings;
  homepageConfig: HomepageConfig;
  navigationLinks: NavigationLinkItem[];
  categories: CategoryItem[];
  collections: CollectionItem[];
  cmsPages: Record<string, CmsPageRecord>;
  makerEarningPercent?: number;
  stats?: {
    publishedProductsCount: number;
    registeredMakersCount: number;
    approvedMakersCount: number;
    activeMakersCount: number;
    verifiedReviewsCount: number;
    makerEarningPercent: number;
  };
}

export interface AdminMakerFullItem {
  id: string;
  email: string;
  name: string;
  role: string;
  school: string;
  bio: string;
  avatarUrl: string;
  studioLogoUrl: string;
  phone: string;
  craftSpecialty: string;
  payoutUpi: string;
  isActive: boolean;
  commissionPercent: number | null;
  effectiveCommissionPercent: number;
  hidePhoto: boolean;
  productsCount: number;
  ordersCount: number;
  totalEarnings: number;
  createdAt?: string;
}

export interface AdminCustomerSummary {
  id: string;
  email: string;
  name: string;
  role: string;
  ordersCount: number;
  totalSpent: number;
  lastOrderAt: string | null;
  city: string;
  createdAt?: string;
}

export interface AdminOverviewResponse {
  success: boolean;
  metrics: {
    totalRevenue: number;
    totalOrders: number;
    paidOrders?: number;
    unpaidOrders?: number;
    pendingOrders: number;
    totalProducts: number;
    publishedProducts: number;
    activeMakers: number;
    pendingApplications: number;
    newInquiries: number;
    mediaCount: number;
  };
  recentOrders: any[];
  recentActivity: AdminActivityLogItem[];
}

export interface AdminEmailSettingsResponse {
  success: boolean;
  emailSettings: {
    supportEmail: string;
    partnershipsEmail: string;
    helplinePhone: string;
    forwardingTargetEmail: string;
    emailNotificationEnabled: boolean;
    autoReplyEnabled: boolean;
  };
  smtpStatus: {
    configured: boolean;
    host: string;
    port: number;
    userMasked: string;
    missingEnvVars: string[];
  };
  dnsChecklist: Array<{
    record: string;
    value: string;
    purpose: string;
  }>;
  emailLogs: any[];
}

async function getAuthHeaders(extra?: Record<string, string>): Promise<Record<string, string>> {
  const { data: { session } } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
  const headers: Record<string, string> = { ...(extra || {}) };
  if (session?.access_token) {
    headers['Authorization'] = `Bearer ${session.access_token}`;
  }
  return headers;
}

async function parseJsonOrThrow(res: Response) {
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) {
    throw new Error(json.error || `Request failed (${res.status})`);
  }
  return json;
}

// Public Storefront CMS Bundle (supports conditional ETag cache on boot, or fresh no-store after admin mutations)
let inFlightSiteBundle: Promise<SiteBundlePayload | null> | null = null;

export async function fetchSiteBundle(fresh = false): Promise<SiteBundlePayload | null> {
  if (!fresh && inFlightSiteBundle) return inFlightSiteBundle;
  const run = (async () => {
    try {
      const res = await fetch('/api/site-bundle', fresh ? { cache: 'no-store' } : undefined);
      if (!res.ok) return null;
      const json = await res.json();
      if (json?.success) {
        return {
          websiteSettings: json.websiteSettings,
          homepageConfig: json.homepageConfig,
          navigationLinks: json.navigationLinks || [],
          categories: json.categories || [],
          collections: json.collections || [],
          cmsPages: json.cmsPages || {},
          makerEarningPercent: typeof json.makerEarningPercent === 'number' ? json.makerEarningPercent : undefined,
          stats: json.stats || undefined,
        };
      }
    } catch {}
    return null;
  })().finally(() => {
    if (!fresh) inFlightSiteBundle = null;
  });

  if (!fresh) inFlightSiteBundle = run;
  return run;
}

// -------------------------------------------------------------
// Products Admin (includes hidden/drafts)
// -------------------------------------------------------------
export async function fetchAdminAllProducts(): Promise<Product[]> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/products?includeHidden=1', { headers, cache: 'no-store' });
  const json = await parseJsonOrThrow(res);
  return Array.isArray(json.products) ? json.products : [];
}

export async function bulkUpdateAdminProducts(payload: {
  action: 'publish' | 'hide' | 'unpublish' | 'assign_maker' | 'delete';
  productUuids: string[];
  makerId?: string;
  makerName?: string;
  makerSchool?: string;
}): Promise<{ success: boolean; count: number }> {
  const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
  const normalizedAction = payload.action === 'hide' ? 'unpublish' : payload.action;
  const res = await fetch('/api/admin/products/bulk', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      ...payload,
      action: normalizedAction,
      uuids: payload.productUuids,
    }),
  });
  return parseJsonOrThrow(res);
}

// -------------------------------------------------------------
// Overview Dashboard & Audit Logs
// -------------------------------------------------------------
export async function fetchAdminOverview(): Promise<AdminOverviewResponse> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/admin/overview', { headers, cache: 'no-store' });
  return parseJsonOrThrow(res);
}

export async function fetchAdminActivityLogs(): Promise<AdminActivityLogItem[]> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/admin/activity-logs', { headers, cache: 'no-store' });
  const json = await parseJsonOrThrow(res);
  return Array.isArray(json.logs) ? json.logs : [];
}

// -------------------------------------------------------------
// Categories & Collections
// -------------------------------------------------------------
export async function fetchCategoriesApi(): Promise<CategoryItem[]> {
  const res = await fetch('/api/categories', { cache: 'no-store' });
  const json = await parseJsonOrThrow(res);
  return Array.isArray(json.categories) ? json.categories : [];
}

export async function saveCategoryAction(payload: {
  action: 'create' | 'update' | 'delete' | 'save_all';
  category?: Partial<CategoryItem>;
  id?: string;
  categories?: CategoryItem[];
}): Promise<CategoryItem[]> {
  const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch('/api/categories', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  const json = await parseJsonOrThrow(res);
  return Array.isArray(json.categories) ? json.categories : [];
}

export async function fetchAdminAllCollections(): Promise<CollectionItem[]> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/collections?includeHidden=1', { headers, cache: 'no-store' });
  const json = await parseJsonOrThrow(res);
  return Array.isArray(json.collections) ? json.collections : [];
}

export async function saveCollectionAction(payload: {
  action: 'create' | 'update' | 'delete' | 'toggle_publish' | 'reorder';
  collection?: Partial<CollectionItem>;
  id?: string;
  published?: boolean;
  orderedIds?: string[];
}): Promise<CollectionItem[]> {
  const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch('/api/collections', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  const json = await parseJsonOrThrow(res);
  return Array.isArray(json.collections) ? json.collections : [];
}

// -------------------------------------------------------------
// Homepage, Navigation & CMS Pages
// -------------------------------------------------------------
export async function fetchHomepageConfigApi(): Promise<HomepageConfig> {
  const res = await fetch('/api/homepage-config', { cache: 'no-store' });
  const json = await parseJsonOrThrow(res);
  return json.config;
}

export async function saveHomepageConfigApi(config: Partial<HomepageConfig>): Promise<HomepageConfig> {
  const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch('/api/homepage-config', {
    method: 'POST',
    headers,
    body: JSON.stringify(config),
  });
  const json = await parseJsonOrThrow(res);
  return json.config;
}

export async function fetchNavigationLinksApi(): Promise<NavigationLinkItem[]> {
  const res = await fetch('/api/navigation', { cache: 'no-store' });
  const json = await parseJsonOrThrow(res);
  return Array.isArray(json.links) ? json.links : [];
}

export async function saveNavigationLinksApi(links: NavigationLinkItem[]): Promise<NavigationLinkItem[]> {
  const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch('/api/navigation', {
    method: 'POST',
    headers,
    body: JSON.stringify({ links }),
  });
  const json = await parseJsonOrThrow(res);
  return Array.isArray(json.links) ? json.links : [];
}

export async function fetchCmsPagesApi(): Promise<Record<string, CmsPageRecord>> {
  const res = await fetch('/api/cms/pages', { cache: 'no-store' });
  const json = await parseJsonOrThrow(res);
  return json.pages || {};
}

export async function saveCmsPageApi(slug: string, page: Partial<CmsPageRecord>): Promise<CmsPageRecord> {
  const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch(`/api/cms/pages/${encodeURIComponent(slug)}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(page),
  });
  const json = await parseJsonOrThrow(res);
  return json.page;
}

// -------------------------------------------------------------
// Makers, Customers & Permissions Management
// -------------------------------------------------------------
export async function fetchAdminMakersFull(): Promise<{
  makers: AdminMakerFullItem[];
  staffAccounts: AdminMakerFullItem[];
  globalCommissionPercent: number;
}> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/admin/makers-full', { headers, cache: 'no-store' });
  const json = await parseJsonOrThrow(res);
  return {
    makers: Array.isArray(json.makers) ? json.makers : [],
    staffAccounts: Array.isArray(json.staffAccounts) ? json.staffAccounts : [],
    globalCommissionPercent: Number(json.globalCommissionPercent || 65),
  };
}

export async function createAdminMakerApi(payload: {
  email: string;
  name: string;
  school?: string;
  bio?: string;
  phone?: string;
  craftSpecialty?: string;
  payoutUpi?: string;
  avatarUrl?: string;
  studioLogoUrl?: string;
  isActive?: boolean;
  commissionPercent?: number | null | '';
  hidePhoto?: boolean;
}): Promise<{ id: string; email: string; name: string; school: string }> {
  const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch('/api/admin/makers/create', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  const json = await parseJsonOrThrow(res);
  return json.maker;
}

export async function deleteAdminMakerApi(payload: {
  makerId: string;
  email?: string;
}): Promise<void> {
  const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch('/api/admin/makers/delete', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  await parseJsonOrThrow(res);
}

export async function updateAdminMaker(payload: {
  makerId: string;
  name?: string;
  school?: string;
  bio?: string;
  avatarUrl?: string;
  studioLogoUrl?: string;
  phone?: string;
  craftSpecialty?: string;
  payoutUpi?: string;
  isActive?: boolean;
  commissionPercent?: number | null | '';
  hidePhoto?: boolean;
  syncExistingProducts?: boolean;
}): Promise<void> {
  const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch('/api/admin/makers/update', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  await parseJsonOrThrow(res);
}

export async function assignMakerProductsApi(payload: {
  makerId: string;
  makerName?: string;
  makerSchool?: string;
  productUuids: string[];
}): Promise<number> {
  const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch('/api/admin/makers/assign-products', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  const json = await parseJsonOrThrow(res);
  return Number(json.count || 0);
}

export async function fetchAdminCustomers(): Promise<AdminCustomerSummary[]> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/admin/customers', { headers, cache: 'no-store' });
  const json = await parseJsonOrThrow(res);
  return Array.isArray(json.customers) ? json.customers : [];
}

export async function saveAdminPermissionsApi(payload: {
  userId?: string;
  email?: string;
  permissions: Record<string, boolean>;
}): Promise<Record<string, boolean>> {
  const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch('/api/admin/permissions', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  const json = await parseJsonOrThrow(res);
  return json.permissions || payload.permissions;
}

// -------------------------------------------------------------
// Global Settings, Coupons, Reviews & Email/Helpline
// -------------------------------------------------------------
export async function fetchAdminSettingsApi(): Promise<{
  settings: WebsiteSettings;
  makerEarningPercent: number;
}> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/admin/settings', { headers, cache: 'no-store' });
  const json = await parseJsonOrThrow(res);
  return {
    settings: json.settings,
    makerEarningPercent: Number(json.makerEarningPercent || 65),
  };
}

export async function saveAdminSettingsApi(payload: {
  settings?: Partial<WebsiteSettings>;
  makerEarningPercent?: number;
}): Promise<WebsiteSettings> {
  const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch('/api/admin/settings', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  const json = await parseJsonOrThrow(res);
  return json.settings;
}

export async function fetchCouponsApi(): Promise<CouponItem[]> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/coupons', { headers, cache: 'no-store' });
  const json = await parseJsonOrThrow(res);
  return Array.isArray(json.coupons) ? json.coupons : [];
}

export async function saveCouponAction(payload: {
  action: 'upsert' | 'toggle' | 'delete';
  coupon?: Partial<CouponItem>;
  id?: string;
  code?: string;
}): Promise<CouponItem[]> {
  const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch('/api/admin/coupons', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  const json = await parseJsonOrThrow(res);
  return Array.isArray(json.coupons) ? json.coupons : [];
}

export async function fetchAdminReviewsApi(): Promise<any[]> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/admin/reviews', { headers, cache: 'no-store' });
  const json = await parseJsonOrThrow(res);
  return Array.isArray(json.reviews) ? json.reviews : [];
}

export async function moderateReviewApi(id: string, action: 'approve' | 'hide' | 'delete'): Promise<any[]> {
  const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch('/api/admin/reviews/moderate', {
    method: 'POST',
    headers,
    body: JSON.stringify({ id, action }),
  });
  const json = await parseJsonOrThrow(res);
  return Array.isArray(json.reviews) ? json.reviews : [];
}

export async function fetchAdminEmailSettingsApi(): Promise<AdminEmailSettingsResponse> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/admin/email-settings', { headers, cache: 'no-store' });
  return parseJsonOrThrow(res);
}

export async function saveAdminEmailSettingsApi(payload: {
  supportEmail?: string;
  partnershipsEmail?: string;
  helplinePhone?: string;
  forwardingTargetEmail?: string;
  emailNotificationEnabled?: boolean;
  autoReplyEnabled?: boolean;
}): Promise<WebsiteSettings> {
  const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch('/api/admin/email-settings', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  const json = await parseJsonOrThrow(res);
  return json.settings;
}

export async function sendAdminTestEmailApi(targetEmail?: string): Promise<{
  success: boolean;
  emailSent: boolean;
  status: string;
  message?: string;
  error?: string;
}> {
  const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch('/api/admin/email/test', {
    method: 'POST',
    headers,
    body: JSON.stringify({ targetEmail }),
  });
  const json = await res.json().catch(() => ({}));
  return json;
}

export async function updateContactInquiryStatusApi(
  id: string,
  status: 'new' | 'reviewed' | 'resolved'
): Promise<ContactInquiry[]> {
  const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch('/api/admin/contact-inquiries/update', {
    method: 'POST',
    headers,
    body: JSON.stringify({ id, status }),
  });
  const json = await parseJsonOrThrow(res);
  return Array.isArray(json.inquiries) ? json.inquiries : [];
}

// -------------------------------------------------------------
// Centralized Media Library & Authenticated Storage Upload
// -------------------------------------------------------------
export async function uploadMediaToServer(payload: {
  dataUrl: string;
  fileName: string;
  mimeType?: string;
  folder?: string;
  altText?: string;
}): Promise<{ publicUrl: string; asset?: MediaAssetItem }> {
  const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch('/api/media/upload', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow(res);
}

export async function fetchMediaAssetsApi(): Promise<MediaAssetItem[]> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/admin/media', { headers, cache: 'no-store' });
  const json = await parseJsonOrThrow(res);
  return Array.isArray(json.assets) ? json.assets : [];
}

export async function updateMediaAssetApi(id: string, payload: { altText?: string; folder?: string }): Promise<void> {
  const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch(`/api/admin/media/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify(payload),
  });
  await parseJsonOrThrow(res);
}

export async function deleteMediaAssetApi(
  id: string,
  force = false
): Promise<{ success: boolean; inUse?: boolean; references?: string[]; error?: string }> {
  const headers = await getAuthHeaders();
  const res = await fetch(`/api/admin/media/${encodeURIComponent(id)}${force ? '?force=1' : ''}`, {
    method: 'DELETE',
    headers,
  });
  const json = await res.json().catch(() => ({}));
  if (res.status === 409 && json.inUse) {
    return {
      success: false,
      inUse: true,
      references: json.references || [],
      error: json.error,
    };
  }
  if (!res.ok || json.success === false) {
    throw new Error(json.error || 'Failed to delete media asset');
  }
  return { success: true };
}
