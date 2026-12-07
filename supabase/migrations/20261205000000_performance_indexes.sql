-- Performance & Query Optimization Indexes for ArtisansKart
-- Safely adds B-tree indexes only when target tables and columns exist.

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'products' AND column_name = 'is_published') THEN
    CREATE INDEX IF NOT EXISTS idx_products_published_created_at ON public.products (is_published, created_at DESC);
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'products' AND column_name = 'slug') THEN
    CREATE INDEX IF NOT EXISTS idx_products_slug ON public.products (slug);
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'products' AND column_name = 'maker_id') THEN
    CREATE INDEX IF NOT EXISTS idx_products_maker_id ON public.products (maker_id);
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'products' AND column_name = 'category_name') THEN
    CREATE INDEX IF NOT EXISTS idx_products_category_name ON public.products (category_name);
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'role') THEN
    CREATE INDEX IF NOT EXISTS idx_profiles_role_status ON public.profiles (role, status);
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'email') THEN
    CREATE INDEX IF NOT EXISTS idx_profiles_email_lower ON public.profiles (lower(email));
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'orders' AND column_name = 'customer_id') THEN
    CREATE INDEX IF NOT EXISTS idx_orders_customer_created ON public.orders (customer_id, created_at DESC);
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'orders' AND column_name = 'order_number') THEN
    CREATE INDEX IF NOT EXISTS idx_orders_order_number ON public.orders (order_number);
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'order_items' AND column_name = 'order_id') THEN
    CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items (order_id);
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'order_items' AND column_name = 'maker_id') THEN
    CREATE INDEX IF NOT EXISTS idx_order_items_maker_id ON public.order_items (maker_id);
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'collections' AND column_name = 'sort_order') THEN
    CREATE INDEX IF NOT EXISTS idx_collections_published_sort ON public.collections (is_published, sort_order);
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'categories' AND column_name = 'sort_order') THEN
    CREATE INDEX IF NOT EXISTS idx_categories_active_sort ON public.categories (is_active, sort_order);
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'navigation_links' AND column_name = 'location') THEN
    CREATE INDEX IF NOT EXISTS idx_navigation_links_loc_sort ON public.navigation_links (location, sort_order);
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'cms_pages' AND column_name = 'slug') THEN
    CREATE INDEX IF NOT EXISTS idx_cms_pages_slug ON public.cms_pages (slug);
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'coupons' AND column_name = 'code') THEN
    CREATE INDEX IF NOT EXISTS idx_coupons_code_upper ON public.coupons (upper(code));
  END IF;
END $$;
