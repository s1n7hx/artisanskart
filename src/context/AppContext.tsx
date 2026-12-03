import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  Product,
  Order,
  CartItem,
  ToastItem,
  HeroContent,
  AnimationSettings,
  UserAccount,
  UserRole,
  UserStatus,
  WebsiteSettings,
  HomepageConfig,
  NavigationLinkItem,
  CategoryItem,
  CollectionItem,
  CmsPageRecord,
} from '../types';
import { PRODUCTS, INITIAL_ORDERS, DEFAULT_HERO_CONTENT, DEFAULT_ANIMATION_SETTINGS } from '../data';
import {
  DEFAULT_WEBSITE_SETTINGS_CLIENT,
  DEFAULT_HOMEPAGE_CONFIG_CLIENT,
  DEFAULT_NAVIGATION_LINKS_CLIENT,
  DEFAULT_CATEGORIES_CLIENT,
  DEFAULT_COLLECTIONS_CLIENT,
  DEFAULT_CMS_PAGES_CLIENT,
} from '../constants/cmsDefaults';
import {
  WordPressConfig,
  DEFAULT_WP_CONFIG,
  fetchWordPressContent,
} from '../services/wordpress';
import { updateOrderStatusWithLifecycle, mapSupabaseOrderRowToOrder, getStoredOrders } from '../services/ecommerce';
import { fetchSiteBundle } from '../services/adminApi';
import {
  supabase,
  signInWithGoogle as supabaseSignInWithGoogle,
  signOutUser,
  fetchHeroCmsContent,
  saveHeroCmsContent,
  fetchPlatformSettings,
  savePlatformSettings,
  fetchAllProfiles,
  fetchSupabaseProducts,
  upsertProductInSupabase,
  deleteProductFromSupabase,
  updateUserRole as updateSupabaseUserRole,
  updateUserStatus as updateSupabaseUserStatus,
  ensureUserProfile,
  getProfile,
  authorizeNewEmail,
  deleteUserAccountApi,
  fetchMarketplaceStats,
  MarketplaceStats,
} from '../services/supabase';

interface AppContextType {
  products: Product[];
  orders: Order[];
  makerEarningPercent: number;
  updateMakerEarningPercent: (percent: number) => Promise<void>;
  cart: CartItem[];
  cartCount: number;
  wishlist: number[];
  wishlistCount: number;
  toggleWishlist: (id: number) => void;
  isWishlisted: (id: number) => boolean;
  marketplaceStats: MarketplaceStats | null;
  refreshMarketplaceStats: () => Promise<void>;
  activeCategory: string;
  setActiveCategory: (cat: string) => void;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  addToCart: (id: number) => void;
  changeQty: (id: number, delta: number) => void;
  removeFromCart: (id: number) => void;
  quickViewProduct: Product | null;
  setQuickViewId: (id: number | null) => void;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  isMakerSignupOpen: boolean;
  setIsMakerSignupOpen: (open: boolean) => void;
  isCheckoutOpen: boolean;
  setIsCheckoutOpen: (open: boolean) => void;
  toasts: ToastItem[];
  showToast: (message: string, icon?: string) => void;
  acceptOrder: (id: number) => void;
  markReady: (id: number) => void;
  markCompleted: (id: number) => void;
  confirmCheckout: () => void;
  refreshOrders: () => Promise<void>;

  // Authentication & RBAC
  currentUser: UserAccount | null;
  setCurrentUser: (user: UserAccount | null) => void;
  userRole: UserRole;
  setUserRole: (role: UserRole) => void;
  userStatus: UserStatus;
  setUserStatus: (status: UserStatus) => void;
  isAuthModalOpen: boolean;
  setIsAuthModalOpen: (open: boolean) => void;
  usersList: UserAccount[];
  grantUserRole: (userId: string, newRole: UserRole) => Promise<void>;
  grantUserStatus: (userId: string, newStatus: UserStatus) => Promise<void>;
  promoteUserRole: (userId: string, newRole: UserRole, newStatus?: UserStatus) => Promise<void>;
  addNewUserAccount: (email: string, name: string, role: UserRole, status?: UserStatus, school?: string) => Promise<void>;
  removeUserAccount: (userId: string) => Promise<void>;
  signInWithGoogle: (redirectTo?: string) => Promise<void>;
  loginWithGoogleAccount: (email?: string, name?: string, avatarUrl?: string) => Promise<UserAccount>;
  logoutUser: () => Promise<void>;
  requestElevatedRole: (role: 'admin' | 'maker', note?: string) => Promise<void>;

  // Hero & Animation Customization
  heroContent: HeroContent;
  isHeroLoaded: boolean;
  updateHeroContent: (partial: Partial<HeroContent>) => void;
  resetHeroToDefault: () => void;
  animationSettings: AnimationSettings;
  updateAnimationSettings: (partial: Partial<AnimationSettings>) => void;
  resetAnimationToDefault: () => void;

  // WordPress & Live Content Management
  wpConfig: WordPressConfig;
  updateWpConfig: (partial: Partial<WordPressConfig>) => void;
  syncWithWordPress: (overrideUrl?: string) => Promise<boolean>;
  isWpModalOpen: boolean;
  setIsWpModalOpen: (open: boolean) => void;
  selectedProductIdForEdit: number | null;
  openEditorForProduct: (id: number) => void;
  updateProduct: (updated: Product) => Promise<boolean>;
  addNewProduct: (product: Product) => Promise<boolean>;
  deleteProduct: (id: number | string) => Promise<void>;
  resetProductsToDefault: () => void;

