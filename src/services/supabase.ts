import { createClient } from '@supabase/supabase-js';
import {
  HeroContent,
  Product,
  Order,
  UserRole,
  UserStatus,
  CollectionItem,
  ContactInquiry,
  MakerApplicationRecord,
  MakerApplicationStatus,
} from '../types';
import { PRODUCTS } from '../data';

const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL ||
  import.meta.env.NEXT_PUBLIC_SUPABASE_URL ||
  'https://xhzphnfzuutduztukiln.supabase.co';

const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhoenBobmZ6dXV0ZHV6dHVraWxuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODg4ODA1NzIsImV4cCI6MjEwNDQ1NjU3Mn0.EdDl2tf6HQmMDpTqReBs0tb_9E1JJMTTDmU8oyG9qXk';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  name?: string;
  avatar_url?: string;
  role: UserRole;
  status: UserStatus;
  isActive?: boolean;
  school?: string;
  phone?: string;
  grade_class?: string;
  bio?: string;
  payout_upi?: string;
  adminPermissions?: Record<string, boolean>;
  studioLogoUrl?: string;
  craftSpecialty?: string;
  hidePhoto?: boolean;
  isAuthorizedPreLogin?: boolean;
  created_at?: string;
}

// -------------------------------------------------------------
// Authentication Helpers
// -------------------------------------------------------------
export const PRODUCTION_SITE_URL = 
  (typeof import.meta !== 'undefined' && ((import.meta as any).env?.VITE_SITE_URL || (import.meta as any).env?.VITE_APP_URL || (import.meta as any).env?.VITE_PUBLIC_SITE_URL)) ||
  (typeof process !== 'undefined' && (process.env?.SITE_URL || process.env?.VITE_SITE_URL || process.env?.NEXT_PUBLIC_SITE_URL)) ||
  'https://artisanskart.in';

export function getEffectiveAppUrl(): string {
  const currentOrigin = typeof window !== 'undefined' && window.location.origin ? window.location.origin : '';

  // In production or default fallback, return current production domain
  if (!currentOrigin) {
    return PRODUCTION_SITE_URL;
  }

  // If running in development sandbox/preview (e.g. ais-dev, run.app, localhost), return current origin for local callbacks
  return currentOrigin.replace(/\/$/, '');
}

export async function signInWithGoogle(redirectTo?: string) {
  const currentAppUrl = getEffectiveAppUrl();
  const authCallbackUrl = `${currentAppUrl}/auth/callback`;

  let targetRedirect = authCallbackUrl;

  if (redirectTo) {
    if (redirectTo.startsWith('http://') || redirectTo.startsWith('https://')) {
      try {
        const urlObj = new URL(redirectTo);
        if (urlObj.origin === currentAppUrl) {
          targetRedirect = redirectTo;
        }
      } catch (e) {}
    } else if (redirectTo.startsWith('/') && !redirectTo.startsWith('//')) {
      targetRedirect = `${currentAppUrl}${redirectTo}`;
    }
  }

  console.log('[Auth Debug] Current application URL:', typeof window !== 'undefined' ? window.location.origin : '');
  console.log('[Auth Debug] OAuth redirect URL:', targetRedirect);
  console.log('[Auth Debug] Auth callback URL:', authCallbackUrl);

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: targetRedirect,
      queryParams: {
        access_type: 'offline',
        prompt: 'consent',
      },
    },
  });
  if (error) throw error;
  return data;
}

export async function signOutUser() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

function normalizeProfileRow(raw: any): UserProfile {
  const cleanEmail = String(raw?.email || '').trim().toLowerCase();
  const isMaster = cleanEmail === 'ssumollah@gmail.com' || String(raw?.role || '').toLowerCase() === 'master_admin';
  const role: UserRole = isMaster ? 'master_admin' : ((raw?.role || 'customer') as UserRole);
  const status: UserStatus = isMaster ? 'approved' : ((raw?.status || 'approved') as UserStatus);
  const isActive = isMaster ? true : raw?.isActive !== undefined ? Boolean(raw.isActive) : raw?.is_active !== false && status === 'approved';
  return {
    id: String(raw?.id || ''),
    email: raw?.email || '',
    full_name: raw?.full_name || raw?.name || (cleanEmail ? cleanEmail.split('@')[0] : 'Artisan User'),
    name: raw?.name || raw?.full_name || (cleanEmail ? cleanEmail.split('@')[0] : 'Artisan User'),
    avatar_url: raw?.avatar_url || '',
    role,
    status,
    isActive,
    school: raw?.school || (isMaster ? 'ArtisansKart Platform Headquarters' : ''),
    phone: raw?.phone || '',
    bio: raw?.bio || '',
    payout_upi: raw?.payout_upi || '',
    adminPermissions: raw?.adminPermissions || raw?.admin_permissions || undefined,
    studioLogoUrl: raw?.studioLogoUrl || raw?.studio_logo_url || '',
    craftSpecialty: raw?.craftSpecialty || raw?.craft_specialty || '',
    hidePhoto: Boolean(raw?.hidePhoto ?? raw?.hide_photo),
    isAuthorizedPreLogin: Boolean(raw?.isAuthorizedPreLogin),
    created_at: raw?.created_at || raw?.updated_at || new Date().toISOString(),
  };
}

