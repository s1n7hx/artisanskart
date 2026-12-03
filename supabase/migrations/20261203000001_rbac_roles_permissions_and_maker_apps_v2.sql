-- ==============================================================================
-- ArtisansKart: Complete RBAC, Section Permissions, Maker Applications & Audit Trail
-- Migration: 20261203000001_rbac_roles_permissions_and_maker_apps_v2.sql
-- Safe additive migration (non-destructive, idempotent).
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Ensure public.user_role enum includes all 4 roles
-- ------------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public' AND t.typname = 'user_role'
  ) THEN
    ALTER TYPE public.user_role ADD VALUE IF NOT EXISTS 'customer';
    ALTER TYPE public.user_role ADD VALUE IF NOT EXISTS 'maker';
    ALTER TYPE public.user_role ADD VALUE IF NOT EXISTS 'admin';
    ALTER TYPE public.user_role ADD VALUE IF NOT EXISTS 'master_admin';
  ELSE
    CREATE TYPE public.user_role AS ENUM ('customer', 'maker', 'admin', 'master_admin');
  END IF;
END $$;

-- ------------------------------------------------------------------------------
-- 2. Ensure public.profiles has all required RBAC, status & maker columns
-- ------------------------------------------------------------------------------
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS full_name TEXT DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS avatar_url TEXT DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'approved';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS school TEXT DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS grade_class TEXT DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS bio TEXT DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS payout_upi TEXT DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone TEXT DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS studio_logo_url TEXT DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS craft_specialty TEXT DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS hide_photo BOOLEAN DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS commission_percent NUMERIC;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS admin_permissions JSONB DEFAULT '{}'::jsonb;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

UPDATE public.profiles
SET
  status = COALESCE(NULLIF(status, ''), 'approved'),
  is_active = COALESCE(is_active, true),
  admin_permissions = COALESCE(admin_permissions, '{}'::jsonb)
WHERE status IS NULL OR status = '' OR is_active IS NULL OR admin_permissions IS NULL;

CREATE INDEX IF NOT EXISTS idx_profiles_email_lower ON public.profiles (LOWER(email));
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles (role);

-- Ensure ssumollah@gmail.com always holds master_admin + approved + active
UPDATE public.profiles
SET
  role = 'master_admin'::public.user_role,
  status = 'approved',
  is_active = true,
  school = COALESCE(NULLIF(school, ''), 'ArtisansKart Platform Headquarters'),
  updated_at = NOW()
WHERE LOWER(TRIM(COALESCE(email, ''))) = 'ssumollah@gmail.com';

-- ------------------------------------------------------------------------------
-- 3. Harden prevent_role_self_escalation() trigger
--    Protects role, status, is_active, and admin_permissions from non-master edits
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_auth_role()
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  user_email text;
  prof_role text;
BEGIN
  user_email := LOWER(TRIM(COALESCE(auth.jwt() ->> 'email', '')));
  IF user_email = 'ssumollah@gmail.com' THEN
    RETURN 'master_admin';
  END IF;

  IF auth.uid() IS NOT NULL THEN
    SELECT role::text INTO prof_role
    FROM public.profiles
    WHERE id = auth.uid() AND COALESCE(is_active, true) = true;
    IF prof_role IS NOT NULL THEN
      RETURN prof_role;
    END IF;
  END IF;

  RETURN 'customer';
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_auth_role() TO authenticated, service_role, anon;

CREATE OR REPLACE FUNCTION public.prevent_role_self_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  caller_role text;
  acting_uid uuid;
  caller_email text;
  is_target_master_email boolean;
  master_count integer;
  protected_changed boolean;
