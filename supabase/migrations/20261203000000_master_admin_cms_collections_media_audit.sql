-- ==============================================================================
-- ArtisansKart: Master Admin Control Center, Normalized CMS, Collections,
-- Media Library, Email Forwarding, Coupons & Security Audit Migration
-- Migration: 20261203000000_master_admin_cms_collections_media_audit.sql
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Extend public.products with full Catalog & SEO management columns
-- ------------------------------------------------------------------------------
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS subcategory TEXT DEFAULT '';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS original_price NUMERIC;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS stock_quantity INT DEFAULT 15;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS is_made_to_order BOOLEAN DEFAULT true;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS is_featured BOOLEAN DEFAULT false;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS is_published BOOLEAN DEFAULT true;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS visibility TEXT DEFAULT 'published';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS collection_ids JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS seo_title TEXT DEFAULT '';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS seo_description TEXT DEFAULT '';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS materials TEXT DEFAULT '';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS dimensions TEXT DEFAULT '';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS weight TEXT DEFAULT '';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS care_instructions TEXT DEFAULT '';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS prep_time_days INT DEFAULT 3;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS sales_count INT DEFAULT 0;

-- ------------------------------------------------------------------------------
-- 2. Extend public.profiles with Maker Studio Management fields
-- ------------------------------------------------------------------------------
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone TEXT DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS studio_logo_url TEXT DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS craft_specialty TEXT DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS commission_percent NUMERIC;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS hide_photo BOOLEAN DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS admin_permissions JSONB DEFAULT '{}'::jsonb;

-- ------------------------------------------------------------------------------
-- 3. Categories Table (normalized)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT DEFAULT '',
  image_url TEXT DEFAULT '',
  parent_id TEXT,
  is_active BOOLEAN DEFAULT true,
  is_featured BOOLEAN DEFAULT false,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS slug TEXT;
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS description TEXT DEFAULT '';
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS image_url TEXT DEFAULT '';
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS is_featured BOOLEAN DEFAULT false;
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS sort_order INT DEFAULT 0;

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
GRANT ALL ON TABLE public.categories TO postgres, service_role;
GRANT SELECT ON TABLE public.categories TO anon, authenticated;

DROP POLICY IF EXISTS "Public can read active categories" ON public.categories;
CREATE POLICY "Public can read active categories" ON public.categories
  FOR SELECT TO public
  USING (is_active = true);

DROP POLICY IF EXISTS "Admins manage categories" ON public.categories;
CREATE POLICY "Admins manage categories" ON public.categories
  FOR ALL TO authenticated
  USING (
    LOWER(TRIM(COALESCE(auth.jwt() ->> 'email', ''))) = 'ssumollah@gmail.com'
    OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'master_admin'))
  );

-- ------------------------------------------------------------------------------
-- 4. Collections Table (normalized)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.collections (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  badge TEXT DEFAULT '',
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  category_filter TEXT DEFAULT '',
  cover_image TEXT DEFAULT '',
  collage_images JSONB DEFAULT '[]'::jsonb,
  product_ids JSONB DEFAULT '[]'::jsonb,
  is_featured_home BOOLEAN DEFAULT false,
  is_published BOOLEAN DEFAULT true,
  sort_order INT DEFAULT 0,
  seo_title TEXT DEFAULT '',
  seo_description TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.collections ENABLE ROW LEVEL SECURITY;
GRANT ALL ON TABLE public.collections TO postgres, service_role;
GRANT SELECT ON TABLE public.collections TO anon, authenticated;

DROP POLICY IF EXISTS "Public can read published collections" ON public.collections;
CREATE POLICY "Public can read published collections" ON public.collections
  FOR SELECT TO public
  USING (is_published = true);

DROP POLICY IF EXISTS "Admins manage collections" ON public.collections;
CREATE POLICY "Admins manage collections" ON public.collections
  FOR ALL TO authenticated
  USING (
    LOWER(TRIM(COALESCE(auth.jwt() ->> 'email', ''))) = 'ssumollah@gmail.com'
    OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'master_admin'))
  );

-- ------------------------------------------------------------------------------
-- 5. Website Settings Table (public storefront config separated from secrets)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.website_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_public BOOLEAN DEFAULT true,
  updated_by TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.website_settings ENABLE ROW LEVEL SECURITY;
GRANT ALL ON TABLE public.website_settings TO postgres, service_role;
GRANT SELECT ON TABLE public.website_settings TO anon, authenticated;