export async function getProfile(userId: string): Promise<UserProfile | null> {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error || !data) {
      return null;
    }
    return normalizeProfileRow(data);
  } catch {
    return null;
  }
}

export async function fetchMySessionProfile(): Promise<UserProfile | null> {
  try {
    const { data: { session } } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
    if (!session?.access_token) return null;

    const res = await fetch('/api/auth/session-profile', {
      headers: { Authorization: `Bearer ${session.access_token}` },
      cache: 'no-store',
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.profile) {
        return normalizeProfileRow(json.profile);
      }
    }
  } catch {}
  return null;
}

// Sync user profile through authenticated server endpoint (authoritative roles, status, isActive, permissions)
export async function ensureUserProfile(
  userId: string,
  email: string,
  fullName?: string,
  avatarUrl?: string
): Promise<UserProfile> {
  const cleanEmail = email.trim().toLowerCase();
  const isMaster = cleanEmail === 'ssumollah@gmail.com';

  try {
    const { data: { session } } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (session?.access_token) {
      headers['Authorization'] = `Bearer ${session.access_token}`;
    }

    if (session?.access_token) {
      const res = await fetch('/api/auth/sync-profile', {
        method: 'POST',
        headers,
        body: JSON.stringify({ fullName, avatarUrl }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.success && data.profile) {
          return normalizeProfileRow(data.profile);
        }
      }
    }
  } catch (err) {
    console.warn('Backend /api/auth/sync-profile notice:', err);
  }

  // Fallback read of existing profile only (never mutate role/status client-side)
  const existingProfile = await getProfile(userId);
  if (existingProfile) {
    return existingProfile;
  }

  return normalizeProfileRow({
    id: userId,
    email: cleanEmail,
    full_name: fullName || (isMaster ? 'Master Author' : cleanEmail.split('@')[0]),
    avatar_url: avatarUrl || '',
    role: isMaster ? 'master_admin' : 'customer',
    status: 'approved',
    isActive: true,
    school: isMaster ? 'ArtisansKart Platform Headquarters' : '',
  });
}

// -------------------------------------------------------------
// Master Author / Admin: User & Role Management
// -------------------------------------------------------------
export async function fetchAllProfiles(): Promise<UserProfile[]> {
  try {
    const { data: { session } } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
    if (!session?.access_token) {
      return [];
    }

    const res = await fetch('/api/admin/users', {
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
      cache: 'no-store',
    });

    if (res.status === 401 || res.status === 403) {
      return [];
    }

    if (res.ok) {
      const json = await res.json();
      if (json.users && Array.isArray(json.users)) {
        return json.users.map((u: any) => normalizeProfileRow(u));
      }
    }
  } catch (e) {
    console.warn('API fetchAllProfiles notice:', e);
  }

  return [];
}

// -------------------------------------------------------------
// Approved Makers Directory for Product Assignment
// -------------------------------------------------------------
export async function fetchApprovedMakers(): Promise<UserProfile[]> {
  try {
    const { data: { session } } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
    if (!session?.access_token) {
      return [];
    }

    const res = await fetch('/api/admin/makers', {
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
      cache: 'no-store',
    });
    if (res.ok) {
      const json = await res.json();
      if (json.makers && Array.isArray(json.makers)) {
        return json.makers.map((u: any) => normalizeProfileRow(u));
      }
    }
  } catch (e) {
    console.warn('API /api/admin/makers notice:', e);
  }
  return [];
}

export async function authorizeNewEmail(payload: {
  email: string;
  name?: string;
  role: UserRole;
  status?: UserStatus;
  school?: string;
  authorized_by?: string;
}) {
  const { data: { session } } = await supabase.auth.getSession();
  const callerEmail = session?.user?.email || payload.authorized_by || 'ssumollah@gmail.com';
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-admin-email': callerEmail,
  };
  if (session?.access_token) {
    headers['Authorization'] = `Bearer ${session.access_token}`;
  }

  const res = await fetch('/api/admin/manage-user', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      action: 'authorize',
      adminEmail: callerEmail,
      authorized_by: callerEmail,
      ...payload,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success === false) {
    throw new Error(data.error || 'Failed to save user authorization.');
  }
  return data;
}

