import React, { useEffect, useState } from 'react';
import {
  Mail,
  Send,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Save,
  Inbox,
  ShieldCheck,
} from 'lucide-react';
import type { ContactInquiry } from '../../types';
import {
  AdminEmailSettingsResponse,
  fetchAdminEmailSettingsApi,
  saveAdminEmailSettingsApi,
  sendAdminTestEmailApi,
  updateContactInquiryStatusApi,
} from '../../services/adminApi';
import { fetchContactInquiries } from '../../services/supabase';

interface EmailSupportSectionProps {
  onSaved: () => Promise<void>;
  showToast: (message: string, icon?: string) => void;
}

export const EmailSupportSection: React.FC<EmailSupportSectionProps> = ({
  onSaved,
  showToast,
}) => {
  const [data, setData] = useState<AdminEmailSettingsResponse | null>(null);
  const [inquiries, setInquiries] = useState<ContactInquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    supportEmail: 'hello@artisanskart.in',
    partnershipsEmail: 'partners@artisanskart.in',
    helplinePhone: '',
    forwardingTargetEmail: 'ssumollah@gmail.com',
    emailNotificationEnabled: true,
    autoReplyEnabled: false,
  });
  const [saving, setSaving] = useState(false);

  const [testEmailTarget, setTestEmailTarget] = useState('ssumollah@gmail.com');
  const [testing, setTesting] = useState(false);
  const [testOutcome, setTestOutcome] = useState<{ ok: boolean; msg: string } | null>(null);

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const [settingsRes, inqRes] = await Promise.all([
        fetchAdminEmailSettingsApi(),
        fetchContactInquiries(),
      ]);
      setData(settingsRes);
      if (settingsRes?.emailSettings) {
        setForm({
          supportEmail: settingsRes.emailSettings.supportEmail || 'hello@artisanskart.in',
          partnershipsEmail: settingsRes.emailSettings.partnershipsEmail || 'partners@artisanskart.in',
          helplinePhone: settingsRes.emailSettings.helplinePhone || '',
          forwardingTargetEmail: settingsRes.emailSettings.forwardingTargetEmail || 'ssumollah@gmail.com',
          emailNotificationEnabled: settingsRes.emailSettings.emailNotificationEnabled !== false,
          autoReplyEnabled: Boolean(settingsRes.emailSettings.autoReplyEnabled),
        });
        setTestEmailTarget(settingsRes.emailSettings.forwardingTargetEmail || 'ssumollah@gmail.com');
      }
      if (inqRes?.inquiries) {
        setInquiries(inqRes.inquiries);
      }
    } catch (err: any) {
      setError(err.message || 'Could not load email & support settings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveAdminEmailSettingsApi(form);
      await onSaved();
      showToast('Support & email forwarding settings saved!', 'mail');
    } catch (err: any) {
      showToast(err.message || 'Failed to save email settings.', 'alert-circle');
    } finally {
      setSaving(false);
    }
  };

  const handleSendTest = async () => {
    setTesting(true);
    setTestOutcome(null);
    try {
      const res = await sendAdminTestEmailApi(testEmailTarget);
      if (res.success && res.emailSent) {
        setTestOutcome({ ok: true, msg: res.message || `Test email sent to ${testEmailTarget}!` });
      } else {
        setTestOutcome({ ok: false, msg: res.error || res.message || 'SMTP test email failed.' });
      }
    } catch (err: any) {
      setTestOutcome({ ok: false, msg: err.message || 'Failed to trigger SMTP test.' });
    } finally {
      setTesting(false);
    }
  };

  const handleInquiryStatus = async (id: string, status: 'new' | 'reviewed' | 'resolved') => {
    try {
      const updated = await updateContactInquiryStatusApi(id, status);
      setInquiries(updated);
      showToast(`Inquiry marked ${status}.`, 'check-circle');
    } catch (err: any) {
      showToast(err.message || 'Failed to update inquiry.', 'alert-circle');
    }
  };

  return (
    <div className="space-y-6">
      {/* Forwarding & SMTP Health */}
      <form
        onSubmit={handleSave}
        className="bg-white rounded-3xl p-6 md:p-8 border border-[#e7e0d8] shadow-xs space-y-5 text-xs"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#e7e0d8] pb-4">
          <div>
            <h2 className="text-xl font-black text-[#1E293B] flex items-center gap-2">
              <Mail className="w-5 h-5 text-[#C85A32]" />
              Support Desks &amp; Email Forwarding
            </h2>
            <p className="text-slate-500 mt-0.5">
              Official public mailboxes route cleanly into Master Admin inbox without bounce failures.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full ${
                data?.smtpStatus?.configured
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {data?.smtpStatus?.configured ? 'SMTP Relay Ready' : 'SMTP Env Vars Missing'}
            </span>
            <button
              type="button"
              onClick={loadAll}
              disabled={loading}
              className="p-2 rounded-xl border border-[#e7e0d8] hover:bg-[#FAF9F6] text-slate-600 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {data?.smtpStatus && !data.smtpStatus.configured && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 space-y-1">
            <p className="font-bold">SMTP Transport Credentials Missing in Environment</p>
            <p>
              Missing variables: <code className="font-mono font-bold">{data.smtpStatus.missingEnvVars.join(', ')}</code>.
              Contact form submissions are still safely stored in Supabase and visible in the inbox below.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Buyer Support Email (Public)</label>
            <input
              type="email"
              value={form.supportEmail}
              onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Partnerships Email (Public)</label>
            <input
              type="email"
              value={form.partnershipsEmail}
              onChange={(e) => setForm({ ...form, partnershipsEmail: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Forwarding Target Email (Master Inbox)</label>
            <input
              type="email"
              value={form.forwardingTargetEmail}
              onChange={(e) => setForm({ ...form, forwardingTargetEmail: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Support Helpline Phone (Optional)</label>
            <input
              type="text"
              value={form.helplinePhone}
              onChange={(e) => setForm({ ...form, helplinePhone: e.target.value })}
              placeholder="+91 ..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <div className="flex flex-wrap gap-4">
            <label className="inline-flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.emailNotificationEnabled}
                onChange={(e) => setForm({ ...form, emailNotificationEnabled: e.target.checked })}
                className="accent-[#C85A32]"
              />
              <span>Forward Contact Inquiries to Gmail</span>
            </label>
            <label className="inline-flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.autoReplyEnabled}
                onChange={(e) => setForm({ ...form, autoReplyEnabled: e.target.checked })}
                className="accent-[#C85A32]"
              />
              <span>Enable Auto-Reply Receipts</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-[#C85A32] hover:bg-[#b04a25] text-white font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Support Config'}</span>
          </button>
        </div>
      </form>

      {/* SMTP Live Test + Cloudflare DNS Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl p-6 border border-[#e7e0d8] shadow-xs space-y-4 text-xs">
          <h3 className="text-base font-black text-[#1E293B] flex items-center gap-2">
            <Send className="w-4 h-4 text-[#C85A32]" />
            SMTP Delivery Verification
          </h3>
          <p className="text-slate-500">
            Dispatch a verification email to confirm live forwarding through your configured SMTP relay.
          </p>
          <div className="flex gap-2">
            <input
              type="email"
              value={testEmailTarget}
              onChange={(e) => setTestEmailTarget(e.target.value)}
              className="flex-1 px-3 py-2 rounded-xl border border-slate-300 font-mono"
            />
            <button
              type="button"
              disabled={testing}
              onClick={handleSendTest}
              className="px-4 py-2 rounded-xl bg-[#1E293B] hover:bg-[#C85A32] text-white font-bold cursor-pointer disabled:opacity-50"
            >
              {testing ? 'Sending...' : 'Send Test Email'}
            </button>
          </div>
          {testOutcome && (
            <div
              className={`p-3 rounded-xl flex items-center gap-2 ${
                testOutcome.ok
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border border-rose-200'
              }`}
            >
              {testOutcome.ok ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
              <span>{testOutcome.msg}</span>
            </div>
          )}
        </div>

        <div className="bg-white rounded-3xl p-6 border border-[#e7e0d8] shadow-xs space-y-3 text-xs">
          <h3 className="text-base font-black text-[#1E293B] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            Cloudflare Email Routing &amp; DNS Checklist
          </h3>
          <div className="space-y-2">
            {(data?.dnsChecklist || []).map((rec) => (
              <div key={rec.record} className="p-3 rounded-xl bg-[#FAF9F6] border border-[#e7e0d8]">
                <p className="font-black text-[#1E293B]">{rec.record}</p>
                <p className="font-mono text-[11px] text-[#C85A32] break-all mt-0.5">{rec.value}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">{rec.purpose}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Contact Inquiries Inbox */}
      <div className="bg-white rounded-3xl p-6 md:p-8 border border-[#e7e0d8] shadow-xs space-y-4 text-xs">
        <div className="flex items-center justify-between border-b border-[#e7e0d8] pb-3">
          <h3 className="text-lg font-black text-[#1E293B] flex items-center gap-2">
            <Inbox className="w-5 h-5 text-[#C85A32]" />
            Customer &amp; Partnership Inquiries ({inquiries.length})
          </h3>
        </div>

        {inquiries.length === 0 ? (
          <p className="text-slate-500 py-8 text-center">No inquiries received yet.</p>
        ) : (
          <div className="space-y-3">
            {inquiries.map((inq) => (
              <div
                key={inq.id}
                className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8] space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-black text-sm text-[#1E293B]">{inq.subject}</span>
                    <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 font-bold text-[10px]">
                      {inq.department === 'partnerships' ? 'Partnerships' : 'Buyer Support'}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full font-black text-[10px] uppercase ${
                        inq.status === 'resolved'
                          ? 'bg-emerald-100 text-emerald-800'
                          : inq.status === 'reviewed'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {inq.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {(['new', 'reviewed', 'resolved'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => handleInquiryStatus(inq.id, st)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase cursor-pointer border ${
                          inq.status === st
                            ? 'bg-[#1E293B] text-white border-[#1E293B]'
                            : 'bg-white text-slate-600 border-slate-200 hover:border-[#C85A32]'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
                <p className="text-slate-600">
                  From: <strong>{inq.name}</strong> ({inq.email})
                  {inq.phone ? ` · ${inq.phone}` : ''}
                  {inq.orderNumber ? ` · Order ${inq.orderNumber}` : ''}
                </p>
                <p className="text-slate-700 bg-white p-3 rounded-xl border border-[#e7e0d8] whitespace-pre-wrap">
                  {inq.message}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