BEGIN
  protected_changed := (
    NEW.role IS DISTINCT FROM OLD.role
    OR NEW.status IS DISTINCT FROM OLD.status
    OR NEW.is_active IS DISTINCT FROM OLD.is_active
    OR NEW.admin_permissions IS DISTINCT FROM OLD.admin_permissions
  );

  IF NOT protected_changed THEN
    RETURN NEW;
  END IF;

  -- Protect primary Master Admin from ever being demoted or deactivated even via SQL/API
  is_target_master_email := (LOWER(TRIM(COALESCE(OLD.email, ''))) = 'ssumollah@gmail.com');
  IF is_target_master_email THEN
    IF NEW.role <> 'master_admin'::public.user_role
       OR COALESCE(NEW.status, 'approved') <> 'approved'
       OR COALESCE(NEW.is_active, true) = false THEN
      RAISE EXCEPTION 'Unauthorized: The primary Master Admin account (ssumollah@gmail.com) cannot be demoted or deactivated.'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  -- Prevent removing or deactivating the last Master Admin
  IF OLD.role = 'master_admin'::public.user_role
     AND (NEW.role <> 'master_admin'::public.user_role OR COALESCE(NEW.is_active, true) = false OR COALESCE(NEW.status, 'approved') <> 'approved') THEN
    SELECT COUNT(*) INTO master_count
    FROM public.profiles
    WHERE role = 'master_admin'::public.user_role
      AND COALESCE(is_active, true) = true
      AND COALESCE(status, 'approved') = 'approved'
      AND id <> OLD.id;
    IF master_count = 0 THEN
      RAISE EXCEPTION 'Unauthorized: Cannot demote or deactivate the last active Master Admin.'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  -- Trusted backend service_role / postgres maintenance
  IF current_user IN ('service_role', 'supabase_auth_admin', 'postgres', 'supabase_admin')
     OR current_setting('role', true) = 'service_role'
     OR (auth.jwt() ->> 'role') = 'service_role' THEN
    RETURN NEW;
  END IF;

  acting_uid := auth.uid();
  IF acting_uid IS NULL THEN
    RAISE EXCEPTION 'Unauthorized: Authentication required for privileged profile updates.'
      USING ERRCODE = '42501';
  END IF;

  caller_role := public.get_auth_role();
  caller_email := LOWER(TRIM(COALESCE(auth.jwt() ->> 'email', '')));

  IF caller_role = 'master_admin' OR caller_email = 'ssumollah@gmail.com' THEN
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'Unauthorized: Only a verified Master Admin can modify roles, account status, or Co-Admin section permissions.'
    USING ERRCODE = '42501';
END;
$$;

DROP TRIGGER IF EXISTS tr_prevent_role_self_escalation ON public.profiles;
CREATE TRIGGER tr_prevent_role_self_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_role_self_escalation();

-- Tighten profiles UPDATE RLS so regular users can't even attempt to update other users or bypass checks
DROP POLICY IF EXISTS "Master author has full access to profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;

CREATE POLICY "Users can update own profile"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Master admin has full access to profiles"
  ON public.profiles
  FOR ALL
  TO authenticated
  USING (
    public.get_auth_role() = 'master_admin'
    OR LOWER(TRIM(COALESCE(auth.jwt() ->> 'email', ''))) = 'ssumollah@gmail.com'
  )
  WITH CHECK (
    public.get_auth_role() = 'master_admin'
    OR LOWER(TRIM(COALESCE(auth.jwt() ->> 'email', ''))) = 'ssumollah@gmail.com'
  );

-- ------------------------------------------------------------------------------
-- 4. Update handle_new_user() trigger so pre-authorized roles include master_admin
--    and existing non-customer roles / statuses are never overwritten on OAuth login
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  clean_email text;
  is_master boolean;
  user_full_name text;
  user_avatar text;
  assigned_role public.user_role;
  assigned_status text;
  assigned_school text;
  pre_auth RECORD;
