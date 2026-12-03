import React, { useEffect, useState } from 'react';
import {
  Save,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Sparkles,
  Image as ImageIcon,
} from 'lucide-react';
import type {
  AnimationSettings,
  CollectionItem,
  HeroContent,
  HomepageConfig,
  Product,
  PromoBannerItem,
} from '../../types';
import { saveHomepageConfigApi } from '../../services/adminApi';
import { ImageUploader } from '../ImageUploader';

interface HomepageEditorSectionProps {
  heroContent: HeroContent;
  homepageConfig: HomepageConfig;
  animationSettings: AnimationSettings;
  collections: CollectionItem[];
  products: Product[];
  onUpdateHeroContent: (partial: Partial<HeroContent>) => void;
  onResetHeroToDefault: () => void;
  onUpdateAnimationSettings: (partial: Partial<AnimationSettings>) => void;
  onRefreshSiteBundle: () => Promise<void>;
  showToast: (message: string, icon?: string) => void;
}

export const HomepageEditorSection: React.FC<HomepageEditorSectionProps> = ({
  heroContent,
  homepageConfig,
  animationSettings,
  collections,
  products,
  onUpdateHeroContent,
  onResetHeroToDefault,
  onUpdateAnimationSettings,
  onRefreshSiteBundle,
  showToast,
}) => {
  const [heroForm, setHeroForm] = useState<HeroContent>(heroContent);
  const [configForm, setConfigForm] = useState<HomepageConfig>(homepageConfig);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setHeroForm(heroContent);
  }, [heroContent]);

  useEffect(() => {
    setConfigForm(homepageConfig);
  }, [homepageConfig]);

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      onUpdateHeroContent(heroForm);
      await saveHomepageConfigApi({
        ...configForm,
        hero: heroForm,
      });
      await onRefreshSiteBundle();
      showToast('Homepage hero, banners, curated strips & section layout published live!', 'sparkles');
    } catch (err: any) {
      showToast(err.message || 'Could not save homepage layout.', 'alert-circle');
    } finally {
      setSaving(false);
    }
  };

  const moveSection = (index: number, dir: -1 | 1) => {
    const sorted = [...configForm.sections].sort((a, b) => a.sortOrder - b.sortOrder);
    const target = index + dir;
    if (target < 0 || target >= sorted.length) return;
    const tmp = sorted[index];
    sorted[index] = sorted[target];
    sorted[target] = tmp;
    const reindexed = sorted.map((s, idx) => ({ ...s, sortOrder: idx + 1 }));
    setConfigForm({ ...configForm, sections: reindexed });
  };

  const addPromoBanner = () => {
    const banner: PromoBannerItem = {
      id: `promo_${Date.now()}`,
      badge: 'Featured Offer',
      title: 'Festive Handmade Collection',
      subtitle: 'Discover limited-batch artisan pieces with complimentary shipping above ₹499.',
      ctaLabel: 'Explore Now',
      ctaPath: '/marketplace',
      imageUrl: '',
      enabled: true,
    };
    setConfigForm({
      ...configForm,
      promoBanners: [...(configForm.promoBanners || []), banner],
    });
  };

  const toggleProductStrip = (
    field: 'featuredProductIds' | 'bestSellingProductIds' | 'newArrivalProductIds',
    productId: number
  ) => {
    const current = configForm[field] || [];
    setConfigForm({
      ...configForm,
      [field]: current.includes(productId)
        ? current.filter((id) => id !== productId)
        : [...current, productId],
    });
  };

  const sortedSections = [...(configForm.sections || [])].sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <form onSubmit={handleSaveAll} className="space-y-6">
      {/* Top Save Header */}
      <div className="bg-white rounded-3xl p-6 border border-[#e7e0d8] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-[#1E293B]">Homepage Editor &amp; Layout Studio</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Edit hero showcase copy/photos, reorder sections, manage promo banners, and curate featured product strips.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onResetHeroToDefault();
              showToast('Hero content reset to defaults.', 'rotate-ccw');
            }}
            className="px-3.5 py-2.5 rounded-xl border border-[#e7e0d8] text-xs font-bold text-slate-600 hover:bg-[#FAF9F6] flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Hero</span>
          </button>
          <button
            type="submit"
            disabled={saving}
            className="bg-[#C85A32] hover:bg-[#b04a25] text-white text-xs font-bold px-6 py-2.5 rounded-full flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Publishing...' : 'Save & Publish Homepage'}</span>
          </button>
        </div>
      </div>

      {/* 1. Hero Showcase & Live Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-white rounded-3xl p-6 border border-[#e7e0d8] shadow-xs space-y-4">
          <h3 className="text-base font-black text-[#1E293B] flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-[#C85A32]" />
            Hero Headlines &amp; Collage Photography
          </h3>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Eyebrow Label</label>
            <input
              type="text"
              value={heroForm.badgeText}
              onChange={(e) => setHeroForm({ ...heroForm, badgeText: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Headline Line 1</label>
              <input
                type="text"
                value={heroForm.headlineLine1}
                onChange={(e) => setHeroForm({ ...heroForm, headlineLine1: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#C85A32] mb-1">Headline Line 2 (Accent)</label>
              <input
                type="text"
                value={heroForm.headlineLine2}
                onChange={(e) => setHeroForm({ ...heroForm, headlineLine2: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#C85A32]/40 bg-[#C85A32]/5 text-xs font-bold text-[#C85A32]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Headline Line 3</label>
              <input
                type="text"
                value={heroForm.headlineLine3}
                onChange={(e) => setHeroForm({ ...heroForm, headlineLine3: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Hero Subheading</label>
            <textarea
              rows={2}
              value={heroForm.subhead}
              onChange={(e) => setHeroForm({ ...heroForm, subhead: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <div className="space-y-2 p-3 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8]">
              <ImageUploader
                folder="hero"
                label="Center Main Photo"
                value={heroForm.mainImage}
                onChange={(url) => setHeroForm({ ...heroForm, mainImage: url })}
                previewHeight="h-28"
              />
              <input
                type="text"
                value={heroForm.mainTag}
                onChange={(e) => setHeroForm({ ...heroForm, mainTag: e.target.value })}
                placeholder="Center Tag"
                className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs"
              />
            </div>
            <div className="space-y-2 p-3 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8]">
              <ImageUploader
                folder="hero"
                label="Left Tile Photo"
                value={heroForm.leftImage}
                onChange={(url) => setHeroForm({ ...heroForm, leftImage: url })}
                previewHeight="h-28"
              />
              <input
                type="text"
                value={heroForm.leftTag}
                onChange={(e) => setHeroForm({ ...heroForm, leftTag: e.target.value })}
                placeholder="Left Tag"
                className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs"
              />
            </div>
            <div className="space-y-2 p-3 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8]">
              <ImageUploader
                folder="hero"
                label="Right Tile Photo"
                value={heroForm.rightImage}
                onChange={(url) => setHeroForm({ ...heroForm, rightImage: url })}
                previewHeight="h-28"
              />
              <input
                type="text"
                value={heroForm.rightTag}
                onChange={(e) => setHeroForm({ ...heroForm, rightTag: e.target.value })}
                placeholder="Right Tag"
                className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs"
              />
            </div>
          </div>

          {/* Animation Controls */}
          <div className="pt-3 border-t border-[#e7e0d8] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <select
              value={animationSettings.marqueeSpeed}
              onChange={(e) => onUpdateAnimationSettings({ marqueeSpeed: e.target.value as any })}
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold"
            >
              <option value="slow">Marquee: Slow</option>
              <option value="normal">Marquee: Normal</option>
              <option value="fast">Marquee: Fast</option>
              <option value="paused">Marquee: Paused</option>
            </select>
            <label className="flex items-center gap-2 p-2 rounded-xl bg-[#FAF9F6] border border-[#e7e0d8] cursor-pointer font-bold">
              <input
                type="checkbox"
                checked={animationSettings.enableFloatingBadges}
                onChange={(e) => onUpdateAnimationSettings({ enableFloatingBadges: e.target.checked })}
                className="accent-[#C85A32]"
              />
              <span>Floating Photo Badges</span>
            </label>
            <label className="flex items-center gap-2 p-2 rounded-xl bg-[#FAF9F6] border border-[#e7e0d8] cursor-pointer font-bold">
              <input
                type="checkbox"
                checked={animationSettings.enableScrollReveal}
                onChange={(e) => onUpdateAnimationSettings({ enableScrollReveal: e.target.checked })}
                className="accent-[#C85A32]"
              />
              <span>Scroll Reveal Fade</span>
            </label>
          </div>
        </div>

        {/* Live Preview + Section Ordering */}
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-5 border border-[#e7e0d8] shadow-xs space-y-3">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Live Hero Preview</span>
            <p className="text-xs font-semibold text-[#5c6a58]">{heroForm.badgeText}</p>
            <h4 className="text-xl font-black text-[#1E293B] leading-tight">
              {heroForm.headlineLine1}{' '}
              <span className="text-[#C85A32]">{heroForm.headlineLine2}</span>{' '}
              {heroForm.headlineLine3}
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">{heroForm.subhead}</p>
            {heroForm.mainImage && (
              <img
                src={heroForm.mainImage}
                alt="Hero Main Preview"
                className="w-full h-36 object-cover rounded-2xl border border-[#e7e0d8]"
              />
            )}
          </div>

          <div className="bg-white rounded-3xl p-5 border border-[#e7e0d8] shadow-xs space-y-3">
            <h3 className="text-sm font-black text-[#1E293B]">Section Order &amp; Visibility</h3>
            <div className="space-y-2">
              {sortedSections.map((sec, idx) => (
                <div
                  key={sec.id}
                  className="p-2.5 rounded-xl bg-[#FAF9F6] border border-[#e7e0d8] flex items-center justify-between gap-2 text-xs"
                >
                  <label className="flex items-center gap-2 font-bold text-slate-800 cursor-pointer min-w-0">
                    <input
                      type="checkbox"
                      checked={sec.enabled}
                      onChange={(e) =>
                        setConfigForm({
                          ...configForm,
                          sections: configForm.sections.map((s) =>
                            s.id === sec.id ? { ...s, enabled: e.target.checked } : s
                          ),
                        })
                      }
                      className="accent-[#C85A32]"
                    />
                    <span className="truncate">{sec.title}</span>
                  </label>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveSection(idx, -1)}
                      className="p-1 rounded bg-white border border-slate-200 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === sortedSections.length - 1}
                      onClick={() => moveSection(idx, 1)}
                      className="p-1 rounded bg-white border border-slate-200 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 2. Curated Strips & Featured Collections */}
      <div className="bg-white rounded-3xl p-6 border border-[#e7e0d8] shadow-xs space-y-6">
        <div>
          <h3 className="text-base font-black text-[#1E293B] flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#C85A32]" />
            Homepage Curated Shelves &amp; Product Pickers
          </h3>
          <p className="text-xs text-slate-500">Select featured collections, best sellers, and new arrivals shown on the homepage.</p>
        </div>

        {/* Featured Collections */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-slate-700">Featured Collections on Homepage</label>
          <div className="flex flex-wrap gap-2">
            {collections.map((col) => {
              const id = col.id || col.slug || col.title;
              const checked = (configForm.featuredCollectionIds || []).includes(id);
              return (
                <label
                  key={id}
                  className={`px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer flex items-center gap-2 ${
                    checked ? 'border-[#C85A32] bg-[#C85A32]/10 text-[#C85A32]' : 'border-[#e7e0d8] bg-[#FAF9F6] text-slate-700'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => {
                      const prev = configForm.featuredCollectionIds || [];
                      setConfigForm({
                        ...configForm,
                        featuredCollectionIds: e.target.checked
                          ? [...prev, id]
                          : prev.filter((item) => item !== id),
                      });
                    }}
                    className="accent-[#C85A32]"
                  />
                  <span>{col.title}</span>
                </label>
              );
            })}
          </div>
        </div>

        {/* Best Selling & New Arrivals */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700">
              Best-Selling Strip ({(configForm.bestSellingProductIds || []).length} picked)
            </label>
            <div className="max-h-48 overflow-y-auto p-3 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8] space-y-1.5">
              {products.map((p) => {
                const checked = (configForm.bestSellingProductIds || []).includes(p.id);
                return (
                  <label key={p.id} className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleProductStrip('bestSellingProductIds', p.id)}
                      className="accent-[#C85A32]"
                    />
                    <span className="truncate font-medium text-slate-800">{p.title}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700">
              New Arrivals Strip ({(configForm.newArrivalProductIds || []).length} picked)
            </label>
            <div className="max-h-48 overflow-y-auto p-3 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8] space-y-1.5">
              {products.map((p) => {
                const checked = (configForm.newArrivalProductIds || []).includes(p.id);
                return (
                  <label key={p.id} className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleProductStrip('newArrivalProductIds', p.id)}
                      className="accent-[#C85A32]"
                    />
                    <span className="truncate font-medium text-slate-800">{p.title}</span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 3. Promotional Banners */}
      <div className="bg-white rounded-3xl p-6 border border-[#e7e0d8] shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-black text-[#1E293B]">Promotional Banners</h3>
            <p className="text-xs text-slate-500">Enable &quot;Promotional Banners&quot; in section visibility above to display these cards on the homepage.</p>
          </div>
          <button
            type="button"
            onClick={addPromoBanner}
            className="px-4 py-2 rounded-xl bg-[#FAF9F6] border border-[#e7e0d8] hover:border-[#C85A32] text-xs font-bold text-[#1E293B] flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Promo Banner</span>
          </button>
        </div>

        <div className="space-y-4">
          {(configForm.promoBanners || []).map((banner, idx) => (
            <div key={banner.id} className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8] space-y-3">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={banner.enabled}
                    onChange={(e) =>
                      setConfigForm({
                        ...configForm,
                        promoBanners: configForm.promoBanners.map((b, i) =>
                          i === idx ? { ...b, enabled: e.target.checked } : b
                        ),
                      })
                    }
                    className="accent-[#C85A32]"
                  />
                  <span>Enable Banner #{idx + 1}</span>
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setConfigForm({
                      ...configForm,
                      promoBanners: configForm.promoBanners.filter((_, i) => i !== idx),
                    })
                  }
                  className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <input
                  type="text"
                  value={banner.badge || ''}
                  onChange={(e) =>
                    setConfigForm({
                      ...configForm,
                      promoBanners: configForm.promoBanners.map((b, i) =>
                        i === idx ? { ...b, badge: e.target.value } : b
                      ),
                    })
                  }
                  placeholder="Badge"
                  className="px-3 py-2 rounded-xl border border-slate-300 bg-white"
                />
                <input
                  type="text"
                  value={banner.title}
                  onChange={(e) =>
                    setConfigForm({
                      ...configForm,
                      promoBanners: configForm.promoBanners.map((b, i) =>
                        i === idx ? { ...b, title: e.target.value } : b
                      ),
                    })
                  }
                  placeholder="Title"
                  className="px-3 py-2 rounded-xl border border-slate-300 bg-white font-bold"
                />
                <input
                  type="text"
                  value={banner.ctaLabel}
                  onChange={(e) =>
                    setConfigForm({
                      ...configForm,
                      promoBanners: configForm.promoBanners.map((b, i) =>
                        i === idx ? { ...b, ctaLabel: e.target.value } : b
                      ),
                    })
                  }
                  placeholder="CTA Label"
                  className="px-3 py-2 rounded-xl border border-slate-300 bg-white"
                />
                <input
                  type="text"
                  value={banner.ctaPath}
                  onChange={(e) =>
                    setConfigForm({
                      ...configForm,
                      promoBanners: configForm.promoBanners.map((b, i) =>
                        i === idx ? { ...b, ctaPath: e.target.value } : b
                      ),
                    })
                  }
                  placeholder="/marketplace"
                  className="px-3 py-2 rounded-xl border border-slate-300 bg-white font-mono"
                />
              </div>
              <input
                type="text"
                value={banner.subtitle}
                onChange={(e) =>
                  setConfigForm({
                    ...configForm,
                    promoBanners: configForm.promoBanners.map((b, i) =>
                      i === idx ? { ...b, subtitle: e.target.value } : b
                    ),
                  })
                }
                placeholder="Subtitle copy..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
              />
              <ImageUploader
                folder="hero"
                label="Optional Banner Visual"
                value={banner.imageUrl || ''}
                onChange={(url) =>
                  setConfigForm({
                    ...configForm,
                    promoBanners: configForm.promoBanners.map((b, i) =>
                      i === idx ? { ...b, imageUrl: url } : b
                    ),
                  })
                }
                previewHeight="h-24"
              />
            </div>
          ))}
        </div>
      </div>
    </form>
  );
};
