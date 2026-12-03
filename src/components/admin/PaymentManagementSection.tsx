import React, { useEffect, useState } from 'react';
import { CreditCard, CheckCircle2, ShieldCheck, Save } from 'lucide-react';
import type { WebsiteSettings } from '../../types';
import { saveAdminSettingsApi } from '../../services/adminApi';

interface PaymentManagementSectionProps {
  websiteSettings: WebsiteSettings;
  onSaved: () => Promise<void>;
  showToast: (message: string, icon?: string) => void;
}

export const PaymentManagementSection: React.FC<PaymentManagementSectionProps> = ({
  websiteSettings,
  onSaved,
  showToast,
}) => {
  const [razorpayStatus, setRazorpayStatus] = useState<any>(null);
  const [razorpayDisplayEnabled, setRazorpayDisplayEnabled] = useState(
    websiteSettings.razorpayDisplayEnabled !== false
  );
  const [codEnabled, setCodEnabled] = useState(Boolean(websiteSettings.codEnabled));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setRazorpayDisplayEnabled(websiteSettings.razorpayDisplayEnabled !== false);
    setCodEnabled(Boolean(websiteSettings.codEnabled));
  }, [websiteSettings]);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/config', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          setRazorpayStatus(data.razorpay || data);
          return;
        }
      } catch {}
      try {
        const res = await fetch('/api/payment/key', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          setRazorpayStatus(data.razorpay || data);
        }
      } catch {}
    };
    load();
  }, []);

  const isActive = Boolean(
    razorpayStatus?.active ||
      razorpayStatus?.configured ||
      razorpayStatus?.keyIdSet ||
      razorpayStatus?.keyId
  );
  const isLive = Boolean(
    razorpayStatus?.isLive ||
      razorpayStatus?.mode === 'live' ||
      razorpayStatus?.keyPrefix === 'rzp_live'
  );
  const keyMasked =
    razorpayStatus?.keyIdMasked ||
    (razorpayStatus?.keyId && razorpayStatus.keyId.length >= 8
      ? `${razorpayStatus.keyId.slice(0, 8)}...${razorpayStatus.keyId.slice(-4)}`
      : isActive
      ? 'Configured in Env'
      : 'Not Configured');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveAdminSettingsApi({
        settings: {
          razorpayDisplayEnabled,
          codEnabled,
        },
      });
      await onSaved();
      showToast('Checkout payment configuration saved!', 'credit-card');
    } catch (err: any) {
      showToast(err.message || 'Failed to save payment settings.', 'alert-circle');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Gateway Status Card */}
      <div className="bg-white rounded-3xl p-6 md:p-8 border border-[#e7e0d8] shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#e7e0d8] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#2B6CB0] text-white flex items-center justify-center">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black text-[#1E293B]">Razorpay Live Payment Gateway</h2>
                <span
                  className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full ${
                    isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {isActive ? (isLive ? 'Live Production Keys' : 'Test Keys Loaded') : 'Pending Keys'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                HMAC-SHA256 cryptographic signature verification enforced on server before creating Supabase orders.
              </p>
            </div>
          </div>

          <span className="text-xs font-mono font-bold bg-[#FAF9F6] px-3 py-1.5 rounded-xl border border-[#e7e0d8] text-slate-700 self-start sm:self-auto">
            Mode: <strong className="text-[#2B6CB0]">{isLive ? 'LIVE' : isActive ? 'TEST' : 'UNCONFIGURED'}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8]">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Masked Key ID</span>
            <span className="font-mono font-bold text-slate-800">{keyMasked}</span>
          </div>
          <div className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8]">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Key Secret Security</span>
            <span className="font-semibold text-slate-800 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Server-Side Only
            </span>
          </div>
          <div className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8]">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Verification Protocol</span>
            <span className="font-bold text-emerald-700 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> HMAC-SHA256 + Webhook
            </span>
          </div>
        </div>
      </div>

      {/* Checkout Options */}
      <form
        onSubmit={handleSave}
        className="bg-white rounded-3xl p-6 md:p-8 border border-[#e7e0d8] shadow-xs space-y-5 text-xs"
      >
        <div>
          <h3 className="text-lg font-black text-[#1E293B]">Checkout Payment Modes</h3>
          <p className="text-slate-500 mt-0.5">Control customer-facing checkout payment visibility.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8] flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={razorpayDisplayEnabled}
              onChange={(e) => setRazorpayDisplayEnabled(e.target.checked)}
              className="mt-1 accent-[#C85A32]"
            />
            <div>
              <p className="font-bold text-[#1E293B]">Razorpay Online Checkout (UPI / Cards / NetBanking)</p>
              <p className="text-slate-500 mt-0.5">Recommended primary payment gateway with instant cryptographic confirmation.</p>
            </div>
          </label>

          <label className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8] flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={codEnabled}
              onChange={(e) => setCodEnabled(e.target.checked)}
              className="mt-1 accent-[#C85A32]"
            />
            <div>
              <p className="font-bold text-[#1E293B]">Cash on Delivery (COD) Option</p>
              <p className="text-slate-500 mt-0.5">Enable only if your studio logistics and NimbusPost COD settlement are activated.</p>
            </div>
          </label>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-[#C85A32] hover:bg-[#b04a25] text-white font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Payment Settings'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
