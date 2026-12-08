import React, { useState } from 'react';
import {
  ShieldCheck,
  Trash2,
  AlertTriangle,
  X,
  RefreshCw,
} from 'lucide-react';
import type { Order } from '../../types';
import { clearOrdersApi } from '../../services/supabase';
import { updateOrderStatusWithLifecycle } from '../../services/ecommerce';

interface OrdersManagementSectionProps {
  orders: Order[];
  isMasterAdmin: boolean;
  adminEmail: string;
  makerEarningPercent: number;
  currencySymbol?: string;
  onRefreshOrders: () => Promise<void>;
  showToast: (message: string, icon?: string) => void;
}

export const OrdersManagementSection: React.FC<OrdersManagementSectionProps> = ({
  orders,
  isMasterAdmin,
  adminEmail,
  makerEarningPercent,
  currencySymbol = '₹',
  onRefreshOrders,
  showToast,
}) => {
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [paymentFilter, setPaymentFilter] = useState<'all' | 'paid' | 'pending' | 'failed'>('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [targetOverrideStatus, setTargetOverrideStatus] = useState<string>('');
  const [overrideNote, setOverrideNote] = useState<string>('');
  const [isOverridingStatus, setIsOverridingStatus] = useState(false);

  const [clearModalMode, setClearModalMode] = useState<'test' | 'all' | null>(null);
  const [clearConfirmInput, setClearConfirmInput] = useState('');
  const [isClearing, setIsClearing] = useState(false);

  const normalizePayStatus = (order: Order) => {
    const raw = String(order.paymentStatus || 'pending').toLowerCase();
    if (raw === 'paid' || raw === 'failed' || raw === 'refunded') return raw;
    return 'pending';
  };

  const paidCount = orders.filter((o) => normalizePayStatus(o) === 'paid').length;
  const pendingPayCount = orders.filter((o) => normalizePayStatus(o) === 'pending').length;
  const failedPayCount = orders.filter((o) => normalizePayStatus(o) === 'failed').length;

  const getOrderMakerShare = (order: Order) => {
    if (order.makerShareAmount !== undefined && order.makerShareAmount !== null) {
      return Number(order.makerShareAmount);
    }
    const pct = order.makerEarningPercent || makerEarningPercent || 65;
    return Number(order.amount || 0) * (pct / 100);
  };

  const filteredOrders = orders.filter((o) => {
    const matchesLifecycle = statusFilter === 'all' || o.status === statusFilter;
    const payState = normalizePayStatus(o);
    const matchesPayment = paymentFilter === 'all' || payState === paymentFilter;
    return matchesLifecycle && matchesPayment;
  });

  return (
    <div className="bg-white rounded-3xl p-6 md:p-8 border border-[#e7e0d8] shadow-xs space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#e7e0d8]">
        <div>
          <h2 className="text-xl font-black text-slate-900">Customer Fulfillment Orders</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Authoritative Supabase fulfillment records, 13-stage lifecycle overrides, AWB tracking, and maker payouts.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-600 bg-slate-100 px-3 py-1 rounded-full">
            {orders.length} orders
          </span>
          <button
            type="button"
            onClick={() => onRefreshOrders()}
            className="p-2 rounded-xl border border-[#e7e0d8] hover:bg-[#FAF9F6] text-slate-600 cursor-pointer"
            title="Refresh orders"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {isMasterAdmin && (
        <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <span className="text-[10px] font-black text-rose-900 uppercase tracking-wider bg-rose-100 px-2.5 py-0.5 rounded-full border border-rose-200 inline-flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-rose-700" /> Master Admin Order Hygiene
            </span>
            <p className="text-xs text-slate-600 pt-1">
              Remove sandbox test orders or reset orders without altering products, user profiles, or maker applications.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setClearModalMode('test');
                setClearConfirmInput('');
              }}
              className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Test Orders</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setClearModalMode('all');
                setClearConfirmInput('');
              }}
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Clear All Orders</span>
            </button>
          </div>
        </div>
      )}

      {/* Payment Verification Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">Payment:</span>
        {[
          { key: 'all', label: `All (${orders.length})` },
          { key: 'paid', label: `Paid (${paidCount})` },
          { key: 'pending', label: `Payment Pending (${pendingPayCount})` },
          { key: 'failed', label: `Failed (${failedPayCount})` },
        ].map((pf) => (
          <button
            key={pf.key}
            type="button"
            onClick={() => setPaymentFilter(pf.key as any)}
            className={`px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
              paymentFilter === pf.key
                ? pf.key === 'paid'
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : pf.key === 'failed'
                  ? 'bg-red-700 text-white shadow-xs'
                  : pf.key === 'pending'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-[#C85A32] text-white shadow-xs'
                : 'bg-white text-slate-600 border border-[#e7e0d8] hover:border-slate-400'
            }`}
          >
            {pf.label}
          </button>
        ))}
      </div>

      {/* Status Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {[
          'all',
          'pending_payment',
          'confirmed',
          'awaiting_maker_acceptance',
          'accepted',
          'in_production',
          'packed',
          'ready_to_ship',
          'shipment_booked',
          'in_transit',
          'delivered',
          'cancelled',
        ].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer capitalize ${
              statusFilter === st
                ? 'bg-[#1E293B] text-white shadow-xs'
                : 'bg-[#FAF9F6] text-slate-600 border border-[#e7e0d8] hover:border-slate-400'
            }`}
          >
            {st.replace(/_/g, ' ')}
          </button>
        ))}
      </div>

      {filteredOrders.length === 0 ? (
        <p className="text-xs text-slate-500 py-8 text-center">No orders match this status filter.</p>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((o) => {
            const payState = normalizePayStatus(o);
            const rawPay = String(o.paymentStatus || '').toLowerCase();
            return (
            <div
              key={o.id}
              onClick={() => {
                setSelectedOrder(o);
                setTargetOverrideStatus(o.status);
                setOverrideNote('');
              }}
              className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:border-[#C85A32]/50 transition cursor-pointer group"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-slate-500">
                    {o.orderNumber || `#ORD-2026-${o.id}`}
                  </span>
                  <span
                    className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase border ${
                      payState === 'paid'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : payState === 'failed'
                        ? 'bg-red-50 text-red-700 border-red-200'
                        : rawPay === 'refunded'
                        ? 'bg-slate-100 text-slate-700 border-slate-300'
                        : 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}
                  >
                    {payState === 'paid'
                      ? 'PAID'
                      : payState === 'failed'
                      ? 'FAILED'
                      : rawPay === 'refunded'
                      ? 'REFUNDED'
                      : 'PAYMENT PENDING'}
                  </span>
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#C85A32]/10 text-[#C85A32] uppercase">
                    {o.status.replace(/_/g, ' ')}
                  </span>
                  {o.trackingAwb && (
                    <span className="text-[10px] font-mono font-bold text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200">
                      AWB: {o.trackingAwb}
                    </span>
                  )}
                </div>
                <h4 className="font-bold text-slate-900 text-sm mt-1 group-hover:text-[#C85A32] transition">
                  {o.product}
                </h4>
                <p className="text-xs text-slate-500">
                  Customer: <strong>{o.customerName || 'Patron'}</strong> • Destination: <strong>{o.city}</strong>
                  {o.makerName ? ` • Maker: ${o.makerName}` : ''}
                </p>
              </div>

              <div className="flex items-center gap-4 self-end sm:self-center">
                <div className="text-right">
                  <span className="text-xs text-slate-400 block">
                    Total / {o.makerEarningPercent || makerEarningPercent}% Split
                  </span>
                  <span className="text-sm font-black text-slate-900 tabular-nums">
                    {currencySymbol}{o.amount}{' '}
                    <span className="text-[#C85A32]">
                      ({currencySymbol}{Math.round(getOrderMakerShare(o))})
                    </span>
                  </span>
                </div>

                <button
                  type="button"
                  className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold hover:bg-[#C85A32] hover:text-white transition cursor-pointer"
                >
                  Manage →
                </button>
              </div>
            </div>
          );
          })}
        </div>
      )}

      {/* Order Detail & Override Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 bg-black/60 z-[80] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedOrder(null);
          }}
        >
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-xl w-full space-y-5 shadow-2xl border max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Master Administrative Review</span>
                <h3 className="text-lg font-black text-[#1E293B]">
                  Order #{selectedOrder.orderNumber || selectedOrder.id}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8] space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Purchased Crafts Snapshot</span>
                <p className="font-bold text-slate-900">{selectedOrder.product}</p>
                <p className="text-slate-600">
                  Qty: {selectedOrder.qty} • Total: {currencySymbol}{selectedOrder.amount} • Payment:{' '}
                  <strong className="uppercase">{selectedOrder.paymentStatus || 'pending'}</strong>
                </p>
                {selectedOrder.paymentGatewayPaymentId && (
                  <p className="text-[11px] font-mono text-emerald-700">
                    Razorpay Payment ID: {selectedOrder.paymentGatewayPaymentId}
                    {selectedOrder.paidAt ? ` • Paid ${new Date(selectedOrder.paidAt).toLocaleString('en-IN')}` : ''}
                  </p>
                )}
              </div>

              <div className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8] space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Customer &amp; Shipping</span>
                <p className="font-bold text-slate-900">
                  {selectedOrder.customerName} {selectedOrder.customerPhone ? `• +91 ${selectedOrder.customerPhone}` : ''}
                </p>
                <p className="text-slate-600">{selectedOrder.city}</p>
                {selectedOrder.trackingAwb && (
                  <p className="text-[#C85A32] font-mono font-bold">Courier AWB: {selectedOrder.trackingAwb}</p>
                )}
              </div>

              <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200 space-y-3">
                <div className="flex items-center gap-2 text-amber-900 font-bold">
                  <ShieldCheck className="w-4 h-4 text-amber-700" />
                  <span>Administrative Status Override &amp; Dispute Resolution</span>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Set Order Status:</label>
                  {normalizePayStatus(selectedOrder) !== 'paid' && (
                    <p className="text-[11px] font-semibold text-amber-800 bg-amber-100/80 px-2.5 py-1.5 rounded-lg">
                      Payment is not verified yet. Fulfillment confirmation is locked until Razorpay verifies payment.
                    </p>
                  )}
                  <select
                    value={targetOverrideStatus}
                    onChange={(e) => setTargetOverrideStatus(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-bold text-xs"
                  >
                    <option value="pending_payment">Pending Payment</option>
                    {normalizePayStatus(selectedOrder) === 'paid' && (
                      <>
                        <option value="confirmed">Confirmed (Paid)</option>
                        <option value="awaiting_maker_acceptance">Awaiting Maker Acceptance</option>
                        <option value="accepted">Accepted by Maker</option>
                        <option value="processing">Processing</option>
                        <option value="in_production">In Production</option>
                        <option value="quality_check">Quality Check</option>
                        <option value="ready_to_pack">Ready to Pack</option>
                        <option value="packed">Packed</option>
                        <option value="ready_to_ship">Ready to Ship</option>
                        <option value="shipped">Shipped</option>
                        <option value="shipment_booked">Shipment Booked</option>
                        <option value="picked_up">Picked Up</option>
                        <option value="in_transit">In Transit</option>
                        <option value="out_for_delivery">Out for Delivery</option>
                        <option value="delivered">Delivered</option>
                        <option value="completed">Completed</option>
                      </>
                    )}
                    <option value="cancelled">Cancelled / Refunded</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Audit Log Note / Reason:</label>
                  <input
                    type="text"
                    value={overrideNote}
                    onChange={(e) => setOverrideNote(e.target.value)}
                    placeholder="e.g. Verified courier dispatch or dispute resolution"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                  />
                </div>

                <button
                  type="button"
                  disabled={isOverridingStatus || targetOverrideStatus === selectedOrder.status}
                  onClick={async () => {
                    setIsOverridingStatus(true);
                    try {
                      const res = await updateOrderStatusWithLifecycle({
                        orderId: selectedOrder.id,
                        orderNumber: selectedOrder.orderNumber,
                        currentStatus: selectedOrder.status,
                        newStatus: targetOverrideStatus as any,
                        actorRole: 'master_admin',
                        actorName: 'Master Admin',
                        note: overrideNote || 'Administrative status override applied',
                      });

                      if (res.success) {
                        showToast(`Status updated to "${targetOverrideStatus}" with audit log!`, 'check-circle');
                        setSelectedOrder(null);
                        onRefreshOrders().catch(() => {});
                      } else {
                        showToast(res.error || 'Failed to update status', 'alert-circle');
                      }
                    } finally {
                      setIsOverridingStatus(false);
                    }
                  }}
                  className="w-full py-2.5 rounded-xl bg-[#1E293B] hover:bg-slate-800 text-white font-bold text-xs transition cursor-pointer disabled:opacity-50"
                >
                  {isOverridingStatus ? 'Updating Order...' : 'Apply Admin Status Update'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Clear Orders Typed Confirmation Modal */}
      {clearModalMode && (
        <div
          className="fixed inset-0 bg-black/60 z-[90] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isClearing) {
              setClearModalMode(null);
              setClearConfirmInput('');
            }
          }}
        >
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full space-y-5 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
                    clearModalMode === 'all' ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-700'
                  }`}
                >
                  {clearModalMode === 'all' ? <AlertTriangle className="w-5 h-5" /> : <Trash2 className="w-5 h-5" />}
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                    Master Admin Authorization
                  </span>
                  <h3 className="text-lg font-black text-slate-900">
                    {clearModalMode === 'all' ? 'Clear All Orders' : 'Clear Test Orders'}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!isClearing) {
                    setClearModalMode(null);
                    setClearConfirmInput('');
                  }
                }}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {clearModalMode === 'test' ? (
              <div className="space-y-4 text-xs text-slate-600">
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 space-y-1.5">
                  <p className="font-bold text-sm">Clear Test Orders Action</p>
                  <p className="leading-relaxed">
                    Removes orders flagged as test/sandbox checkouts from Supabase without affecting genuine patron orders.
                  </p>
                </div>
                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    disabled={isClearing}
                    onClick={() => setClearModalMode(null)}
                    className="px-4 py-2.5 rounded-xl border border-slate-300 font-bold text-slate-700 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={isClearing}
                    onClick={async () => {
                      setIsClearing(true);
                      try {
                        const res = await clearOrdersApi('test', adminEmail);
                        try {
                          localStorage.removeItem('artisanskart_all_orders_v2');
                        } catch {}
                        showToast(res.message || 'Test orders cleared successfully!', 'check-circle-2');
                        await onRefreshOrders();
                        setClearModalMode(null);
                      } catch (err: any) {
                        showToast(`Failed to clear test orders: ${err.message}`, 'alert-circle');
                      } finally {
                        setIsClearing(false);
                      }
                    }}
                    className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer"
                  >
                    {isClearing ? 'Clearing...' : 'Confirm Clear Test Orders'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4 text-xs text-slate-600">
                <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-900 space-y-2">
                  <p className="font-bold text-sm">Destructive Action: Delete All {orders.length} Orders</p>
                  <p>Products, accounts, makers, and platform settings will remain untouched.</p>
                </div>
                <div className="space-y-1.5">
                  <label className="font-extrabold text-slate-900 block">
                    Type <code className="bg-slate-100 px-1.5 py-0.5 rounded text-red-600 font-mono">CLEAR ORDERS</code> to confirm:
                  </label>
                  <input
                    type="text"
                    value={clearConfirmInput}
                    onChange={(e) => setClearConfirmInput(e.target.value)}
                    placeholder="Type CLEAR ORDERS here"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-red-300 text-xs font-mono font-bold bg-red-50/30"
                  />
                </div>
                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    disabled={isClearing}
                    onClick={() => {
                      setClearModalMode(null);
                      setClearConfirmInput('');
                    }}
                    className="px-4 py-2.5 rounded-xl border border-slate-300 font-bold text-slate-700 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={isClearing || clearConfirmInput !== 'CLEAR ORDERS'}
                    onClick={async () => {
                      setIsClearing(true);
                      try {
                        const res = await clearOrdersApi('all', adminEmail, clearConfirmInput);
                        try {
                          localStorage.removeItem('artisanskart_all_orders_v2');
                        } catch {}
                        showToast(res.message || 'All order records cleared!', 'trash-2');
                        await onRefreshOrders();
                        setClearModalMode(null);
                        setClearConfirmInput('');
                      } catch (err: any) {
                        showToast(`Failed to clear all orders: ${err.message}`, 'alert-circle');
                      } finally {
                        setIsClearing(false);
                      }
                    }}
                    className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-40 text-white font-bold cursor-pointer"
                  >
                    {isClearing ? 'Deleting...' : 'Permanently Delete All Orders'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
