import { OrderStatus } from '../types';
import { supabase } from './supabase';

export async function updateOrderStatus(
  orderId: string,
  newStatus: OrderStatus,
  trackingInfo?: {
    trackingAwb?: string;
    courierName?: string;
    estimatedDelivery?: string;
  }
) {
  const { data: { session } } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (session?.access_token) {
    headers['Authorization'] = `Bearer ${session.access_token}`;
  }

  const res = await fetch('/api/orders/update-status', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      orderId,
      newStatus,
      actorRole: 'admin',
      actorName: 'System',
      trackingAwb: trackingInfo?.trackingAwb,
      courierName: trackingInfo?.courierName,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Failed to update order status.');
  }
  return data.order;
}
