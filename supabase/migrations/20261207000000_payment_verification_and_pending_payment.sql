-- ==============================================================================
-- Migration: ArtisansKart Payment Verification, Pending Payment & Checkout Indexes
-- File: supabase/migrations/20261207000000_payment_verification_and_pending_payment.sql
--
-- PURPOSE:
-- 1. Safely adds paid_at and payment_verified_at timestamps to public.orders.
-- 2. Adds targeted JSONB expression indexes on _orderMeta gateway/tracking IDs
--    to eliminate full-table order scans during /api/payment/verify, webhooks,
--    and tracking lookups.
-- 3. Adds composite indexes for maker dashboards and recent order queries.
-- ==============================================================================

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'orders') THEN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'orders' AND column_name = 'paid_at') THEN
      ALTER TABLE public.orders ADD COLUMN paid_at TIMESTAMPTZ;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'orders' AND column_name = 'payment_verified_at') THEN
      ALTER TABLE public.orders ADD COLUMN payment_verified_at TIMESTAMPTZ;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'orders' AND column_name = 'shipping_address') THEN
      CREATE INDEX IF NOT EXISTS idx_orders_meta_rzp_order_id
        ON public.orders ((shipping_address -> '_orderMeta' ->> 'paymentGatewayOrderId'))
        WHERE (shipping_address -> '_orderMeta' ->> 'paymentGatewayOrderId') IS NOT NULL;

      CREATE INDEX IF NOT EXISTS idx_orders_meta_rzp_payment_id
        ON public.orders ((shipping_address -> '_orderMeta' ->> 'paymentGatewayPaymentId'))
        WHERE (shipping_address -> '_orderMeta' ->> 'paymentGatewayPaymentId') IS NOT NULL;

      CREATE INDEX IF NOT EXISTS idx_orders_meta_tracking_awb
        ON public.orders ((shipping_address -> '_orderMeta' ->> 'trackingAwb'))
        WHERE (shipping_address -> '_orderMeta' ->> 'trackingAwb') IS NOT NULL;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'orders' AND column_name = 'assigned_maker_id') THEN
      CREATE INDEX IF NOT EXISTS idx_orders_assigned_maker_created
        ON public.orders (assigned_maker_id, created_at DESC);
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'orders' AND column_name = 'created_at') THEN
      CREATE INDEX IF NOT EXISTS idx_orders_created_at_desc
        ON public.orders (created_at DESC);
    END IF;
  END IF;
END $$;