DROP POLICY IF EXISTS "Public can read public website_settings" ON public.website_settings;
CREATE POLICY "Public can read public website_settings" ON public.website_settings
  FOR SELECT TO public
  USING (is_public = true);

DROP POLICY IF EXISTS "Admins manage website_settings" ON public.website_settings;
CREATE POLICY "Admins manage website_settings" ON public.website_settings
  FOR ALL TO authenticated
  USING (
    LOWER(TRIM(COALESCE(auth.jwt() ->> 'email', ''))) = 'ssumollah@gmail.com'
    OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'master_admin'))
  );

-- Harden public.site_settings so sensitive keys cannot be queried by anon
DROP POLICY IF EXISTS "Anyone can read site_settings" ON public.site_settings;
DROP POLICY IF EXISTS "Public can read site_settings" ON public.site_settings;
CREATE POLICY "Public can read non-sensitive site_settings" ON public.site_settings
  FOR SELECT TO public
  USING (
    key IN (
      'hero_section',
      'branding',
      'announcement_bar',
      'platform_settings',
      'collections_v1',
      'maker_privacy_preferences_v1',
      'public_website_config_v1',
      'public_homepage_config_v1',
      'public_navigation_v1',
      'public_cms_pages_v1',
      'public_categories_v1'
    )
    OR LOWER(TRIM(COALESCE(auth.jwt() ->> 'email', ''))) = 'ssumollah@gmail.com'
    OR (auth.jwt() ->> 'role') = 'service_role'
  );

-- ------------------------------------------------------------------------------
-- 6. Homepage Sections & Navigation Links & CMS Pages
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.homepage_sections (
  id TEXT PRIMARY KEY,
  section_key TEXT UNIQUE NOT NULL,
  title TEXT DEFAULT '',
  subtitle TEXT DEFAULT '',
  is_enabled BOOLEAN DEFAULT true,
  sort_order INT DEFAULT 0,
  config JSONB DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.homepage_sections ENABLE ROW LEVEL SECURITY;
GRANT ALL ON TABLE public.homepage_sections TO postgres, service_role;
GRANT SELECT ON TABLE public.homepage_sections TO anon, authenticated;

DROP POLICY IF EXISTS "Public read homepage_sections" ON public.homepage_sections;
CREATE POLICY "Public read homepage_sections" ON public.homepage_sections
  FOR SELECT TO public USING (true);

DROP POLICY IF EXISTS "Admins manage homepage_sections" ON public.homepage_sections;
CREATE POLICY "Admins manage homepage_sections" ON public.homepage_sections
  FOR ALL TO authenticated
  USING (
    LOWER(TRIM(COALESCE(auth.jwt() ->> 'email', ''))) = 'ssumollah@gmail.com'
    OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'master_admin'))
  );

CREATE TABLE IF NOT EXISTS public.navigation_links (
  id TEXT PRIMARY KEY,
  location TEXT NOT NULL CHECK (location IN ('header', 'footer_shop', 'footer_makers', 'footer_support')),
  label TEXT NOT NULL,
  path TEXT NOT NULL,
  is_external BOOLEAN DEFAULT false,
  is_enabled BOOLEAN DEFAULT true,
  sort_order INT DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.navigation_links ENABLE ROW LEVEL SECURITY;
GRANT ALL ON TABLE public.navigation_links TO postgres, service_role;
GRANT SELECT ON TABLE public.navigation_links TO anon, authenticated;

DROP POLICY IF EXISTS "Public read navigation_links" ON public.navigation_links;
CREATE POLICY "Public read navigation_links" ON public.navigation_links
  FOR SELECT TO public USING (is_enabled = true);

DROP POLICY IF EXISTS "Admins manage navigation_links" ON public.navigation_links;
CREATE POLICY "Admins manage navigation_links" ON public.navigation_links
  FOR ALL TO authenticated
  USING (
    LOWER(TRIM(COALESCE(auth.jwt() ->> 'email', ''))) = 'ssumollah@gmail.com'
    OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'master_admin'))
  );