export async function deleteUserAccountApi(userId: string, email: string, adminEmail?: string) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000); // 15 seconds timeout

  try {
    const { data: { session } } = await supabase.auth.getSession();
    const callerEmail = session?.user?.email || adminEmail || 'ssumollah@gmail.com';
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'x-admin-email': callerEmail,
    };
    if (session?.access_token) {
      headers['Authorization'] = `Bearer ${session.access_token}`;
    }

    const res = await fetch('/api/admin/manage-user', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        action: 'delete',
        userId,
        targetUserId: userId,
        id: userId,
        email,
        adminEmail: callerEmail,
      }),
      signal: controller.signal,
    });
    
    clearTimeout(timeoutId);
    
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || 'Failed to delete user account.');
    }
    return data;
  } catch (err: any) {
    clearTimeout(timeoutId);
    if (err.name === 'AbortError') {
      throw new Error('User deletion request timed out.');
    }
    throw err;
  }
}

export async function deauthorizeEmail(email: string, id?: string, adminEmail?: string) {
  return deleteUserAccountApi(id || '', email, adminEmail);
}

export async function updateUserRole(userId: string, role: UserRole, email?: string, school?: string, adminEmail?: string) {
  const { data: { session } } = await supabase.auth.getSession();
  const res = await fetch('/api/admin/update-role', {
    method: 'POST',
    headers: { 
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${session?.access_token}`
    },
    body: JSON.stringify({ targetUserId: userId, userId, email, role, school }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Failed to update user role');
  }
  return data;
}

export async function updateUserStatus(userId: string, status: 'approved' | 'pending' | 'rejected', email?: string, adminEmail?: string) {
  const { data: { session } } = await supabase.auth.getSession();
  const res = await fetch('/api/admin/update-role', {
    method: 'POST',
    headers: { 
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${session?.access_token}`
    },
    body: JSON.stringify({ targetUserId: userId, userId, email, status }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Failed to update status');
  }
  return data;
}

export async function updateUserRoleAndStatus(
  userId: string,
  role: UserRole,
  status: 'approved' | 'pending' | 'rejected',
  email?: string,
  school?: string,
  adminEmail?: string
) {
  const { data: { session } } = await supabase.auth.getSession();
  const res = await fetch('/api/admin/update-role', {
    method: 'POST',
    headers: { 
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${session?.access_token}`
    },
    body: JSON.stringify({ targetUserId: userId, userId, email, role, status, school }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Failed to update role and status');
  }
  return data;
}

// Maker Applications Management
export type MakerApplicationItem = MakerApplicationRecord;

export async function submitMakerApplication(payload: {
  user_id?: string;
  applicant_id?: string;
  full_name?: string;
  applicant_name?: string;
  email?: string;
  applicant_email?: string;
  phone?: string;
  applicant_phone?: string;
  studio_name?: string;
  school?: string;
  craft_type?: string;
  category?: string;
  portfolio_url?: string;
  grade_class?: string;
  message?: string;
  description?: string;
  photos?: string[];
  hidePhoto?: boolean;
}): Promise<MakerApplicationRecord> {
  const { data: { session } } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
  if (!session?.access_token) {
    throw new Error('Please sign in before submitting your Maker application.');
  }

  const normalizedPayload: Record<string, any> = {
    full_name: payload.full_name || payload.applicant_name,
    email: payload.email || payload.applicant_email,
    phone: payload.phone || payload.applicant_phone || '',
    studio_name: payload.studio_name || payload.school || 'Independent Studio',
    craft_type: payload.craft_type || payload.category || 'Handicrafts',
    message: payload.message || payload.description || '',
    photos: payload.photos || [],
  };
  if (typeof payload.hidePhoto === 'boolean') {
    normalizedPayload.hidePhoto = payload.hidePhoto;
  }

  const res = await fetch('/api/maker-applications/submit', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify(normalizedPayload),
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.error || 'Failed to submit maker application.');
  }

  return data.application as MakerApplicationRecord;
}

export async function submitMakerAdditionalInfo(payload: {
  id: string;
  additionalInfoResponse: string;
  phone?: string;
  studioName?: string;
  photos?: string[];
}): Promise<MakerApplicationRecord> {
  const { data: { session } } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
  if (!session?.access_token) {
    throw new Error('Please sign in to submit additional application details.');
  }

  const res = await fetch('/api/maker-applications/submit-info', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify(payload),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Failed to submit additional details.');
  }
  return data.application as MakerApplicationRecord;
}

export async function fetchAllMakerApplications(options?: { mine?: boolean }): Promise<MakerApplicationRecord[]> {
  const { data: { session } } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
  if (!session?.access_token) {
    return [];
  }

  const qs = options?.mine ? '?mine=1' : '';
  const res = await fetch(`/api/maker-applications${qs}`, {
    headers: {
      Authorization: `Bearer ${session.access_token}`,
    },
    cache: 'no-store',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Failed to load maker applications.');
  }

  return Array.isArray(data.applications) ? (data.applications as MakerApplicationRecord[]) : [];
}

export async function reviewMakerApplication(
  appId: string,
  targetUserId: string,
  newStatus: MakerApplicationStatus,
  options?: {
    reviewNotes?: string;
    rejectionReason?: string;
    requestedInfo?: string;
  }
) {
  const { data: { session } } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
  if (!session?.access_token) {
    throw new Error('Admin authentication session required to review applications.');
  }

  const res = await fetch('/api/maker-applications/update-status', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify({
      id: appId,
      user_id: targetUserId,
      status: newStatus,
      reviewNotes: options?.reviewNotes,
      rejectionReason: options?.rejectionReason,
      requestedInfo: options?.requestedInfo,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Failed to update application review status');
  }
  return data;
}

// -------------------------------------------------------------
// CMS / Site Content Storage
// -------------------------------------------------------------
// CMS / Site Content Storage
// -------------------------------------------------------------
export async function fetchHeroCmsContent(): Promise<HeroContent | null> {
  // 1. Try fast same-origin CDN-cached server endpoint first
  try {
    const res = await fetch('/api/cms/hero');
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.heroContent) {
        return json.heroContent;
      }
    }
  } catch (apiErr) {
    // Continue to Supabase direct query fallback
  }

  // 2. Direct Supabase SDK fallback
  try {
    const { data, error } = await supabase
      .from('site_settings')
      .select('value')
      .eq('key', 'hero_section')
      .single();

    if (error || !data) return null;
    
    const val = data.value;
    return {
      badgeText: val.badge_text || val.badgeText,
      headlineLine1: val.headline_line1 || val.headlineLine1,
      headlineLine2: val.headline_line2 || val.headlineLine2,
      headlineLine3: val.headline_line3 || val.headlineLine3,
      subhead: val.subhead,
      mainImage: val.main_image || val.mainImage,
      leftImage: val.left_image || val.leftImage,
      rightImage: val.right_image || val.rightImage,
      mainTag: val.main_tag || val.mainTag,
      leftTag: val.left_tag || val.leftTag,
      rightTag: val.right_tag || val.rightTag,
    };
  } catch (err) {
    console.warn('Supabase site_settings read failed, using cached state:', err);
    return null;
  }
}

export async function saveHeroCmsContent(content: HeroContent) {
  const formatted = {
    badge_text: content.badgeText,
    headline_line1: content.headlineLine1,
    headline_line2: content.headlineLine2,
    headline_line3: content.headlineLine3,
    subhead: content.subhead,
    main_image: content.mainImage,
    left_image: content.leftImage,
    right_image: content.rightImage,
    main_tag: content.mainTag,
    left_tag: content.leftTag,
    right_tag: content.rightTag,
  };

  // Try API route with auth token
  try {
    const { data: { session } } = await supabase.auth.getSession();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'x-admin-email': session?.user?.email || 'ssumollah@gmail.com',
    };
    if (session?.access_token) {
      headers['Authorization'] = `Bearer ${session.access_token}`;
    }
    await fetch('/api/cms/hero', {
      method: 'POST',
      headers,
      body: JSON.stringify(content),
    });
  } catch (e) {}

  const { error } = await supabase
    .from('site_settings')
    .upsert(
      {
        key: 'hero_section',
        value: formatted,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );

  if (error) throw error;
}

// -------------------------------------------------------------
// Supabase Storage Image Uploads
// -------------------------------------------------------------
export async function uploadImageToBucket(file: File, bucket = 'cms-assets'): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const cleanName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
  const filePath = `products/${Date.now()}_${Math.random().toString(36).substring(2, 8)}_${cleanName}`;

  // Try configured bucket first
  let targetBucket = bucket;
  let { error: uploadError } = await supabase.storage
    .from(targetBucket)
    .upload(filePath, file, { upsert: true, contentType: file.type || 'image/jpeg', cacheControl: '31536000' });

  // If target bucket failed and wasn't cms-assets, fallback attempt to cms-assets
  if (uploadError && targetBucket !== 'cms-assets') {
    targetBucket = 'cms-assets';
    const fallbackRes = await supabase.storage
      .from('cms-assets')
      .upload(filePath, file, { upsert: true, contentType: file.type || 'image/jpeg', cacheControl: '31536000' });
    uploadError = fallbackRes.error;
  }

  if (uploadError) throw uploadError;

  const { data } = supabase.storage.from(targetBucket).getPublicUrl(filePath);
  return data.publicUrl;
}

/**
 * Universal image processor for device uploads:
 * 1. Resizes and converts raster images to lightweight WebP on Canvas.
 * 2. Uploads through /api/media/upload (sharp optimization + Storage + Media Library).
 * 3. Falls back safely to direct Storage bucket or lightweight Data URL if needed.
 */
export async function processAndUploadImage(
  file: File,
  bucket = 'cms-assets',
  folder = 'general'
): Promise<string> {
  let outputMime = file.type || 'image/jpeg';

  // 1. Read and resize via Canvas when possible for crisp WebP optimization
  const compressedDataUrl: string = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = (e) => {
      const result = e.target?.result as string;
      if (!result) return reject(new Error('Empty file content'));

      if (file.type === 'image/svg+xml' || file.type === 'image/x-icon' || file.type === 'image/vnd.microsoft.icon') {
        return resolve(result);
      }

      const img = new Image();
      img.onerror = () => resolve(result);
      img.onload = () => {
        const maxDim = 1400;
        let width = img.width;
        let height = img.height;

        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(result);

        ctx.drawImage(img, 0, 0, width, height);
        const webpDataUrl = canvas.toDataURL('image/webp', 0.84);
        if (webpDataUrl.startsWith('data:image/webp')) {
          outputMime = 'image/webp';
          resolve(webpDataUrl);
        } else {
          const fallbackMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
          outputMime = fallbackMime;
          resolve(canvas.toDataURL(fallbackMime, 0.85));
        }
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });

  // 2. Try authenticated server-side /api/media/upload first (indexes into Media Library + persists to Supabase Storage)
  try {
    const { data: { session } } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
    if (session?.access_token) {
      const res = await fetch('/api/media/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          dataUrl: compressedDataUrl,
          fileName: file.name,
          mimeType: outputMime,
          folder,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success && json.publicUrl) {
        return json.publicUrl;
      }
    }
  } catch {}

  // 3. Direct Supabase Storage bucket upload fallback
  try {
    const publicUrl = await uploadImageToBucket(file, bucket);
    if (publicUrl && publicUrl.startsWith('http')) {
      return publicUrl;
    }
  } catch {}

  // 4. Lightweight base64 fallback only if storage is unreachable
  return compressedDataUrl;
}

// -------------------------------------------------------------
// Platform Settings (Customizable Earning Percent)
// -------------------------------------------------------------
export async function fetchPlatformSettings(): Promise<{ makerEarningPercent?: number } | null> {
  try {
    const { data, error } = await supabase
      .from('site_settings')
      .select('value')
      .eq('key', 'platform_settings')
      .single();

    if (error || !data) return null;
    return data.value;
  } catch (err) {
    return null;
  }
}

export async function savePlatformSettings(settings: { makerEarningPercent: number }): Promise<void> {
  try {
    const { error } = await supabase
      .from('site_settings')
      .upsert(
        {
          key: 'platform_settings',
          value: settings,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'key' }
      );

    if (error) {
      console.warn('Notice saving platform_settings to Supabase:', error.message);
    }
  } catch (err: any) {
    console.warn('savePlatformSettings error:', err.message);
  }
}

// -------------------------------------------------------------
// Product Catalog Operations (with in-flight request deduplication)
// -------------------------------------------------------------
let inFlightPublicProducts: Promise<Product[] | null> | null = null;

export async function fetchSupabaseProducts(includeHidden = false, forceFresh = false): Promise<Product[] | null> {
  if (!includeHidden && !forceFresh && inFlightPublicProducts) {
    return inFlightPublicProducts;
  }

  const runFetch = async (): Promise<Product[] | null> => {
    // 1. Try server API endpoint (ETag cached on public path; live no-store when includeHidden or forceFresh)
    try {
      const headers: Record<string, string> = {};
      if (includeHidden) {
        const { data: { session } } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
        if (session?.access_token) headers['Authorization'] = `Bearer ${session.access_token}`;
      }
      const res = await fetch(`/api/products${includeHidden ? '?includeHidden=1' : ''}`, {
        headers,
        ...(includeHidden || forceFresh ? { cache: 'no-store' as RequestCache } : {}),
      });
      if (res.ok) {
        const serverData = await res.json();
        if (serverData.success && Array.isArray(serverData.products)) {
          return serverData.products;
        }
      }
    } catch (e) {}
    return null;
  };

  if (!includeHidden && !forceFresh) {
    inFlightPublicProducts = runFetch().finally(() => {
      inFlightPublicProducts = null;
    });
    const serverProducts = await inFlightPublicProducts;
    if (serverProducts !== null) return serverProducts;
  } else {
    const serverProducts = await runFetch();
    if (serverProducts !== null) return serverProducts;
  }

  // 2. Client-side SDK fallback
  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.warn('Notice fetching products from Supabase:', error.message);
      return [];
    }

    const mappedRemote = (data && !error) ? data.map((item) => {
      const gallery = Array.isArray(item.gallery_urls) && item.gallery_urls.length > 0
        ? item.gallery_urls.filter(Boolean)
        : (Array.isArray(item.gallery_images) && item.gallery_images.length > 0
          ? item.gallery_images.filter(Boolean)
          : (item.image_url ? [item.image_url] : []));
      const primary = item.image_url || gallery[0] || '';
      const allImages = Array.from(new Set([primary, ...gallery].filter(Boolean)));

      const numericId = typeof item.id === 'number' ? item.id : Math.abs(hashCode(item.id));

      return {
        id: numericId,
        uuid: item.id,
        title: item.title,
        category: item.category_name || item.category || 'Handicrafts',
        price: Number(item.price || 0),
        rating: Number(item.rating || 0),
        reviews: Number(item.reviews_count || 0),
        maker: item.maker_name || 'Artisan Creator',
        cls: 'Artisan Studio',
        school: item.maker_school || 'Independent Studio',
        image: primary,
        images: allImages,
        stock: item.stock_status || 'In Stock • Made on Demand',
        description: item.description || '',
        slug: item.slug,
        makerId: item.maker_id,
        source: 'custom' as const,
      };
    }) : [];

    return mappedRemote;
  } catch (err) {
    return [];
  }
}

export async function upsertProductInSupabase(product: Product, makerId?: string) {
  const resolvedMakerId = makerId !== undefined ? makerId : product.makerId;
  const payload = {
    ...product,
    makerId: resolvedMakerId,
  };

  // 1. Try server API endpoint with service role bypass + verified Bearer session
  let serverErrorMessage = '';
  try {
    const { data: { session } } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (session?.access_token) {
      headers['Authorization'] = `Bearer ${session.access_token}`;
    }

    const res = await fetch('/api/products/save', {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });

    const data = await res.json().catch(() => ({}));

    if (res.ok && data.success && data.product) {
      return [data.product];
    }

    if (res.status >= 400 && res.status < 500) {
      serverErrorMessage = data.error || `Product save failed (${res.status})`;
      console.warn('❌ [Server Product Save Error]:', data.error, data.details, data.hint);
    } else if (data.error) {
      serverErrorMessage = data.error;
      console.warn('❌ [Server Product Save Error]:', data.error, data.details, data.hint);
    }
  } catch (err: any) {
    console.warn('Notice calling server save product endpoint:', err.message);
  }

  if (serverErrorMessage) {
    throw new Error(serverErrorMessage);
  }

  // 2. Client-side SDK fallback with normalized columns (only when server is unavailable)
  try {
    const gallery = product.images && product.images.length > 0
      ? product.images
      : (product.image ? [product.image] : []);
    const primary = product.image || gallery[0] || '';
    const cleanSlug = product.slug || titleToSlug(product.title);

    const clientPayload: any = {
      title: product.title,
      slug: cleanSlug,
      description: product.description || '',
      price: Math.max(0, Number(product.price) || 0),
      category_name: product.category || 'Handicrafts',
      image_url: primary,
      gallery_urls: gallery,
      maker_name: product.maker || 'Artisan Creator',
      maker_school: product.school || 'Independent Studio',
      stock_status: product.stock || 'In Stock • Made on Demand',
      rating: Number(product.rating || 0),
      reviews_count: Number(product.reviews || 0),
      is_published: true,
      updated_at: new Date().toISOString(),
    };

    if (product.uuid) {
      clientPayload.id = product.uuid;
    }

    if (makerId && makerId.length === 36) {
      clientPayload.maker_id = makerId;
    }

    const { data: clientData, error } = await supabase
      .from('products')
      .upsert(clientPayload)
      .select();

    if (error) {
      console.error(`❌ [Client Supabase Product Upsert Error]: ${error.message} | Details: ${error.details} | Hint: ${error.hint}`);
      return null;
    }
    return clientData;
  } catch (err: any) {
    console.error('❌ upsertProductInSupabase client error:', err.message);
    return null;
  }
}

export async function deleteProductFromSupabase(id: number | string) {
  // 1. Try server API endpoint with Bearer token
  try {
    const { data: { session } } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
    const headers: Record<string, string> = {};
    if (session?.access_token) {
      headers['Authorization'] = `Bearer ${session.access_token}`;
    }
    const res = await fetch(`/api/products/${id}`, { method: 'DELETE', headers });
    if (res.ok) {
      const data = await res.json();
      if (data.success) return true;
    }
  } catch (e) {}

  // 2. Client-side fallback
  try {
    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', id);

    if (error) {
      console.warn('Notice deleting product from Supabase:', error.message);
      return false;
    }
    return true;
  } catch (err: any) {
    console.warn('deleteProductFromSupabase error:', err.message);
    return false;
  }
}

function titleToSlug(title: string): string {
  return (title || 'craft').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || `craft-${Date.now()}`;
}

function hashCode(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return hash;
}

export async function clearOrdersApi(mode: 'test' | 'all', email: string, confirmationText?: string) {
  const { data: { session } } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (session?.access_token) {
    headers['Authorization'] = `Bearer ${session.access_token}`;
  }

  const res = await fetch('/api/admin/clear-orders', {
    method: 'POST',
    headers,
    body: JSON.stringify({ mode, email, confirmationText }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Failed to clear orders');
  }
  return data;
}

// -------------------------------------------------------------
// Collections Persistence & Management
// -------------------------------------------------------------
export async function fetchCollections(): Promise<CollectionItem[]> {
  try {
    const res = await fetch('/api/collections', { cache: 'no-store' });
    if (res.ok) {
      const json = await res.json();
      if (json.success && Array.isArray(json.collections)) {
        return json.collections;
      }
    }
  } catch (err: any) {
    console.warn('Notice fetching collections from /api/collections:', err?.message);
  }

  // Fallback direct read from Supabase site_settings
  try {
    const { data, error } = await supabase
      .from('site_settings')
      .select('value')
      .eq('key', 'collections_v1')
      .single();

    if (!error && data?.value && Array.isArray(data.value)) {
      return data.value;
    }
  } catch (e) {}

  return [];
}

export async function saveCollection(collection: Partial<CollectionItem>, adminEmail?: string): Promise<{ success: boolean; collections?: CollectionItem[]; error?: string }> {
  try {
    const sessionRes = await supabase.auth.getSession();
    const token = sessionRes.data?.session?.access_token;

    const res = await fetch('/api/collections', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(adminEmail ? { 'x-admin-email': adminEmail } : {}),
      },
      body: JSON.stringify({
        action: collection.id ? 'update' : 'create',
        collection,
        adminEmail,
      }),
    });

    const json = await res.json();
    return json;
  } catch (err: any) {
    return { success: false, error: err.message || 'Failed to save collection' };
  }
}

export async function deleteCollection(id: string, adminEmail?: string): Promise<{ success: boolean; collections?: CollectionItem[]; error?: string }> {
  try {
    const sessionRes = await supabase.auth.getSession();
    const token = sessionRes.data?.session?.access_token;

    const res = await fetch('/api/collections', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(adminEmail ? { 'x-admin-email': adminEmail } : {}),
      },
      body: JSON.stringify({
        action: 'delete',
        id,
        adminEmail,
      }),
    });

    const json = await res.json();
    return json;
  } catch (err: any) {
    return { success: false, error: err.message || 'Failed to delete collection' };
  }
}

export async function togglePublishCollection(id: string, published: boolean, adminEmail?: string): Promise<{ success: boolean; collections?: CollectionItem[]; error?: string }> {
  try {
    const sessionRes = await supabase.auth.getSession();
    const token = sessionRes.data?.session?.access_token;

    const res = await fetch('/api/collections', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(adminEmail ? { 'x-admin-email': adminEmail } : {}),
      },
      body: JSON.stringify({
        action: 'toggle_publish',
        id,
        published,
        adminEmail,
      }),
    });

    const json = await res.json();
    return json;
  } catch (err: any) {
    return { success: false, error: err.message || 'Failed to toggle collection publish status' };
  }
}

// -------------------------------------------------------------
// Contact Inquiries Submission & Fetch
// -------------------------------------------------------------
export interface ContactSubmissionPayload {
  department: 'buyer_support' | 'partnerships';
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  orderNumber?: string;
  studioName?: string;
  craftSpecialty?: string;
  website_trap?: string;
}

export async function submitContactInquiry(payload: ContactSubmissionPayload): Promise<{
  success: boolean;
  inquiryId?: string;
  department?: string;
  departmentEmail?: string;
  emailSent?: boolean;
  emailStatus?: string;
  message?: string;
  error?: string;
}> {
  try {
    const res = await fetch('/api/contact/submit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const json = await res.json();
    return json;
  } catch (err: any) {
    return {
      success: false,
      error: err.message || 'Unable to connect to server. Please check your internet connection.',
    };
  }
}

export async function fetchContactInquiries(adminEmail?: string): Promise<{ success: boolean; inquiries?: ContactInquiry[]; error?: string }> {
  try {
    const sessionRes = await supabase.auth.getSession();
    const token = sessionRes.data?.session?.access_token;

    const res = await fetch('/api/contact/inquiries', {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    const json = await res.json();
    return json;
  } catch (err: any) {
    return { success: false, error: err.message || 'Failed to fetch inquiries' };
  }
}

// -------------------------------------------------------------
// Verified Marketplace Counts, Public Maker Storefronts & Reviews
// -------------------------------------------------------------
export interface MarketplaceStats {
  publishedProductsCount: number;
  registeredMakersCount: number;
  approvedMakersCount: number;
  activeMakersCount: number;
  verifiedReviewsCount: number;
  makerEarningPercent: number;
}

export interface PublicMakerStorefront {
  id: string;
  slug: string;
  name: string;
  studio: string;
  craftSpecialty: string;
  bio: string;
  avatarUrl: string;
  studioLogoUrl?: string;
  hidePhoto?: boolean;
  isApproved: boolean;
  productsCount: number;
  reviewCount: number;
  averageRating: number;
  categories: string[];
  products: Product[];
  reviews?: PersistedProductReview[];
}

export interface PersistedProductReview {
  id: string;
  productId: number;
  productUuid?: string;
  productTitle?: string;
  makerSlug?: string;
  authorName: string;
  authorCity?: string;
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

const inFlightReadCache = new Map<string, Promise<any>>();

function dedupePublicRead<T>(key: string, fn: () => Promise<T>, bypass = false): Promise<T> {
  if (!bypass && inFlightReadCache.has(key)) {
    return inFlightReadCache.get(key) as Promise<T>;
  }
  const p = fn().finally(() => {
    inFlightReadCache.delete(key);
  });
  if (!bypass) inFlightReadCache.set(key, p);
  return p;
}

export async function fetchMarketplaceStats(forceFresh = false): Promise<MarketplaceStats | null> {
  return dedupePublicRead(
    'stats',
    async () => {
      try {
        const res = await fetch('/api/marketplace/stats', forceFresh ? { cache: 'no-store' } : undefined);
        if (res.ok) {
          const json = await res.json();
          if (json.success && json.stats) return json.stats;
        }
      } catch {}
      return null;
    },
    forceFresh
  );
}

export async function fetchPublicMakers(forceFresh = false): Promise<PublicMakerStorefront[]> {
  return dedupePublicRead(
    'public_makers',
    async () => {
      try {
        const res = await fetch('/api/makers/public', forceFresh ? { cache: 'no-store' } : undefined);
        if (res.ok) {
          const json = await res.json();
          if (json.success && Array.isArray(json.makers)) return json.makers;
        }
      } catch {}
      return [];
    },
    forceFresh
  );
}

export async function fetchPublicMakerBySlug(slug: string, forceFresh = false): Promise<PublicMakerStorefront | null> {
  return dedupePublicRead(
    `maker_slug:${slug}`,
    async () => {
      try {
        const res = await fetch(`/api/makers/public/${encodeURIComponent(slug)}`, forceFresh ? { cache: 'no-store' } : undefined);
        if (res.ok) {
          const json = await res.json();
          if (json.success && json.maker) return json.maker;
        }
      } catch {}
      return null;
    },
    forceFresh
  );
}

export async function fetchProductReviewsApi(params?: {
  productId?: number;
  productUuid?: string;
  makerSlug?: string;
}, forceFresh = false): Promise<{ reviews: PersistedProductReview[]; averageRating: number; count: number }> {
  const qs = new URLSearchParams();
  if (params?.productId) qs.set('productId', String(params.productId));
  if (params?.productUuid) qs.set('productUuid', params.productUuid);
  if (params?.makerSlug) qs.set('makerSlug', params.makerSlug);
  const querySuffix = qs.toString() ? `?${qs.toString()}` : '';

  return dedupePublicRead(
    `reviews:${querySuffix}`,
    async () => {
      try {
        const res = await fetch(`/api/reviews${querySuffix}`, forceFresh ? { cache: 'no-store' } : undefined);
        if (res.ok) {
          const json = await res.json();
          if (json.success) {
            return {
              reviews: Array.isArray(json.reviews) ? json.reviews : [],
              averageRating: Number(json.averageRating || 0),
              count: Number(json.count || 0),
            };
          }
        }
      } catch {}
      return { reviews: [], averageRating: 0, count: 0 };
    },
    forceFresh
  );
}

export async function submitProductReviewApi(payload: {
  productId: number;
  productUuid?: string;
  productTitle?: string;
  makerSlug?: string;
  authorName: string;
  authorCity?: string;
  rating: number;
  comment: string;
  orderNumber?: string;
}): Promise<{ success: boolean; review?: PersistedProductReview; error?: string }> {
  try {
    const { data: { session } } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (session?.access_token) {
      headers['Authorization'] = `Bearer ${session.access_token}`;
    }

    const res = await fetch('/api/reviews', {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { success: false, error: json.error || 'Could not save review.' };
    }
    return { success: true, review: json.review };
  } catch (err: any) {
    return { success: false, error: err.message || 'Network error saving review.' };
  }
}

export async function fetchMakerPrivacyApi(): Promise<{
  success: boolean;
  hidePhoto: boolean;
  avatarUrl?: string;
  makerSlug?: string;
  error?: string;
}> {
  try {
    const { data: { session } } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
    const headers: Record<string, string> = {};
    if (session?.access_token) {
      headers['Authorization'] = `Bearer ${session.access_token}`;
    }
    const res = await fetch('/api/maker/privacy', { headers });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { success: false, hidePhoto: false, error: json.error || 'Could not load privacy settings.' };
    }
    return {
      success: true,
      hidePhoto: Boolean(json.hidePhoto),
      avatarUrl: json.avatarUrl || '',
      makerSlug: json.makerSlug || '',
    };
  } catch (err: any) {
    return { success: false, hidePhoto: false, error: err.message || 'Network error.' };
  }
}

export async function updateMakerPrivacyApi(hidePhoto: boolean): Promise<{
  success: boolean;
  hidePhoto: boolean;
  makerSlug?: string;
  error?: string;
}> {
  try {
    const { data: { session } } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (session?.access_token) {
      headers['Authorization'] = `Bearer ${session.access_token}`;
    }
    const res = await fetch('/api/maker/privacy', {
      method: 'POST',
      headers,
      body: JSON.stringify({ hidePhoto: Boolean(hidePhoto) }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { success: false, hidePhoto: Boolean(hidePhoto), error: json.error || 'Could not update photo preference.' };
    }
    return {
      success: true,
      hidePhoto: Boolean(json.hidePhoto),
      makerSlug: json.makerSlug || '',
    };
  } catch (err: any) {
    return { success: false, hidePhoto: Boolean(hidePhoto), error: err.message || 'Network error.' };
  }
}

