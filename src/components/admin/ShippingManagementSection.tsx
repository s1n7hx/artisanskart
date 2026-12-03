import React, { useEffect, useState } from 'react';
import { Truck, RefreshCw, CheckCircle2, AlertCircle, Save } from 'lucide-react';
import type { WebsiteSettings } from '../../types';
import { supabase } from '../../services/supabase';
import { saveAdminSettingsApi } from '../../services/adminApi';

interface ShippingManagementSectionProps {
  websiteSettings: WebsiteSettings;
  onSaved: () => Promise<void>;
  showToast: (message: string, icon?: string) => void;
}

export const ShippingManagementSection: React.FC<ShippingManagementSectionProps> = ({
  websiteSettings,
  onSaved,
  showToast,
}) => {
  const [shippingStatus, setShippingStatus] = useState<any>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  const [shippingFee, setShippingFee] = useState(websiteSettings.shippingFee ?? 49);
  const [freeThreshold, setFreeThreshold] = useState(websiteSettings.freeShippingThreshold ?? 499);
  const [packagingFee, setPackagingFee] = useState(websiteSettings.packagingFee ?? 30);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setShippingFee(websiteSettings.shippingFee ?? 49);
    setFreeThreshold(websiteSettings.freeShippingThreshold ?? 499);
    setPackagingFee(websiteSettings.packagingFee ?? 30);
  }, [websiteSettings]);

  useEffect(() => {
    const loadStatus = async () => {
      try {
        const res = await fetch('/api/shipping/config-status', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          setShippingStatus(data.shipping || data.nimbuspost || data);
        }
      } catch {}
    };
    loadStatus();
  }, []);

  const handleTestNimbus = async () => {
    setIsTesting(true);
    setTestResult(null);
    try {
      const sessionRes = await supabase.auth.getSession().catch(() => null);
      const token = sessionRes?.data?.session?.access_token;
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch('/api/shipping/test-nimbuspost-auth', { method: 'POST', headers });
      const data = await res.json();
      setTestResult({ success: Boolean(data.success), message: data.message || 'Checked.' });
      if (data.status) setShippingStatus(data.status);
    } catch (err: any) {
      setTestResult({ success: false, message: err.message || 'Diagnostic check failed.' });
    } finally {
      setIsTesting(false);
    }
  };

  const handleSaveRates = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveAdminSettingsApi({
        settings: {
          shippingFee: Number(shippingFee),
          freeShippingThreshold: Number(freeThreshold),
          packagingFee: Number(packagingFee),
        },
      });
      await onSaved();
      showToast('Shipping & protective packaging rates updated!', 'truck');
    } catch (err: any) {
      showToast(err.message || 'Failed to save shipping rates.', 'alert-circle');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl p-6 md:p-8 border border-[#e7e0d8] shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#e7e0d8] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#C85A32] text-white flex items-center justify-center">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black text-[#1E293B]">NimbusPost Courier Integration</h2>
                <span
                  className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full ${
                    shippingStatus?.configured
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {shippingStatus?.configured ? 'Credentials Active' : 'Pending Env Config'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Live pan-India PIN code serviceability, courier AWB booking, and webhook tracking sync.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleTestNimbus}
            disabled={isTesting}
            className="px-4 py-2 rounded-xl bg-[#FAF9F6] hover:bg-slate-100 border border-[#e7e0d8] text-xs font-bold text-slate-800 flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#C85A32] ${isTesting ? 'animate-spin' : ''}`} />
            <span>{isTesting ? 'Authenticating...' : 'Test Logistics Auth'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8]">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Auth Mode</span>
            <span className="font-bold text-slate-800">
              {shippingStatus?.tokenConfigured ? 'Direct API Token' : 'Email/Password Auto-Login'}
            </span>
          </div>
          <div className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8]">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Token Cache</span>
            <span className="font-bold text-slate-800">
              {shippingStatus?.tokenCached ? 'Cached & Active' : 'Ready on Demand'}
            </span>
          </div>
          <div className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8]">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Carrier Network</span>
            <span className="font-bold text-slate-800">
              {shippingStatus?.companyName || 'Delhivery / BlueDart / India Post'}
            </span>
          </div>
        </div>

        {testResult && (
          <div
            className={`p-3.5 rounded-2xl text-xs font-medium flex items-center gap-2 ${
              testResult.success
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-red-50 text-red-800 border border-red-200'
            }`}
          >
            {testResult.success ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{testResult.message}</span>
          </div>
        )}
      </div>

      {/* Checkout Shipping & Packaging Rules */}
      <form
        onSubmit={handleSaveRates}
        className="bg-white rounded-3xl p-6 md:p-8 border border-[#e7e0d8] shadow-xs space-y-5 text-xs"
      >
        <div>
          <h3 className="text-lg font-black text-[#1E293B]">Storefront Shipping &amp; Packaging Rates</h3>
          <p className="text-slate-500 mt-0.5">
            Displayed across product detail pages, shipping policy copy, and checkout calculators.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Standard Shipping Fee ({websiteSettings.currencySymbol || '₹'})
            </label>
            <input
              type="number"
              min={0}
              value={shippingFee}
              onChange={(e) => setShippingFee(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Free Shipping Threshold ({websiteSettings.currencySymbol || '₹'})
            </label>
            <input
              type="number"
              min={0}
              value={freeThreshold}
              onChange={(e) => setFreeThreshold(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Protective Packaging Fee ({websiteSettings.currencySymbol || '₹'})
            </label>
            <input
              type="number"
              min={0}
              value={packagingFee}
              onChange={(e) => setPackagingFee(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-[#C85A32] hover:bg-[#b04a25] text-white font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Shipping Config'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