BEGIN
  IF NEW IS NULL THEN
    RETURN NEW;
  END IF;

  clean_email := LOWER(TRIM(COALESCE(NEW.email, NEW.raw_user_meta_data->>'email', '')));
  user_full_name := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), ''),
    NULLIF(TRIM(NEW.raw_user_meta_data->>'name'), ''),
    NULLIF(TRIM(split_part(clean_email, '@', 1)), ''),
    'Customer'
  );
  user_avatar := COALESCE(
    NEW.raw_user_meta_data->>'avatar_url',
    NEW.raw_user_meta_data->>'picture',
    ''
  );

  is_master := (clean_email = 'ssumollah@gmail.com');

  IF is_master THEN
    assigned_role := 'master_admin'::public.user_role;
    assigned_status := 'approved';
    assigned_school := 'ArtisansKart Platform Headquarters';
  ELSE
    BEGIN
      SELECT * INTO pre_auth FROM public.authorized_emails WHERE LOWER(TRIM(email)) = clean_email LIMIT 1;
    EXCEPTION WHEN OTHERS THEN
      pre_auth := NULL;
    END;

    IF pre_auth.email IS NOT NULL AND pre_auth.role IN ('customer', 'maker', 'admin', 'master_admin') THEN
      assigned_role := pre_auth.role::public.user_role;
      assigned_status := 'approved';
      assigned_school := COALESCE(NULLIF(pre_auth.studio_name, ''), '');
      IF pre_auth.name IS NOT NULL AND pre_auth.name <> '' THEN
        user_full_name := pre_auth.name;
      END IF;
    ELSE
      assigned_role := 'customer'::public.user_role;
      assigned_status := 'approved';
      assigned_school := '';
    END IF;
  END IF;

  BEGIN
    INSERT INTO public.profiles (
      id, email, full_name, avatar_url, role, status, is_active, school, created_at, updated_at
    ) VALUES (
      NEW.id, clean_email, user_full_name, user_avatar, assigned_role, assigned_status, true, assigned_school, NOW(), NOW()
    )
    ON CONFLICT (id) DO UPDATE SET
      email = COALESCE(NULLIF(EXCLUDED.email, ''), profiles.email),
      full_name = CASE WHEN profiles.full_name IS NULL OR profiles.full_name = '' THEN EXCLUDED.full_name ELSE profiles.full_name END,
      avatar_url = CASE WHEN profiles.avatar_url IS NULL OR profiles.avatar_url = '' THEN EXCLUDED.avatar_url ELSE profiles.avatar_url END,
      role = CASE
        WHEN is_master THEN 'master_admin'::public.user_role
        WHEN profiles.role IS NOT NULL AND profiles.role <> 'customer'::public.user_role THEN profiles.role
        ELSE EXCLUDED.role
      END,
      status = CASE
        WHEN is_master THEN 'approved'
        WHEN profiles.status IS NOT NULL AND profiles.status <> '' THEN profiles.status
        ELSE EXCLUDED.status
      END,
      school = CASE WHEN profiles.school IS NULL OR profiles.school = '' THEN EXCLUDED.school ELSE profiles.school END,
      updated_at = NOW();
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'handle_new_user upsert warning for %: %', clean_email, SQLERRM;
  END;

  RETURN NEW;
END;
$$;

-- ------------------------------------------------------------------------------
-- 5. Expand public.maker_applications for complete 5-status review workflow
-- ------------------------------------------------------------------------------
ALTER TABLE public.maker_applications ADD COLUMN IF NOT EXISTS applicant_name TEXT;
ALTER TABLE public.maker_applications ADD COLUMN IF NOT EXISTS applicant_email TEXT;
ALTER TABLE public.maker_applications ADD COLUMN IF NOT EXISTS full_name TEXT;
ALTER TABLE public.maker_applications ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.maker_applications ADD COLUMN IF NOT EXISTS phone TEXT DEFAULT '';
ALTER TABLE public.maker_applications ADD COLUMN IF NOT EXISTS studio_name TEXT DEFAULT '';
ALTER TABLE public.maker_applications ADD COLUMN IF NOT EXISTS craft_type TEXT DEFAULT '';
ALTER TABLE public.maker_applications ADD COLUMN IF NOT EXISTS message TEXT DEFAULT '';
ALTER TABLE public.maker_applications ADD COLUMN IF NOT EXISTS description TEXT DEFAULT '';
ALTER TABLE public.maker_applications ADD COLUMN IF NOT EXISTS photos TEXT[] DEFAULT '{}'::text[];
ALTER TABLE public.maker_applications ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.maker_applications ADD COLUMN IF NOT EXISTS reviewer_id UUID REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.maker_applications ADD COLUMN IF NOT EXISTS reviewer_email TEXT DEFAULT '';
ALTER TABLE public.maker_applications ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ;
ALTER TABLE public.maker_applications ADD COLUMN IF NOT EXISTS review_notes TEXT DEFAULT '';
ALTER TABLE public.maker_applications ADD COLUMN IF NOT EXISTS rejection_reason TEXT DEFAULT '';
ALTER TABLE public.maker_applications ADD COLUMN IF NOT EXISTS requested_info TEXT DEFAULT '';
ALTER TABLE public.maker_applications ADD COLUMN IF NOT EXISTS additional_info_response TEXT DEFAULT '';
ALTER TABLE public.maker_applications ADD COLUMN IF NOT EXISTS history JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.maker_applications ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Replace old 3-status CHECK constraint with full 5-status constraint
DO $$
DECLARE
  c_name text;
