import React, { useEffect, useState } from 'react';
import {
  Ticket,
  Plus,
  Edit2,
  Trash2,
  RefreshCw,
  CheckCircle2,
  X,
  AlertCircle,
} from 'lucide-react';
import type { CouponItem } from '../../types';
import { fetchCouponsApi, saveCouponAction } from '../../services/adminApi';

interface PromotionsCouponsSectionProps {
  currencySymbol?: string;
  showToast: (message: string, icon?: string) => void;
}

const EMPTY_COUPON: Partial<CouponItem> = {
  code: '',
  description: '',
  discountType: 'percentage',
  discountValue: 10,
  minOrderAmount: 299,
  maxDiscountAmount: 200,
  waivePackaging: false,
  waiveShipping: false,
  isTestCoupon: false,
  isActive: true,
  usageLimit: null,
  startDate: '',
  expiryDate: '',
};

export const PromotionsCouponsSection: React.FC<PromotionsCouponsSectionProps> = ({
  currencySymbol = '₹',
  showToast,
}) => {
  const [coupons, setCoupons] = useState<CouponItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Partial<CouponItem> | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CouponItem | null>(null);

  const loadCoupons = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchCouponsApi();
      setCoupons(list);
    } catch (err: any) {
      setError(err.message || 'Could not load coupons.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCoupons();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.code?.trim()) {
      showToast('Coupon code is required.', 'alert-circle');
      return;
    }
    setSaving(true);
    try {
      const updated = await saveCouponAction({
        action: 'upsert',
        id: editing.id,
        coupon: {
          ...editing,
          code: editing.code.trim().toUpperCase(),
          discountValue: Number(editing.discountValue || 0),
          minOrderAmount: Number(editing.minOrderAmount || 0),
          maxDiscountAmount:
            editing.maxDiscountAmount === undefined || editing.maxDiscountAmount === null || editing.maxDiscountAmount === ('' as any)
              ? null
              : Number(editing.maxDiscountAmount),
          usageLimit:
            editing.usageLimit === undefined || editing.usageLimit === null || editing.usageLimit === ('' as any)
              ? null
              : Number(editing.usageLimit),
        },
      });
      setCoupons(updated);
      setEditing(null);
      showToast(`Saved coupon ${editing.code.trim().toUpperCase()}!`, 'sparkles');
    } catch (err: any) {
      showToast(err.message || 'Failed to save coupon.', 'alert-circle');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (c: CouponItem) => {
    try {
      const updated = await saveCouponAction({ action: 'toggle', id: c.id, code: c.code });
      setCoupons(updated);
      showToast(`${c.code} ${c.isActive ? 'paused' : 'activated'}.`, 'check-circle');
    } catch (err: any) {
      showToast(err.message || 'Failed to toggle coupon.', 'alert-circle');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      const updated = await saveCouponAction({
        action: 'delete',
        id: deleteTarget.id,
        code: deleteTarget.code,
      });
      setCoupons(updated);
      showToast(`Deleted coupon ${deleteTarget.code}.`, 'trash-2');
      setDeleteTarget(null);
    } catch (err: any) {
      showToast(err.message || 'Failed to delete coupon.', 'alert-circle');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-6 md:p-8 border border-[#e7e0d8] shadow-xs space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#e7e0d8] pb-4">
        <div>
          <h2 className="text-xl font-black text-[#1E293B] flex items-center gap-2">
            <Ticket className="w-5 h-5 text-[#C85A32]" />
            Promotions &amp; Discount Coupons ({coupons.length})
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Create percentage, flat, fee-waiver, or ₹1 payment test vouchers synced directly with server checkout verification.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setEditing({ ...EMPTY_COUPON })}
            className="px-4 py-2 rounded-xl bg-[#C85A32] hover:bg-[#b04a25] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Coupon</span>
          </button>
          <button
            type="button"
            onClick={loadCoupons}
            disabled={loading}
            className="p-2 rounded-xl border border-[#e7e0d8] hover:bg-[#FAF9F6] text-slate-600 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Coupon Form Drawer */}
      {editing && (
        <form
          onSubmit={handleSave}
          className="p-5 rounded-2xl bg-[#FAF9F6] border border-[#C85A32]/40 space-y-4 text-xs"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-[#1E293B]">
              {editing.id ? `Edit Coupon: ${editing.code}` : 'Create Discount Coupon'}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="text-slate-500 hover:text-slate-800 font-bold cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Coupon Code *</label>
              <input
                type="text"
                required
                value={editing.code || ''}
                onChange={(e) => setEditing({ ...editing, code: e.target.value.toUpperCase() })}
                placeholder="WELCOME10"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-mono font-bold uppercase"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Discount Type</label>
              <select
                value={editing.discountType || 'percentage'}
                onChange={(e) => setEditing({ ...editing, discountType: e.target.value as any })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-bold"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="flat">Flat Amount ({currencySymbol})</option>
                <option value="token_1">₹1 Razorpay Test Token</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                {editing.discountType === 'percentage' ? 'Discount (%)' : `Discount (${currencySymbol})`}
              </label>
              <input
                type="number"
                min={0}
                value={editing.discountValue ?? 0}
                onChange={(e) => setEditing({ ...editing, discountValue: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Min Order Amount ({currencySymbol})</label>
              <input
                type="number"
                min={0}
                value={editing.minOrderAmount ?? 0}
                onChange={(e) => setEditing({ ...editing, minOrderAmount: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Max Discount Cap ({currencySymbol})</label>
              <input
                type="number"
                min={0}
                value={editing.maxDiscountAmount ?? ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    maxDiscountAmount: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
                placeholder="No cap"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Usage Limit</label>
              <input
                type="number"
                min={1}
                value={editing.usageLimit ?? ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    usageLimit: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
                placeholder="Unlimited"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-700 mb-1">Public Description</label>
              <input
                type="text"
                value={editing.description || ''}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                placeholder="10% off your first handcrafted studio order"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Start Date</label>
                <input
                  type="date"
                  value={editing.startDate ? editing.startDate.slice(0, 10) : ''}
                  onChange={(e) => setEditing({ ...editing, startDate: e.target.value })}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Expiry Date</label>
                <input
                  type="date"
                  value={editing.expiryDate ? editing.expiryDate.slice(0, 10) : ''}
                  onChange={(e) => setEditing({ ...editing, expiryDate: e.target.value })}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-4 pt-1">
            <label className="inline-flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={editing.isActive !== false}
                onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })}
                className="accent-emerald-600"
              />
              <span>Active</span>
            </label>
            <label className="inline-flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(editing.waiveShipping)}
                onChange={(e) => setEditing({ ...editing, waiveShipping: e.target.checked })}
                className="accent-[#C85A32]"
              />
              <span>Free Shipping</span>
            </label>
            <label className="inline-flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(editing.waivePackaging)}
                onChange={(e) => setEditing({ ...editing, waivePackaging: e.target.checked })}
                className="accent-[#C85A32]"
              />
              <span>Waive Packaging Fee</span>
            </label>
            <label className="inline-flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(editing.isTestCoupon)}
                onChange={(e) => setEditing({ ...editing, isTestCoupon: e.target.checked })}
                className="accent-amber-600"
              />
              <span>Internal Test Coupon (Hidden from Public)</span>
            </label>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-[#C85A32] hover:bg-[#b04a25] text-white font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Coupon'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Coupons List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {coupons.map((c) => (
          <div
            key={c.id}
            className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8] flex items-start justify-between gap-3"
          >
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono font-black text-sm text-[#1E293B] bg-white px-2.5 py-0.5 rounded-lg border border-[#e7e0d8]">
                  {c.code}
                </span>
                <span
                  className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase ${
                    c.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {c.isActive ? 'Active' : 'Paused'}
                </span>
                {c.isTestCoupon && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                    Test Only
                  </span>
                )}
              </div>
              <p className="text-xs font-bold text-[#C85A32]">
                {c.discountType === 'percentage'
                  ? `${c.discountValue}% OFF`
                  : c.discountType === 'token_1'
                  ? '₹1 Test Checkout'
                  : `${currencySymbol}${c.discountValue} Flat OFF`}
                {c.minOrderAmount > 0 ? ` · Min order ${currencySymbol}${c.minOrderAmount}` : ''}
              </p>
              {c.description && <p className="text-xs text-slate-600">{c.description}</p>}
              <p className="text-[10px] text-slate-400">
                Used {c.timesUsed || 0} time(s){c.usageLimit ? ` / ${c.usageLimit} limit` : ''}
                {c.expiryDate ? ` · Expires ${c.expiryDate.slice(0, 10)}` : ''}
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => handleToggle(c)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-bold text-slate-700 hover:border-[#C85A32] cursor-pointer"
              >
                {c.isActive ? 'Pause' : 'Activate'}
              </button>
              <button
                type="button"
                onClick={() => setEditing(c)}
                className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(c)}
                className="p-1.5 rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {deleteTarget && (
        <div
          className="fixed inset-0 z-[90] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving) setDeleteTarget(null);
          }}
        >
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-red-200">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900">Delete Coupon</h3>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Delete coupon <strong className="font-mono">{deleteTarget.code}</strong>? Buyers will no longer be able to apply this code at checkout.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleDelete}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
              >
                {saving ? 'Deleting...' : 'Delete Coupon'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