CREATE TABLE IF NOT EXISTS public.cms_pages (
  slug TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  subtitle TEXT DEFAULT '',
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  draft_content JSONB,
  is_published BOOLEAN DEFAULT true,
  seo_title TEXT DEFAULT '',
  seo_description TEXT DEFAULT '',
  updated_by TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.cms_pages ENABLE ROW LEVEL SECURITY;
GRANT ALL ON TABLE public.cms_pages TO postgres, service_role;
GRANT SELECT ON TABLE public.cms_pages TO anon, authenticated;

DROP POLICY IF EXISTS "Public read published cms_pages" ON public.cms_pages;
CREATE POLICY "Public read published cms_pages" ON public.cms_pages
  FOR SELECT TO public USING (is_published = true);

DROP POLICY IF EXISTS "Admins manage cms_pages" ON public.cms_pages;
CREATE POLICY "Admins manage cms_pages" ON public.cms_pages
  FOR ALL TO authenticated
  USING (
    LOWER(TRIM(COALESCE(auth.jwt() ->> 'email', ''))) = 'ssumollah@gmail.com'
    OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'master_admin'))
  );

-- ------------------------------------------------------------------------------
-- 7. Centralized Media Library (Supabase Storage Registry)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.media_assets (
  id TEXT PRIMARY KEY,
  bucket TEXT NOT NULL DEFAULT 'cms-assets',
  storage_path TEXT NOT NULL,
  public_url TEXT NOT NULL,
  file_name TEXT NOT NULL,
  mime_type TEXT DEFAULT 'image/jpeg',
  size_bytes BIGINT DEFAULT 0,
  folder TEXT DEFAULT 'general',
  alt_text TEXT DEFAULT '',
  uploaded_by TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.media_assets ENABLE ROW LEVEL SECURITY;
GRANT ALL ON TABLE public.media_assets TO postgres, service_role;
GRANT SELECT ON TABLE public.media_assets TO authenticated;

DROP POLICY IF EXISTS "Admins manage media_assets" ON public.media_assets;
CREATE POLICY "Admins manage media_assets" ON public.media_assets
  FOR ALL TO authenticated
  USING (
    LOWER(TRIM(COALESCE(auth.jwt() ->> 'email', ''))) = 'ssumollah@gmail.com'
    OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'master_admin'))
  );

-- Ensure cms-assets bucket exists and is public read
INSERT INTO storage.buckets (id, name, public)
VALUES ('cms-assets', 'cms-assets', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Public Read cms-assets" ON storage.objects;
CREATE POLICY "Public Read cms-assets" ON storage.objects
  FOR SELECT TO public USING (bucket_id = 'cms-assets');

-- ------------------------------------------------------------------------------
-- 8. Extend Coupons & Audit Logs & Email Forwarding Logs
-- ------------------------------------------------------------------------------
ALTER TABLE public.coupons ADD COLUMN IF NOT EXISTS description TEXT DEFAULT '';
ALTER TABLE public.coupons ADD COLUMN IF NOT EXISTS waive_packaging BOOLEAN DEFAULT false;
ALTER TABLE public.coupons ADD COLUMN IF NOT EXISTS waive_shipping BOOLEAN DEFAULT false;
ALTER TABLE public.coupons ADD COLUMN IF NOT EXISTS is_test_coupon BOOLEAN DEFAULT false;

CREATE TABLE IF NOT EXISTS public.admin_activity_logs (
  id TEXT PRIMARY KEY,
  actor_id TEXT,
  actor_email TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  summary TEXT NOT NULL,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_activity_logs_created_at ON public.admin_activity_logs(created_at DESC);

ALTER TABLE public.admin_activity_logs ENABLE ROW LEVEL SECURITY;
GRANT ALL ON TABLE public.admin_activity_logs TO postgres, service_role;

DROP POLICY IF EXISTS "Only Master Admin reads audit logs" ON public.admin_activity_logs;
CREATE POLICY "Only Master Admin reads audit logs" ON public.admin_activity_logs
  FOR SELECT TO authenticated
  USING (
    LOWER(TRIM(COALESCE(auth.jwt() ->> 'email', ''))) = 'ssumollah@gmail.com'
    OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'master_admin')
  );

CREATE TABLE IF NOT EXISTS public.support_email_logs (
  id TEXT PRIMARY KEY,
  dedup_key TEXT UNIQUE NOT NULL,
  inbox_email TEXT NOT NULL,
  forwarded_to TEXT NOT NULL,
  sender_name TEXT DEFAULT '',
  sender_email TEXT DEFAULT '',
  subject TEXT DEFAULT '',
  status TEXT DEFAULT 'queued',
  error_message TEXT DEFAULT '',
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.support_email_logs ENABLE ROW LEVEL SECURITY;
GRANT ALL ON TABLE public.support_email_logs TO postgres, service_role;