BEGIN
  FOR c_name IN
    SELECT con.conname
    FROM pg_constraint con
    JOIN pg_class rel ON rel.oid = con.conrelid
    JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
    WHERE nsp.nspname = 'public'
      AND rel.relname = 'maker_applications'
      AND con.contype = 'c'
      AND pg_get_constraintdef(con.oid) ILIKE '%status%'
  LOOP
    EXECUTE format('ALTER TABLE public.maker_applications DROP CONSTRAINT IF EXISTS %I', c_name);
  END LOOP;
END $$;

ALTER TABLE public.maker_applications
  ADD CONSTRAINT maker_applications_status_check
  CHECK (status IN ('pending', 'under_review', 'approved', 'rejected', 'additional_info_required'));

CREATE INDEX IF NOT EXISTS idx_maker_applications_created_at ON public.maker_applications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_maker_applications_email_lower ON public.maker_applications(LOWER(COALESCE(applicant_email, email, '')));

-- Ensure applicants can only view/insert own applications and admins can review
DROP POLICY IF EXISTS "Users can update own additional info" ON public.maker_applications;
CREATE POLICY "Users can update own additional info"
  ON public.maker_applications
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id AND status = 'additional_info_required')
  WITH CHECK (auth.uid() = user_id AND status IN ('additional_info_required', 'under_review', 'pending'));

-- ------------------------------------------------------------------------------
-- 6. Extend public.admin_activity_logs for structured role/permission/maker audits
-- ------------------------------------------------------------------------------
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

ALTER TABLE public.admin_activity_logs ADD COLUMN IF NOT EXISTS target_user_id TEXT;
ALTER TABLE public.admin_activity_logs ADD COLUMN IF NOT EXISTS operation_type TEXT;
ALTER TABLE public.admin_activity_logs ADD COLUMN IF NOT EXISTS previous_value JSONB;
ALTER TABLE public.admin_activity_logs ADD COLUMN IF NOT EXISTS new_value JSONB;

CREATE INDEX IF NOT EXISTS idx_admin_activity_logs_entity ON public.admin_activity_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_admin_activity_logs_target_user ON public.admin_activity_logs(target_user_id);

-- ------------------------------------------------------------------------------
-- 7. Harden public.authorized_emails RLS (do not expose email list to anonymous users)
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can read authorized emails" ON public.authorized_emails;
DROP POLICY IF EXISTS "Admins and Master Admin manage authorized emails" ON public.authorized_emails;

CREATE POLICY "Authenticated users check own pre-authorization"
  ON public.authorized_emails
  FOR SELECT
  TO authenticated
  USING (
    LOWER(TRIM(email)) = LOWER(TRIM(COALESCE(auth.jwt() ->> 'email', '')))
    OR public.get_auth_role() = 'master_admin'
    OR LOWER(TRIM(COALESCE(auth.jwt() ->> 'email', ''))) = 'ssumollah@gmail.com'
  );

