-- ==============================================================================
-- Migration: Enforce Strict Pending-Payment Defaults & Verified Payment Integrity
-- File: supabase/migrations/20261208000000_enforce_pending_payment_defaults.sql
--
-- PURPOSE:
-- 1. Ensures public.orders defaults to payment_status = 'pending' and
--    lifecycle_status = 'pending_payment' (replaces legacy 'awaiting_maker_acceptance' default).
-- 2. Allows 'pending' and lifecycle values cleanly in orders_status_check so server
--    upserts for pending_payment orders never violate legacy CHECK constraints.
-- 3. Ensures payment_status, payment_method, payment_gateway_order_id,
--    payment_gateway_payment_id, lifecycle_status, paid_at, payment_verified_at exist.
-- 4. Cleans up any legacy triggers on public.orders that might auto-confirm or
--    auto-assign makers before verified payment.
-- ==============================================================================

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'orders') THEN
    -- Ensure required payment & lifecycle columns exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='orders' AND column_name='payment_status') THEN
      ALTER TABLE public.orders ADD COLUMN payment_status TEXT NOT NULL DEFAULT 'pending';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='orders' AND column_name='payment_method') THEN
      ALTER TABLE public.orders ADD COLUMN payment_method TEXT NOT NULL DEFAULT 'razorpay';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='orders' AND column_name='payment_gateway_order_id') THEN
      ALTER TABLE public.orders ADD COLUMN payment_gateway_order_id TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='orders' AND column_name='payment_gateway_payment_id') THEN
      ALTER TABLE public.orders ADD COLUMN payment_gateway_payment_id TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='orders' AND column_name='lifecycle_status') THEN
      ALTER TABLE public.orders ADD COLUMN lifecycle_status TEXT NOT NULL DEFAULT 'pending_payment';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='orders' AND column_name='paid_at') THEN
      ALTER TABLE public.orders ADD COLUMN paid_at TIMESTAMPTZ;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='orders' AND column_name='payment_verified_at') THEN
      ALTER TABLE public.orders ADD COLUMN payment_verified_at TIMESTAMPTZ;
    END IF;

    -- Replace legacy 'awaiting_maker_acceptance' / 'new' defaults with strict unpaid defaults
    ALTER TABLE public.orders ALTER COLUMN payment_status SET DEFAULT 'pending';
    ALTER TABLE public.orders ALTER COLUMN lifecycle_status SET DEFAULT 'pending_payment';
    ALTER TABLE public.orders ALTER COLUMN status SET DEFAULT 'pending';

    -- Replace restrictive orders_status_check if present so 'pending' and lifecycle states succeed
    ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_status_check;
    ALTER TABLE public.orders ADD CONSTRAINT orders_status_check CHECK (
      status IN (
        'pending',
        'pending_payment',
        'new',
        'confirmed',
        'awaiting_maker_acceptance',
        'accepted',
        'in_production',
        'ready',
        'shipped',
        'completed',
        'cancelled'
      )
    );

    -- Drop any unexpected auto-confirm or auto-assign triggers on orders if ever created manually
    DROP TRIGGER IF EXISTS tr_auto_confirm_order ON public.orders;
    DROP TRIGGER IF EXISTS tr_assign_maker_on_order_insert ON public.orders;
    DROP TRIGGER IF EXISTS auto_assign_order_maker ON public.orders;

    -- Helpful index for payment_status & gateway IDs
    CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON public.orders(payment_status);
    CREATE INDEX IF NOT EXISTS idx_orders_gateway_order_id ON public.orders(payment_gateway_order_id) WHERE payment_gateway_order_id IS NOT NULL;
    CREATE INDEX IF NOT EXISTS idx_orders_gateway_payment_id ON public.orders(payment_gateway_payment_id) WHERE payment_gateway_payment_id IS NOT NULL;

    -- Safely repair unpaid rows that had stale lifecycle_status = 'awaiting_maker_acceptance' or assigned_maker_id
    UPDATE public.orders
    SET
      lifecycle_status = 'pending_payment',
      assigned_maker_id = NULL,
      updated_at = NOW()
    WHERE
      COALESCE(LOWER(payment_status), 'pending') IN ('pending', 'failed')
      AND COALESCE(LOWER(shipping_address -> '_orderMeta' ->> 'paymentStatus'), 'pending') <> 'paid'
      AND payment_gateway_payment_id IS NULL
      AND paid_at IS NULL
      AND status NOT IN ('accepted', 'in_production', 'ready', 'shipped', 'completed', 'cancelled');
  END IF;
END $$;