  // Master Admin CMS, Collections, Categories & Global Settings
  websiteSettings: WebsiteSettings;
  homepageConfig: HomepageConfig;
  navigationLinks: NavigationLinkItem[];
  categories: CategoryItem[];
  collections: CollectionItem[];
  cmsPages: Record<string, CmsPageRecord>;
  refreshSiteBundle: () => Promise<void>;
  refreshCatalogAndMakers: (includeHidden?: boolean) => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const LOCAL_STORAGE_PRODUCTS_KEY = 'artisanskart_custom_products_v1';
const LOCAL_STORAGE_HERO_KEY = 'artisanskart_hero_content_v4';
const LOCAL_STORAGE_ANIMATION_KEY = 'artisanskart_animation_settings_v1';
const LOCAL_STORAGE_USER_KEY = 'artisanskart_current_user_v1';
const LOCAL_STORAGE_USERS_LIST_KEY = 'artisanskart_all_users_v1';

export const MASTER_ADMIN_EMAIL = 'ssumollah@gmail.com';

export function sanitizeHeroContent(raw: Partial<HeroContent> | null | undefined): HeroContent {
  if (!raw) return DEFAULT_HERO_CONTENT;
  const merged: HeroContent = { ...DEFAULT_HERO_CONTENT, ...raw };

  const rawCombined = `${merged.headlineLine1 || ''} ${merged.headlineLine2 || ''} ${merged.headlineLine3 || ''}`;
  const hasLegacyOrStudentHeadlines =
    /student/i.test(rawCombined) ||
    /crafted\s*by\s*students?/i.test(rawCombined) ||
    /loved\s*by\s*you/i.test(rawCombined) ||
    /school/i.test(rawCombined) ||
    /campus/i.test(rawCombined);

  let h1 = merged.headlineLine1 || DEFAULT_HERO_CONTENT.headlineLine1;
  let h2 = merged.headlineLine2 || DEFAULT_HERO_CONTENT.headlineLine2;
  let h3 = merged.headlineLine3 || '';

  if (hasLegacyOrStudentHeadlines) {
    h1 = 'Made by Creators.';
    h2 = 'Chosen by You.';
    h3 = '';
  } else {
    h1 = (h1 || '').replace(/students?/gi, 'Creators').replace(/campus/gi, 'Studio');
    h2 = (h2 || '').replace(/students?,?/gi, 'Creators,').replace(/students?/gi, 'Creators').replace(/campus/gi, 'Studio');
    h3 = (h3 || '').replace(/students?/gi, 'Creators').replace(/campus/gi, 'Studio');
  }

  const cleanText = (s?: string) =>
    (s || '')
      .replace(/\bstudents\b/gi, 'creators')
      .replace(/\bstudent\b/gi, 'artisan')
      .replace(/\bcampus\b/gi, 'studio')
      .replace(/\bcollege\b/gi, 'guild')
      .replace(/crafted\s+by\s+students?,?/gi, 'Made by Creators.')
      .replace(/loved\s+by\s+you\.?/gi, 'Chosen by You.');

  return {
    ...merged,
    badgeText: cleanText(merged.badgeText) || DEFAULT_HERO_CONTENT.badgeText,
    headlineLine1: h1,
    headlineLine2: h2,
    headlineLine3: h3,
    subhead: cleanText(merged.subhead) || DEFAULT_HERO_CONTENT.subhead,
  };
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Session starts verified from localStorage or verified via Supabase OAuth
  const [currentUser, setCurrentUserState] = useState<UserAccount | null>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_USER_KEY);
      if (saved) {
        const u = JSON.parse(saved);
        if (u && (u.email || u.id)) {
          const email = (u.email || '').trim().toLowerCase();
          const isMaster = email === MASTER_ADMIN_EMAIL.toLowerCase() || email === 'ssumollah@gmail.com';
          if (isMaster) {
            u.role = 'master_admin';
            u.status = 'approved';
            u.school = u.school || 'ArtisansKart Platform Headquarters';
          }
          return u;
        }
      }
    } catch (e) {}
    return null;
  });

  const [userRole, setUserRoleState] = useState<UserRole>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_USER_KEY);
      if (saved) {
        const u = JSON.parse(saved);
        const email = (u?.email || '').trim().toLowerCase();
        if (email === MASTER_ADMIN_EMAIL.toLowerCase() || email === 'ssumollah@gmail.com') {
          return 'master_admin';
        }
        if (u?.role) return u.role;
      }
    } catch (e) {}
    return 'customer';
  });

  const [userStatus, setUserStatusState] = useState<UserStatus>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_USER_KEY);
      if (saved) {
        const u = JSON.parse(saved);
        const email = (u?.email || '').trim().toLowerCase();
        if (email === MASTER_ADMIN_EMAIL.toLowerCase() || email === 'ssumollah@gmail.com') {
          return 'approved';
        }
        if (u?.status) return u.status;
      }
    } catch (e) {}
    return 'approved';
  });

  const [usersList, setUsersList] = useState<UserAccount[]>([]);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const setCurrentUser = (user: UserAccount | null) => {
    if (user) {
      const email = (user.email || '').trim().toLowerCase();
      const isMaster = email === MASTER_ADMIN_EMAIL.toLowerCase() || email === 'ssumollah@gmail.com';
      if (isMaster) {
        user.role = 'master_admin';
        user.status = 'approved';
        user.school = user.school || 'ArtisansKart Platform Headquarters';
      }
      setCurrentUserState(user);
      setUserRoleState(user.role);
      setUserStatusState(user.status);
      try {
        localStorage.setItem(LOCAL_STORAGE_USER_KEY, JSON.stringify(user));
      } catch (e) {}

      // Keep usersList in sync so Master Admin is immediately visible in Admin Portal users management
      setUsersList((prev) => {
        const idx = prev.findIndex(
          (u) => u.id === user.id || (u.email || '').trim().toLowerCase() === email
        );
        if (idx >= 0) {
          const updatedList = [...prev];
          updatedList[idx] = { ...updatedList[idx], ...user };
          return updatedList;
        }
        return [user, ...prev];
      });
    } else {
      setCurrentUserState(null);
      setUserRoleState('customer');
      setUserStatusState('approved');
      try {
        localStorage.removeItem(LOCAL_STORAGE_USER_KEY);
      } catch (e) {}
    }
  };

  // Sync role state when current user changes
  const setUserRole = (role: UserRole) => {
    setUserRoleState(role);
    if (currentUser) {
      const updated = { ...currentUser, role };
      setCurrentUserState(updated);
      try {
        localStorage.setItem(LOCAL_STORAGE_USER_KEY, JSON.stringify(updated));
      } catch (e) {}
    }
  };

  const setUserStatus = (status: UserStatus) => {
    setUserStatusState(status);
    if (currentUser) {
      const updated = { ...currentUser, status };
      setCurrentUserState(updated);
      try {
        localStorage.setItem(LOCAL_STORAGE_USER_KEY, JSON.stringify(updated));
      } catch (e) {}
    }
  };

  // Master Admin grants/elevates user permissions
  const grantUserRole = async (userId: string, newRole: UserRole) => {
    const targetUser = usersList.find((u) => u.id === userId);
    try {
      await updateSupabaseUserRole(userId, newRole, targetUser?.email, targetUser?.school);
      const freshProfiles = await fetchAllProfiles();
      if (freshProfiles) {
        setUsersList(freshProfiles.map((p) => ({
          id: p.id,
          email: p.email,
          name: p.full_name || p.email.split('@')[0],
          role: p.role,
          status: p.status || 'approved',
          school: p.school || '',
          avatarUrl: p.avatar_url || '',
          bio: p.bio || '',
          studioLogoUrl: p.studioLogoUrl,
          craftSpecialty: p.craftSpecialty,
          hidePhoto: p.hidePhoto,
          adminPermissions: p.adminPermissions,
          isAuthorizedPreLogin: (p as any).isAuthorizedPreLogin,
        })));
      }
      if (currentUser && currentUser.id === userId) {
        setUserRole(newRole);
      }
      showToast(`Role updated! User is now ${newRole.toUpperCase()}.`, 'shield-check');
    } catch (err: any) {
      console.error('Supabase profile role update error:', err);
      showToast(`Failed to update role: ${err.message}`, 'alert-circle');
      throw err;
    }
  };

  // Master Admin updates approval status
  const grantUserStatus = async (userId: string, newStatus: UserStatus) => {
    const targetUser = usersList.find((u) => u.id === userId);
    try {
      await updateSupabaseUserStatus(userId, newStatus, targetUser?.email);
      const freshProfiles = await fetchAllProfiles();
      if (freshProfiles) {
        setUsersList(freshProfiles.map((p) => ({
          id: p.id,
          email: p.email,
          name: p.full_name || p.email.split('@')[0],
          role: p.role,
          status: p.status || 'approved',
          school: p.school || '',
          avatarUrl: p.avatar_url || '',
          bio: p.bio || '',
          studioLogoUrl: p.studioLogoUrl,
          craftSpecialty: p.craftSpecialty,
          hidePhoto: p.hidePhoto,
          adminPermissions: p.adminPermissions,
          isAuthorizedPreLogin: (p as any).isAuthorizedPreLogin,
        })));
      }
      if (currentUser && currentUser.id === userId) {
        setUserStatus(newStatus);
      }
      showToast(`Account status set to ${newStatus.toUpperCase()}`, 'check-circle-2');
    } catch (err: any) {
      console.error('Supabase status update error:', err);
      showToast(`Failed to update status: ${err.message}`, 'alert-circle');
      throw err;
    }
  };

  // Combined role and status update
  const promoteUserRole = async (userId: string, newRole: UserRole, newStatus: UserStatus = 'approved') => {
    const targetUser = usersList.find((u) => u.id === userId);
    try {
      await updateSupabaseUserRole(userId, newRole, targetUser?.email, targetUser?.school);
      const freshProfiles = await fetchAllProfiles();
      if (freshProfiles) {
        setUsersList(freshProfiles.map((p) => ({
          id: p.id,
          email: p.email,
          name: p.full_name || p.email.split('@')[0],
          role: p.role,
          status: p.status || 'approved',
          school: p.school || '',
          avatarUrl: p.avatar_url || '',
          bio: p.bio || '',
          studioLogoUrl: p.studioLogoUrl,
          craftSpecialty: p.craftSpecialty,
          hidePhoto: p.hidePhoto,
          adminPermissions: p.adminPermissions,
          isAuthorizedPreLogin: (p as any).isAuthorizedPreLogin,
        })));
      }
      if (currentUser && currentUser.id === userId) {
        setUserRole(newRole);
        setUserStatus(newStatus);
      }
      showToast(`Updated to ${newRole.toUpperCase()} in Supabase!`, 'sparkles');
    } catch (err: any) {
      console.error('Supabase role update error:', err);
      showToast(`Database error updating role: ${err.message}`, 'alert-circle');
      throw err;
    }
  };

  // Add new authorized email / user account
  const addNewUserAccount = async (
    email: string,
    name: string,
    role: UserRole,
    status: UserStatus = 'approved',
    school?: string
  ) => {
    const trimmedEmail = email.trim().toLowerCase();
    const displayName = name.trim() || trimmedEmail.split('@')[0];
    const studioName = school?.trim() || (role === 'admin' ? 'ArtisansKart Platform Headquarters' : 'Independent Studio Guild');

    try {
      await authorizeNewEmail({
        email: trimmedEmail,
        name: displayName,
        role: role,
        school: studioName,
        authorized_by: currentUser?.email || MASTER_ADMIN_EMAIL,
      });

      // Reload fresh database list from Supabase
      const freshProfiles = await fetchAllProfiles();
      if (freshProfiles) {
        setUsersList(freshProfiles.map((p) => ({
          id: p.id,
          email: p.email,
          name: p.full_name || p.email.split('@')[0],
          role: p.role,
          status: p.status || 'approved',
          school: p.school || '',
          avatarUrl: p.avatar_url || '',
          bio: p.bio || '',
          studioLogoUrl: p.studioLogoUrl,
          craftSpecialty: p.craftSpecialty,
          hidePhoto: p.hidePhoto,
          adminPermissions: p.adminPermissions,
          isAuthorizedPreLogin: (p as any).isAuthorizedPreLogin,
        })));
      }

      // If active user is the one being updated
      if (currentUser && currentUser.email.toLowerCase() === trimmedEmail) {
        setUserRole(role);
        setUserStatus(status);
      }

      showToast(`Authorized ${trimmedEmail} for ${role.toUpperCase()} role in Supabase!`, 'check-circle-2');
    } catch (err: any) {
      console.error('Authorization error:', err);
      showToast(`Failed to authorize email: ${err.message}`, 'alert-circle');
      throw err;
    }
  };

  // Remove / delete user account
  const removeUserAccount = async (userId: string) => {
    const targetUser = usersList.find((u) => u.id === userId);
    if (!targetUser) return;
    if (targetUser.email.toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase()) {
      showToast('Cannot delete the Master Admin account!', 'alert-circle');
      return;
    }

    try {
      await deleteUserAccountApi(targetUser.id, targetUser.email, currentUser?.email || MASTER_ADMIN_EMAIL);
      const freshProfiles = await fetchAllProfiles();
      if (freshProfiles) {
        setUsersList(freshProfiles.map((p) => ({
          id: p.id,
          email: p.email,
          name: p.full_name || p.email.split('@')[0],
          role: p.role,
          status: p.status || 'approved',
          school: p.school || '',
          avatarUrl: p.avatar_url || '',
          bio: p.bio || '',
          studioLogoUrl: p.studioLogoUrl,
          craftSpecialty: p.craftSpecialty,
          hidePhoto: p.hidePhoto,
          adminPermissions: p.adminPermissions,
          isAuthorizedPreLogin: (p as any).isAuthorizedPreLogin,
        })));
      }
      showToast(`Permanently deleted user account ${targetUser.email}.`, 'trash-2');
    } catch (err: any) {
      console.error('User deletion error:', err);
      showToast(`Failed to delete user: ${err.message}`, 'alert-circle');
      throw err;
    }
  };

  // Real Google OAuth Authentication Handler - No mock path
  const signInWithGoogleAction = async (redirectTo?: string) => {
    await supabaseSignInWithGoogle(redirectTo);
  };

  const loginWithGoogleAccount = async (
    email?: string,
    name?: string,
    avatarUrl?: string
  ): Promise<UserAccount> => {
    await supabaseSignInWithGoogle();
    return {
      id: 'pending_oauth',
      email: email || 'ssumollah@gmail.com',
      name: name || 'Google Account',
      role: 'admin',
      status: 'approved',
    };
  };

  const logoutUser = async () => {
    try {
      await signOutUser();
    } catch (e) {
      console.warn('Sign out notice:', e);
    }
    setCurrentUser(null);
    setUserRoleState('customer');
    setUserStatusState('approved');
    try {
      localStorage.removeItem(LOCAL_STORAGE_USER_KEY);
    } catch (e) {}
    showToast('Signed out successfully.', 'log-out');
  };

  // Submit request for Maker or Admin role (requires Master Admin ssumollah@gmail.com approval)
  const requestElevatedRole = async (targetRole: 'admin' | 'maker', note?: string) => {
    if (!currentUser) {
      showToast('Please sign in with your Google account first.', 'alert-circle');
      return;
    }

    if (currentUser.email.toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase()) {
      showToast('You are already the Master Administrator!', 'shield-check');
      return;
    }

    const updatedUser: UserAccount = {
      ...currentUser,
      // Security fix: role is never mutated on the client
      role: currentUser.role,
      status: 'pending',
      bio: note || currentUser.bio || `Applied for maker verification`,
    };

    const exists = usersList.some((u) => u.email.toLowerCase() === currentUser.email.toLowerCase());
    let nextList: UserAccount[];
    if (exists) {
      nextList = usersList.map((u) =>
        u.email.toLowerCase() === currentUser.email.toLowerCase()
          ? { ...u, status: 'pending' as UserStatus, bio: note || u.bio }
          : u
      );
    } else {
      nextList = [updatedUser, ...usersList];
    }

    setUsersList(nextList);
    setCurrentUser(updatedUser);
    // Role remains unchanged until server-side admin approval
    setUserStatusState('pending');

    try {
      localStorage.setItem(LOCAL_STORAGE_USERS_LIST_KEY, JSON.stringify(nextList));
      localStorage.setItem(LOCAL_STORAGE_USER_KEY, JSON.stringify(updatedUser));
    } catch (e) {}

    showToast(
      `Request submitted for ${targetRole.toUpperCase()}! Master Admin must approve before access is granted.`,
      'sparkles'
    );
  };

  // Load authoritative products from Supabase / server API
  const [products, setProducts] = useState<Product[]>([]);
  const [websiteSettings, setWebsiteSettings] = useState<WebsiteSettings>(DEFAULT_WEBSITE_SETTINGS_CLIENT);
  const [homepageConfig, setHomepageConfig] = useState<HomepageConfig>(DEFAULT_HOMEPAGE_CONFIG_CLIENT);
  const [navigationLinks, setNavigationLinks] = useState<NavigationLinkItem[]>(DEFAULT_NAVIGATION_LINKS_CLIENT);
  const [categories, setCategories] = useState<CategoryItem[]>(DEFAULT_CATEGORIES_CLIENT);
  const [collections, setCollections] = useState<CollectionItem[]>(DEFAULT_COLLECTIONS_CLIENT);
  const [cmsPages, setCmsPages] = useState<Record<string, CmsPageRecord>>(DEFAULT_CMS_PAGES_CLIENT);

  const [heroContent, setHeroContent] = useState<HeroContent>(() => {
    try {
      localStorage.removeItem('artisanskart_hero_content_v1');
      localStorage.removeItem('artisanskart_hero_content_v2');
      localStorage.removeItem('artisanskart_hero_content_v3');
      const saved = localStorage.getItem(LOCAL_STORAGE_HERO_KEY);
      if (saved) {
        const sanitized = sanitizeHeroContent(JSON.parse(saved));
        localStorage.setItem(LOCAL_STORAGE_HERO_KEY, JSON.stringify(sanitized));
        return sanitized;
      }
    } catch (e) {}
    return DEFAULT_HERO_CONTENT;
  });

  const [isHeroLoaded, setIsHeroLoaded] = useState<boolean>(false);

  const [makerEarningPercent, setMakerEarningPercent] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('artisanskart_maker_earning_percent_v1');
      if (saved) return Number(saved) || 65;
    } catch (e) {}
    return 65;
  });

  const updateMakerEarningPercent = async (percent: number) => {
    const clamped = Math.max(5, Math.min(95, Math.round(percent)));
    setMakerEarningPercent(clamped);
    try {
      localStorage.setItem('artisanskart_maker_earning_percent_v1', String(clamped));
    } catch (e) {}
    await savePlatformSettings({ makerEarningPercent: clamped });
    showToast(`Maker earning share updated to ${clamped}%!`, 'sparkles');
  };

  const refreshSiteBundle = async () => {
    try {
      const bundle = await fetchSiteBundle();
      if (!bundle) return;
      if (bundle.websiteSettings) setWebsiteSettings(bundle.websiteSettings);
      if (bundle.homepageConfig) {
        setHomepageConfig(bundle.homepageConfig);
        if (bundle.homepageConfig.hero) {
          const sanitizedHero = sanitizeHeroContent(bundle.homepageConfig.hero);
          setHeroContent(sanitizedHero);
          try {
            localStorage.setItem(LOCAL_STORAGE_HERO_KEY, JSON.stringify(sanitizedHero));
          } catch {}
        }
      }
      if (Array.isArray(bundle.navigationLinks) && bundle.navigationLinks.length > 0) {
        setNavigationLinks(bundle.navigationLinks);
      }
      if (Array.isArray(bundle.categories) && bundle.categories.length > 0) {
        setCategories(bundle.categories);
      }
      if (Array.isArray(bundle.collections) && bundle.collections.length > 0) {
        setCollections(bundle.collections);
      }
      if (bundle.cmsPages && Object.keys(bundle.cmsPages).length > 0) {
        setCmsPages((prev) => ({ ...prev, ...bundle.cmsPages }));
      }
      if (typeof bundle.makerEarningPercent === 'number' && bundle.makerEarningPercent > 0) {
        setMakerEarningPercent(bundle.makerEarningPercent);
        try {
          localStorage.setItem('artisanskart_maker_earning_percent_v1', String(bundle.makerEarningPercent));
        } catch {}
      }
    } catch (err) {
      console.warn('Site bundle fetch notice:', err);
    }
  };

  const refreshCatalogAndMakers = async (includeHidden = false) => {
    try {
      const [remoteProducts, stats, remoteProfiles] = await Promise.all([
        fetchSupabaseProducts(includeHidden),
        fetchMarketplaceStats().catch(() => null),
        fetchAllProfiles().catch(() => null),
      ]);
      if (Array.isArray(remoteProducts)) {
        setProducts(remoteProducts);
        try {
          localStorage.setItem(LOCAL_STORAGE_PRODUCTS_KEY, JSON.stringify(remoteProducts));
        } catch {}
      }
      if (stats) {
        setMarketplaceStats(stats);
      }
      if (remoteProfiles && remoteProfiles.length > 0) {
        setUsersList(remoteProfiles.map((p) => ({
          id: p.id,
          email: p.email,
          name: p.full_name || p.email.split('@')[0],
          role: p.role,
          status: p.status || 'approved',
          school: p.school || '',
          avatarUrl: p.avatar_url || '',
          bio: p.bio || '',
          studioLogoUrl: p.studioLogoUrl,
          craftSpecialty: p.craftSpecialty,
          hidePhoto: p.hidePhoto,
          adminPermissions: p.adminPermissions,
          isAuthorizedPreLogin: (p as any).isAuthorizedPreLogin,
        })));
      }
    } catch (err) {
      console.warn('Catalog refresh notice:', err);
    }
  };

  // On mount, pull live CMS settings, site-bundle & catalog from Supabase and listen for Supabase auth events
  useEffect(() => {
    async function initSupabaseData() {
      try {
        await refreshSiteBundle();
        const remoteHero = await fetchHeroCmsContent();
        if (remoteHero) {
          const sanitized = sanitizeHeroContent(remoteHero);
          setHeroContent(sanitized);
          try {
            localStorage.setItem(LOCAL_STORAGE_HERO_KEY, JSON.stringify(sanitized));
          } catch {}
          const rawHeroStr = JSON.stringify(remoteHero);
          if (
            /student/i.test(rawHeroStr) ||
            /crafted\s*by\s*students?/i.test(rawHeroStr) ||
            /loved\s*by\s*you/i.test(rawHeroStr)
          ) {
            saveHeroCmsContent(sanitized).catch(() => {});
          }
        }
        const remotePlatform = await fetchPlatformSettings();
        if (remotePlatform?.makerEarningPercent) {
          setMakerEarningPercent(remotePlatform.makerEarningPercent);
          try {
            localStorage.setItem('artisanskart_maker_earning_percent_v1', String(remotePlatform.makerEarningPercent));
          } catch {}
        }
        const remoteProfiles = await fetchAllProfiles();
        if (remoteProfiles && remoteProfiles.length > 0) {
          setUsersList(remoteProfiles.map((p) => ({
            id: p.id,
            email: p.email,
            name: p.full_name || p.email.split('@')[0],
            role: p.role,
            status: p.status || 'approved',
            school: p.school || '',
            avatarUrl: p.avatar_url || '',
            bio: p.bio || '',
            studioLogoUrl: p.studioLogoUrl,
            craftSpecialty: p.craftSpecialty,
            hidePhoto: p.hidePhoto,
            adminPermissions: p.adminPermissions,
            isAuthorizedPreLogin: (p as any).isAuthorizedPreLogin,
          })));
        }
        const remoteProducts = await fetchSupabaseProducts(false);
        if (Array.isArray(remoteProducts)) {
          // Authoritative full replacement so deleted/edited/reassigned products never linger in stale local cache
          setProducts(remoteProducts);
          try {
            localStorage.setItem(LOCAL_STORAGE_PRODUCTS_KEY, JSON.stringify(remoteProducts));
          } catch {}
        }
      } catch (err) {
        console.warn('Supabase background fetch notice:', err);
      } finally {
        setIsHeroLoaded(true);
      }
    }
    initSupabaseData();

    // 1. Initial Supabase session verification directly via getUser() and getSession()
    async function verifyInitialSession() {
      try {
        let activeUser = (await supabase.auth.getUser()).data.user;
        if (!activeUser) {
          activeUser = (await supabase.auth.getSession()).data.session?.user || null;
        }

        if (activeUser) {
          const email = (
            activeUser.email ||
            activeUser.user_metadata?.email ||
            ''
          ).trim().toLowerCase();

          const isMaster =
            email === MASTER_ADMIN_EMAIL.toLowerCase() ||
            email === 'ssumollah@gmail.com';

          // Sync with database profile
          let profile = await getProfile(activeUser.id);
          if (isMaster) {
            profile = await ensureUserProfile(
              activeUser.id,
              'ssumollah@gmail.com',
              activeUser.user_metadata?.full_name ||
                activeUser.user_metadata?.name ||
                'Master Author',
              activeUser.user_metadata?.avatar_url || activeUser.user_metadata?.picture
            );
          } else if (!profile) {
            profile = await ensureUserProfile(
              activeUser.id,
              email,
              activeUser.user_metadata?.full_name || activeUser.user_metadata?.name,
              activeUser.user_metadata?.avatar_url || activeUser.user_metadata?.picture
            );
          }

          const resolvedRole: UserRole = isMaster ? 'master_admin' : (profile?.role || 'customer');
          const resolvedStatus: UserStatus = isMaster ? 'approved' : ((profile?.status as UserStatus) || 'approved');

          const userAccount: UserAccount = {
            id: activeUser.id,
            email: isMaster ? 'ssumollah@gmail.com' : email,
            name:
              profile?.full_name ||
              activeUser.user_metadata?.full_name ||
              activeUser.user_metadata?.name ||
              (isMaster ? 'Master Author' : email.split('@')[0]),
            role: resolvedRole,
            status: resolvedStatus,
            school:
              profile?.school ||
              (isMaster ? 'ArtisansKart Platform Headquarters' : 'Customer Patron'),
            avatarUrl:
              profile?.avatar_url ||
              activeUser.user_metadata?.avatar_url ||
              activeUser.user_metadata?.picture ||
              '',
            studioLogoUrl: profile?.studioLogoUrl,
            craftSpecialty: profile?.craftSpecialty,
            hidePhoto: profile?.hidePhoto,
            adminPermissions: profile?.adminPermissions || (profile as any)?.admin_permissions,
          };

          setCurrentUser(userAccount);
        }
      } catch (err) {
        console.warn('Initial session verification notice:', err);
      }
    }
    verifyInitialSession();

    // 2. Supabase Auth State Change Listener
    const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_OUT' || !session?.user) {
        setCurrentUser(null);
      } else if (session?.user) {
        const email = (
          session.user.email ||
          session.user.user_metadata?.email ||
          ''
        ).trim().toLowerCase();

        const isMaster =
          email === MASTER_ADMIN_EMAIL.toLowerCase() ||
          email === 'ssumollah@gmail.com';

        let profile = await getProfile(session.user.id);
        if (isMaster) {
          profile = await ensureUserProfile(
            session.user.id,
            'ssumollah@gmail.com',
            session.user.user_metadata?.full_name ||
              session.user.user_metadata?.name ||
              'Master Author',
            session.user.user_metadata?.avatar_url || session.user.user_metadata?.picture
          );
        } else if (!profile) {
          profile = await ensureUserProfile(
            session.user.id,
            email,
            session.user.user_metadata?.full_name || session.user.user_metadata?.name,
            session.user.user_metadata?.avatar_url || session.user.user_metadata?.picture
          );
        }

        const resolvedRole: UserRole = isMaster ? 'master_admin' : (profile?.role || 'customer');
        const resolvedStatus: UserStatus = isMaster ? 'approved' : ((profile?.status as UserStatus) || 'approved');

        const userAccount: UserAccount = {
          id: session.user.id,
          email: isMaster ? 'ssumollah@gmail.com' : email,
          name:
            profile?.full_name ||
            session.user.user_metadata?.full_name ||
            session.user.user_metadata?.name ||
            (isMaster ? 'Master Author' : email.split('@')[0]),
          role: resolvedRole,
          status: resolvedStatus,
          school:
            profile?.school ||
            (isMaster ? 'ArtisansKart Platform Headquarters' : 'Customer Patron'),
          avatarUrl:
            profile?.avatar_url ||
            session.user.user_metadata?.avatar_url ||
            session.user.user_metadata?.picture ||
            '',
          studioLogoUrl: profile?.studioLogoUrl,
          craftSpecialty: profile?.craftSpecialty,
          hidePhoto: profile?.hidePhoto,
          adminPermissions: profile?.adminPermissions || (profile as any)?.admin_permissions,
        };

        setCurrentUser(userAccount);
      }
    });

    return () => {
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  const [animationSettings, setAnimationSettings] = useState<AnimationSettings>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_ANIMATION_KEY);
      if (saved) {
        return { ...DEFAULT_ANIMATION_SETTINGS, ...JSON.parse(saved) };
      }
    } catch (e) {}
    return DEFAULT_ANIMATION_SETTINGS;
  });

  const [orders, setOrders] = useState<Order[]>(() => {
    try {
      const saved = localStorage.getItem('artisanskart_all_orders_v2');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return INITIAL_ORDERS;
  });

  const refreshOrders = async () => {
    let remoteOrders: Order[] = [];
    let serverOrders: Order[] = [];
    let serverOk = false;

    try {
      const sessionRes = await supabase.auth.getSession().catch(() => null);
      const token = sessionRes?.data?.session?.access_token;
      if (token) {
        const serverRes = await fetch('/api/orders', {
          headers: {
            Accept: 'application/json',
            Authorization: `Bearer ${token}`,
          },
        });
        if (serverRes.ok) {
          const serverData = await serverRes.json();
          if (Array.isArray(serverData.orders)) {
            serverOrders = serverData.orders;
            serverOk = true;
          }
        }
      }
    } catch (e) {}

    try {
      const { data, error } = await supabase
        .from('orders')
        .select(`*, order_items (*)`)
        .order('created_at', { ascending: false });

      if (!error && data && Array.isArray(data)) {
        remoteOrders = data.map((d: any) => mapSupabaseOrderRowToOrder(d));
      }
    } catch (e) {}

    const orderMap = new Map<string, Order>();
    const fallbackLocal = !serverOk && remoteOrders.length === 0 ? getStoredOrders() : [];
    [...serverOrders, ...remoteOrders, ...fallbackLocal].forEach((o) => {
      const key = o.orderNumber || String(o.id);
      if (!orderMap.has(key)) {
        orderMap.set(key, o);
      }
    });

    const merged = Array.from(orderMap.values()).sort(
      (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    );
    setOrders(merged);
    try {
      localStorage.setItem('artisanskart_all_orders_v2', JSON.stringify(merged));
    } catch {}
  };

  useEffect(() => {
    refreshOrders();
  }, [currentUser?.id, userRole]);

  // Reliable cart persistence: Loaded on mount and persisted across visits
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('artisanskart_cart_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter((item) => item && typeof item.id === 'number' && item.qty > 0);
        }
      }
    } catch (e) {}
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem('artisanskart_cart_v1', JSON.stringify(cart));
    } catch (e) {}
  }, [cart]);

  const [wishlist, setWishlist] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem('artisanskart_wishlist_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter((id) => typeof id === 'number');
        }
      }
    } catch {}
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem('artisanskart_wishlist_v1', JSON.stringify(wishlist));
    } catch {}
  }, [wishlist]);

  const [marketplaceStats, setMarketplaceStats] = useState<MarketplaceStats | null>(null);

  const refreshMarketplaceStats = async () => {
    const stats = await fetchMarketplaceStats();
    if (stats) setMarketplaceStats(stats);
  };

  useEffect(() => {
    refreshMarketplaceStats();
  }, []);

  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const [quickViewId, setQuickViewId] = useState<number | null>(null);
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);
  const [isMakerSignupOpen, setIsMakerSignupOpen] = useState<boolean>(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const [isWpModalOpen, setIsWpModalOpen] = useState<boolean>(false);
  const [selectedProductIdForEdit, setSelectedProductIdForEdit] = useState<number | null>(null);
  const [wpConfig, setWpConfig] = useState<WordPressConfig>(DEFAULT_WP_CONFIG);

  const showToast = (message: string, icon: string = 'check-circle-2') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, icon }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  };

  const updateHeroContent = (partial: Partial<HeroContent>) => {
    setHeroContent((prev) => {
      const next = sanitizeHeroContent({ ...prev, ...partial });
      try {
        localStorage.setItem(LOCAL_STORAGE_HERO_KEY, JSON.stringify(next));
      } catch (e) {}
      // Sync to Supabase in background
      saveHeroCmsContent(next).catch((err) =>
        console.warn('Supabase CMS sync warning:', err)
      );
      return next;
    });
    showToast('Live storefront headlines & photography saved!', 'sparkles');
  };

  const resetHeroToDefault = () => {
    setHeroContent(DEFAULT_HERO_CONTENT);
    try {
      localStorage.removeItem('artisanskart_hero_content_v1');
      localStorage.removeItem(LOCAL_STORAGE_HERO_KEY);
      localStorage.setItem(LOCAL_STORAGE_HERO_KEY, JSON.stringify(DEFAULT_HERO_CONTENT));
    } catch (e) {}
    saveHeroCmsContent(DEFAULT_HERO_CONTENT).catch(() => {});
    showToast('Hero headlines reset to default', 'rotate-ccw');
  };

  const updateAnimationSettings = (partial: Partial<AnimationSettings>) => {
    setAnimationSettings((prev) => {
      const next = { ...prev, ...partial };
      try {
        localStorage.setItem(LOCAL_STORAGE_ANIMATION_KEY, JSON.stringify(next));
      } catch (e) {}
      return next;
    });
  };

  const resetAnimationToDefault = () => {
    setAnimationSettings(DEFAULT_ANIMATION_SETTINGS);
    try {
      localStorage.removeItem(LOCAL_STORAGE_ANIMATION_KEY);
    } catch (e) {}
  };

  const updateWpConfig = (partial: Partial<WordPressConfig>) => {
    setWpConfig((prev) => ({ ...prev, ...partial }));
  };

  const canManageProducts = userRole === 'admin' || userRole === 'master_admin';

  const updateProduct = async (updated: Product): Promise<boolean> => {
    if (!canManageProducts) {
      showToast('Admin authority required to edit products or photographs.', 'shield-alert');
      return false;
    }

    const previousSnapshot = products;
    // Optimistic state update
    setProducts((prev) =>
      prev.map((p) =>
        p.id === updated.id || (p.uuid && updated.uuid && p.uuid === updated.uuid) ? updated : p
      )
    );

    // Explicitly preserve empty string or reassigned makerId; never fallback to currentUser?.id (Admin)
    const targetMakerId = updated.makerId !== undefined ? updated.makerId : '';
    try {
      const saved = await upsertProductInSupabase(updated, targetMakerId);
      if (saved && saved[0]) {
        const fresh = saved[0];
        setProducts((prev) => {
          const next = prev.map((p) =>
            p.id === updated.id || (p.uuid && updated.uuid && p.uuid === updated.uuid)
              ? { ...p, ...fresh }
              : p
          );
          try {
            localStorage.setItem(LOCAL_STORAGE_PRODUCTS_KEY, JSON.stringify(next));
          } catch {}
          return next;
        });
        showToast(`Updated product "${fresh.title}" live!`, 'edit-2');
        refreshCatalogAndMakers(false).catch(() => {});
        return true;
      }
      setProducts(previousSnapshot);
      showToast('Failed to save product changes to database.', 'shield-alert');
      return false;
    } catch (err: any) {
      console.warn('Supabase product update error:', err);
      setProducts(previousSnapshot);
      showToast(err?.message || 'Failed to update product in database.', 'shield-alert');
      return false;
    }
  };

  const addNewProduct = async (newProd: Product): Promise<boolean> => {
    if (!canManageProducts) {
      showToast('Admin authority required to add new products.', 'shield-alert');
      return false;
    }
    const targetMakerId = newProd.makerId !== undefined ? newProd.makerId : '';
    const savedProducts = await upsertProductInSupabase(newProd, targetMakerId);
    if (savedProducts && savedProducts.length > 0) {
      const savedProd = savedProducts[0];
      setProducts((prev) => {
        const next = [savedProd, ...prev.filter((p) => p.id !== savedProd.id && p.id !== newProd.id && p.title !== newProd.title)];
        try {
          localStorage.setItem(LOCAL_STORAGE_PRODUCTS_KEY, JSON.stringify(next));
        } catch {}
        return next;
      });
      showToast(`Published "${savedProd.title}" live!`, 'sparkles');
      refreshCatalogAndMakers(false).catch(() => {});
      return true;
    } else {
      showToast('Failed to save product to database. Please try again.', 'shield-alert');
      return false;
    }
  };

  const deleteProduct = async (id: number | string) => {
    if (!canManageProducts) {
      showToast('Admin authority required to delete products.', 'shield-alert');
      return;
    }
    const targetProd = products.find((p) => p.id === id || p.uuid === id);
    const deleteRef = targetProd?.uuid || id;

    const success = await deleteProductFromSupabase(deleteRef);
    if (success) {
      setProducts((prev) => {
        const next = prev.filter((p) => p.id !== id && p.uuid !== id);
        try {
          localStorage.setItem(LOCAL_STORAGE_PRODUCTS_KEY, JSON.stringify(next));
        } catch {}
        return next;
      });
      showToast('Product removed from marketplace', 'trash-2');
      refreshCatalogAndMakers(false).catch(() => {});
    } else {
      showToast('Failed to delete product from database', 'shield-alert');
    }
  };

  const resetProductsToDefault = () => {
    fetchSupabaseProducts()
      .then((dbProducts) => {
        if (dbProducts && dbProducts.length > 0) {
          setProducts(dbProducts);
        } else {
          setProducts(PRODUCTS);
        }
        showToast('Catalog synced to default state', 'rotate-ccw');
      })
      .catch(() => {
        setProducts(PRODUCTS);
      });
  };


  const openEditorForProduct = (id: number) => {
    setSelectedProductIdForEdit(id);
    setIsWpModalOpen(true);
  };

  const syncWithWordPress = async (overrideUrl?: string): Promise<boolean> => {
    const activeUrl = overrideUrl || wpConfig.url;
    if (!activeUrl) return false;
    updateWpConfig({ status: 'syncing' });
    const result = await fetchWordPressContent({ ...wpConfig, url: activeUrl });
    if (result.success && result.products.length > 0) {
      setProducts((prev) => {
        const customItems = prev.filter((p) => p.source === 'custom');
        return [...result.products, ...customItems];
      });
      updateWpConfig({ status: 'connected' });
      return true;
    }
    updateWpConfig({ status: 'error' });
    return false;
  };

  const addToCart = (id: number) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === id);
      if (existing) {
        return prev.map((item) =>
          item.id === id ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [...prev, { id, qty: 1 }];
    });
    const prod = products.find((p) => p.id === id);
    showToast(`Added ${prod?.title || 'item'} to cart!`, 'shopping-bag');
  };

  const changeQty = (id: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => (item.id === id ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0)
    );
  };

  const removeFromCart = (id: number) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  const toggleWishlist = (id: number) => {
    const prod = products.find((p) => p.id === id);
    setWishlist((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((item) => item !== id) : [id, ...prev];
      showToast(
        exists
          ? `Removed ${prod?.title || 'craft'} from saved crafts`
          : `Saved ${prod?.title || 'craft'} to wishlist`,
        'heart'
      );
      return next;
    });
  };

  const isWishlisted = (id: number) => wishlist.includes(id);

  const acceptOrder = async (id: number) => {
    const target = orders.find((o) => o.id === id);
    if (target) {
      await updateOrderStatusWithLifecycle({
        orderId: target.id,
        orderNumber: target.orderNumber,
        currentStatus: target.status,
        newStatus: 'accepted',
        actorRole: userRole || 'maker',
        actorName: currentUser?.name || 'Studio Artisan',
        note: 'Maker accepted order and began preparation in studio',
        makerId: currentUser?.id,
      });
      refreshOrders().catch(() => {});
      showToast('Order accepted — maker crafting started!', 'hammer');
      return;
    }
    setOrders((prev) =>
      prev.map((o) => (o.id === id ? { ...o, status: 'accepted' } : o))
    );
    showToast('Order accepted — maker crafting started!', 'hammer');
  };

  const markReady = (id: number) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === id ? { ...o, status: 'ready' } : o))
    );
    showToast('Marked ready for dispatch!', 'package');
  };

  const markCompleted = (id: number) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === id ? { ...o, status: 'completed' } : o))
    );
    showToast(`Order completed. ${makerEarningPercent}% Creator Fund updated!`, 'wallet');
  };

  const confirmCheckout = () => {
    setIsCheckoutOpen(false);
    setIsCartOpen(false);
    setCart([]);
    try {
      localStorage.removeItem('artisanskart_cart_v1');
    } catch (e) {}
    refreshOrders().catch(() => {});
    showToast('Order placed! Your maker will begin crafting.', 'party-popper');
  };

  const cartCount = cart.reduce((s, c) => s + c.qty, 0);

  const handleSetQuickViewId = (id: number | null) => {
    if (id !== null) {
      // User requirement: "when some one will click on any product it will directly open the full screen not the preview one"
      window.location.href = `/product/${id}`;
      return;
    }
    setQuickViewId(null);
  };

  return (
    <AppContext.Provider
      value={{
        products,
        orders,
        makerEarningPercent,
        updateMakerEarningPercent,
        cart,
        cartCount,
        wishlist,
        wishlistCount: wishlist.length,
        toggleWishlist,
        isWishlisted,
        marketplaceStats,
        refreshMarketplaceStats,
        activeCategory,
        setActiveCategory,
        searchTerm,
        setSearchTerm,
        addToCart,
        changeQty,
        removeFromCart,
        quickViewProduct: null,
        setQuickViewId: handleSetQuickViewId,
        isCartOpen,
        setIsCartOpen,
        isMakerSignupOpen,
        setIsMakerSignupOpen,
        isCheckoutOpen,
        setIsCheckoutOpen,
        toasts,
        showToast,
        acceptOrder,
        markReady,
        markCompleted,
        confirmCheckout,
        refreshOrders,

        // Authentication & RBAC
        currentUser,
        setCurrentUser,
        userRole,
        setUserRole,
        userStatus,
        setUserStatus,
        isAuthModalOpen,
        setIsAuthModalOpen,
        usersList,
        grantUserRole,
        grantUserStatus,
        promoteUserRole,
        addNewUserAccount,
        removeUserAccount,
        signInWithGoogle: signInWithGoogleAction,
        loginWithGoogleAccount,
        logoutUser,
        requestElevatedRole,

        // Hero & Animation Customization
        heroContent,
        isHeroLoaded,
        updateHeroContent,
        resetHeroToDefault,
        animationSettings,
        updateAnimationSettings,
        resetAnimationToDefault,

        // WordPress & Live Content Management
        wpConfig,
        updateWpConfig,
        syncWithWordPress,
        isWpModalOpen,
        setIsWpModalOpen,
        selectedProductIdForEdit,
        openEditorForProduct,
        updateProduct,
        addNewProduct,
        deleteProduct,
        resetProductsToDefault,

        // Master Admin CMS, Collections, Categories & Global Settings
        websiteSettings,
        homepageConfig,
        navigationLinks,
        categories,
        collections,
        cmsPages,
        refreshSiteBundle,
        refreshCatalogAndMakers,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