CREATE POLICY "Master admin manages authorized emails"
  ON public.authorized_emails
  FOR ALL
  TO authenticated
  USING (
    public.get_auth_role() = 'master_admin'
    OR LOWER(TRIM(COALESCE(auth.jwt() ->> 'email', ''))) = 'ssumollah@gmail.com'
    OR (auth.jwt() ->> 'role') = 'service_role'
  )
  WITH CHECK (
    public.get_auth_role() = 'master_admin'
    OR LOWER(TRIM(COALESCE(auth.jwt() ->> 'email', ''))) = 'ssumollah@gmail.com'
    OR (auth.jwt() ->> 'role') = 'service_role'
  );

-- ------------------------------------------------------------------------------
-- 8. Atomic PostgreSQL RPC for approving a Maker application in a single transaction
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.approve_maker_application_atomic(
  p_application_id uuid,
  p_reviewer_id uuid,
  p_reviewer_email text,
  p_review_notes text DEFAULT '',
  p_history_entry jsonb DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_app public.maker_applications%ROWTYPE;
  v_profile public.profiles%ROWTYPE;
  v_studio text;
  v_name text;
  v_craft text;
  v_phone text;
  v_now timestamptz := NOW();
  v_history jsonb;
BEGIN
  SELECT * INTO v_app
  FROM public.maker_applications
  WHERE id = p_application_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Maker application % not found', p_application_id USING ERRCODE = 'P0002';
  END IF;

  v_studio := COALESCE(NULLIF(TRIM(v_app.studio_name), ''), NULLIF(TRIM(v_app.craft_type), ''), 'Independent Artisan Studio');
  v_name := COALESCE(NULLIF(TRIM(v_app.applicant_name), ''), NULLIF(TRIM(v_app.full_name), ''), 'Artisan Creator');
  v_craft := COALESCE(NULLIF(TRIM(v_app.craft_type), ''), 'Handmade Crafts');
  v_phone := COALESCE(NULLIF(TRIM(v_app.phone), ''), '');
  v_history := COALESCE(v_app.history, '[]'::jsonb);

  IF p_history_entry IS NOT NULL THEN
    v_history := v_history || jsonb_build_array(p_history_entry);
  END IF;

  UPDATE public.maker_applications
  SET
    status = 'approved',
    reviewed_by = p_reviewer_id,
    reviewer_id = p_reviewer_id,
    reviewer_email = LOWER(TRIM(COALESCE(p_reviewer_email, ''))),
    reviewed_at = v_now,
    review_notes = COALESCE(NULLIF(p_review_notes, ''), review_notes),
    history = v_history,
    updated_at = v_now
  WHERE id = p_application_id
  RETURNING * INTO v_app;

  -- Preserve admin/master_admin roles if an admin applied as maker, otherwise assign 'maker'
  UPDATE public.profiles
  SET
    role = CASE
      WHEN role IN ('admin'::public.user_role, 'master_admin'::public.user_role) THEN role
      ELSE 'maker'::public.user_role
    END,
    status = 'approved',
    is_active = true,
    full_name = CASE WHEN COALESCE(full_name, '') = '' THEN v_name ELSE full_name END,
    school = COALESCE(NULLIF(v_studio, ''), school),
    craft_specialty = COALESCE(NULLIF(v_craft, ''), craft_specialty),
    phone = CASE WHEN v_phone <> '' THEN v_phone ELSE phone END,
    updated_at = v_now
  WHERE id = v_app.user_id
  RETURNING * INTO v_profile;

  IF NOT FOUND THEN
    INSERT INTO public.profiles (
      id, email, full_name, role, status, is_active, school, craft_specialty, phone, created_at, updated_at
    ) VALUES (
      v_app.user_id,
      LOWER(TRIM(COALESCE(v_app.applicant_email, v_app.email, ''))),
      v_name,
      'maker'::public.user_role,
      'approved',
      true,
      v_studio,
      v_craft,
      v_phone,
      v_now,
      v_now
    )
    RETURNING * INTO v_profile;
  END IF;

  RETURN jsonb_build_object(
    'application', to_jsonb(v_app),
    'profile', to_jsonb(v_profile)
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.approve_maker_application_atomic(uuid, uuid, text, text, jsonb) TO service_role;
