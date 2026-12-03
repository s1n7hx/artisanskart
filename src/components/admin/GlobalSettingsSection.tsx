import React, { useEffect, useState } from 'react';
import { Settings, Save } from 'lucide-react';
import type { WebsiteSettings } from '../../types';
import { saveAdminSettingsApi } from '../../services/adminApi';
import { ImageUploader } from '../ImageUploader';

interface GlobalSettingsSectionProps {
  websiteSettings: WebsiteSettings;
  onSaved: () => Promise<void>;
  showToast: (message: string, icon?: string) => void;
}

export const GlobalSettingsSection: React.FC<GlobalSettingsSectionProps> = ({
  websiteSettings,
  onSaved,
  showToast,
}) => {
  const [form, setForm] = useState<WebsiteSettings>(websiteSettings);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(websiteSettings);
  }, [websiteSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveAdminSettingsApi({ settings: form });
      await onSaved();
      showToast('Global website settings updated live!', 'settings');
    } catch (err: any) {
      showToast(err.message || 'Failed to save global website settings.', 'alert-circle');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="bg-white rounded-3xl p-6 md:p-8 border border-[#e7e0d8] shadow-xs space-y-6 text-xs"
    >
      <div className="border-b border-[#e7e0d8] pb-4">
        <h2 className="text-xl font-black text-[#1E293B] flex items-center gap-2">
          <Settings className="w-5 h-5 text-[#C85A32]" />
          Global Storefront Branding &amp; Site Settings
        </h2>
        <p className="text-slate-500 mt-0.5">
          Manage marketplace identity, logo, favicon, announcement bar, social handles, and maintenance banner.
        </p>
      </div>

      {/* Branding */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block font-bold text-slate-700 mb-1">Site Name</label>
          <input
            type="text"
            value={form.siteName}
            onChange={(e) => setForm({ ...form, siteName: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold"
          />
        </div>
        <div>
          <label className="block font-bold text-slate-700 mb-1">Tagline</label>
          <input
            type="text"
            value={form.tagline}
            onChange={(e) => setForm({ ...form, tagline: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-300"
          />
        </div>
        <div>
          <label className="block font-bold text-slate-700 mb-1">Currency Symbol</label>
          <input
            type="text"
            value={form.currencySymbol}
            onChange={(e) => setForm({ ...form, currencySymbol: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold"
          />
        </div>
        <div>
          <label className="block font-bold text-slate-700 mb-1">Currency Code</label>
          <input
            type="text"
            value={form.currencyCode}
            onChange={(e) => setForm({ ...form, currencyCode: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono uppercase"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <ImageUploader
          label="Brand Logo"
          value={form.logoUrl}
          onChange={(url) => setForm({ ...form, logoUrl: url })}
          folder="branding"
        />
        <ImageUploader
          label="Browser Favicon"
          value={form.faviconUrl}
          onChange={(url) => setForm({ ...form, faviconUrl: url })}
          folder="branding"
        />
      </div>

      {/* Announcement Bar */}
      <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8] space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-black text-[#1E293B]">Top Storefront Announcement Bar</h3>
          <label className="inline-flex items-center gap-2 font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(form.announcementBar?.enabled)}
              onChange={(e) =>
                setForm({
                  ...form,
                  announcementBar: { ...form.announcementBar, enabled: e.target.checked },
                })
              }
              className="accent-[#C85A32]"
            />
            <span>Enabled</span>
          </label>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={form.announcementBar?.message || ''}
            onChange={(e) =>
              setForm({
                ...form,
                announcementBar: { ...form.announcementBar, message: e.target.value },
              })
            }
            placeholder="Announcement message..."
            className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-300 bg-white"
          />
          <input
            type="text"
            value={form.announcementBar?.linkLabel || ''}
            onChange={(e) =>
              setForm({
                ...form,
                announcementBar: { ...form.announcementBar, linkLabel: e.target.value },
              })
            }
            placeholder="CTA Label"
            className="px-3 py-2 rounded-xl border border-slate-300 bg-white"
          />
        </div>
      </div>

      {/* Social Links */}
      <div className="space-y-3">
        <h3 className="font-black text-[#1E293B]">Social &amp; Community Links</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(['instagram', 'facebook', 'youtube', 'pinterest', 'whatsapp'] as const).map((key) => (
            <div key={key}>
              <label className="block font-bold text-slate-600 capitalize mb-1">{key}</label>
              <input
                type="url"
                value={form.socialLinks?.[key] || ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    socialLinks: { ...form.socialLinks, [key]: e.target.value },
                  })
                }
                placeholder={`https://${key}.com/...`}
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Maintenance Mode */}
      <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="font-black text-amber-900">Storefront Maintenance Notice</h3>
          <label className="inline-flex items-center gap-2 font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(form.maintenanceMode?.enabled)}
              onChange={(e) =>
                setForm({
                  ...form,
                  maintenanceMode: { ...form.maintenanceMode, enabled: e.target.checked },
                })
              }
              className="accent-amber-700"
            />
            <span>Show Maintenance Banner</span>
          </label>
        </div>
        <input
          type="text"
          value={form.maintenanceMode?.message || ''}
          onChange={(e) =>
            setForm({
              ...form,
              maintenanceMode: { ...form.maintenanceMode, message: e.target.value },
            })
          }
          className="w-full px-3 py-2 rounded-xl border border-amber-300 bg-white"
        />
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-xl bg-[#C85A32] hover:bg-[#b04a25] text-white font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save Global Settings'}</span>
        </button>
      </div>
    </form>
  );
};
