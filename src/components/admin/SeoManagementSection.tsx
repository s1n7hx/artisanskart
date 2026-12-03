import React, { useEffect, useState } from 'react';
import { Globe, Save, ExternalLink } from 'lucide-react';
import type { WebsiteSettings } from '../../types';
import { saveAdminSettingsApi } from '../../services/adminApi';
import { ImageUploader } from '../ImageUploader';

interface SeoManagementSectionProps {
  websiteSettings: WebsiteSettings;
  onSaved: () => Promise<void>;
  showToast: (message: string, icon?: string) => void;
}

export const SeoManagementSection: React.FC<SeoManagementSectionProps> = ({
  websiteSettings,
  onSaved,
  showToast,
}) => {
  const [seo, setSeo] = useState(websiteSettings.seo);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setSeo(websiteSettings.seo);
  }, [websiteSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveAdminSettingsApi({ settings: { seo } });
      await onSaved();
      showToast('Global SEO, Analytics & Indexing rules updated!', 'globe');
    } catch (err: any) {
      showToast(err.message || 'Failed to save SEO settings.', 'alert-circle');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="bg-white rounded-3xl p-6 md:p-8 border border-[#e7e0d8] shadow-xs space-y-6 text-xs"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#e7e0d8] pb-4">
        <div>
          <h2 className="text-xl font-black text-[#1E293B] flex items-center gap-2">
            <Globe className="w-5 h-5 text-[#C85A32]" />
            SEO, Search Console &amp; OpenGraph Defaults
          </h2>
          <p className="text-slate-500 mt-0.5">
            Configure storefront fallback metadata, GA4 measurement ID, Google Search Console verification, and crawling policy.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href="/sitemap.xml"
            target="_blank"
            rel="noreferrer"
            className="px-3 py-1.5 rounded-xl bg-[#FAF9F6] border border-[#e7e0d8] font-bold text-slate-700 hover:border-[#C85A32] inline-flex items-center gap-1"
          >
            <span>sitemap.xml</span>
            <ExternalLink className="w-3 h-3" />
          </a>
          <a
            href="/robots.txt"
            target="_blank"
            rel="noreferrer"
            className="px-3 py-1.5 rounded-xl bg-[#FAF9F6] border border-[#e7e0d8] font-bold text-slate-700 hover:border-[#C85A32] inline-flex items-center gap-1"
          >
            <span>robots.txt</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block font-bold text-slate-700 mb-1">Default Site Title (&lt;title&gt;)</label>
          <input
            type="text"
            value={seo.defaultTitle}
            onChange={(e) => setSeo({ ...seo, defaultTitle: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-bold"
          />
        </div>

        <div>
          <label className="block font-bold text-slate-700 mb-1">Default Meta Description</label>
          <textarea
            rows={3}
            value={seo.defaultDescription}
            onChange={(e) => setSeo({ ...seo, defaultDescription: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
          />
          <p className="text-[11px] text-slate-400 mt-1">
            {seo.defaultDescription.length}/160 characters recommended for search snippets.
          </p>
        </div>

        <ImageUploader
          label="Default OpenGraph Social Share Image"
          value={seo.defaultOgImage}
          onChange={(url) => setSeo({ ...seo, defaultOgImage: url })}
          folder="branding"
          helperText="Used on WhatsApp, Instagram, X, and Google link previews when a page lacks its own hero photo."
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Google Analytics 4 ID</label>
            <input
              type="text"
              value={seo.googleAnalyticsId}
              onChange={(e) => setSeo({ ...seo, googleAnalyticsId: e.target.value })}
              placeholder="G-XXXXXXXXXX"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Google Search Console Meta Token</label>
            <input
              type="text"
              value={seo.googleSearchConsoleToken}
              onChange={(e) => setSeo({ ...seo, googleSearchConsoleToken: e.target.value })}
              placeholder="Verification token value"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono"
            />
          </div>
        </div>

        <label className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8] flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={seo.robotsAllowIndex !== false}
            onChange={(e) => setSeo({ ...seo, robotsAllowIndex: e.target.checked })}
            className="accent-emerald-600"
          />
          <div>
            <p className="font-bold text-[#1E293B]">Allow Search Engine Indexing (robots: index, follow)</p>
            <p className="text-slate-500">Uncheck only during private staging launches.</p>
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
          <span>{saving ? 'Saving...' : 'Save SEO Settings'}</span>
        </button>
      </div>
    </form>
  );
};
