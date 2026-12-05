import React, { useMemo, useState } from 'react';
import {
  X,
  Save,
  Plus,
  ArrowLeft,
  ArrowRight,
  Star,
  Trash2,
  Image as ImageIcon,
} from 'lucide-react';
import type {
  CategoryItem,
  CollectionAspectRatio,
  CollectionImageLayout,
  CollectionImagePosition,
  CollectionItem,
  Product,
} from '../../types';
import { slugify } from '../../types';
import { ImageUploader } from '../ImageUploader';
import { CollectionShowcaseCard } from '../CollectionShowcaseCard';

interface CollectionEditorModalProps {
  isOpen: boolean;
  initialCollection: Partial<CollectionItem> | null;
  categories: CategoryItem[];
  products: Product[];
  saving: boolean;
  onClose: () => void;
  onSave: (collectionPayload: Partial<CollectionItem>) => Promise<void> | void;
}

const ASPECT_OPTIONS: { value: CollectionAspectRatio; label: string }[] = [
  { value: '4/3', label: '4:3 Classic Editorial' },
  { value: '16/10', label: '16:10 Wide Showcase' },
  { value: '3/2', label: '3:2 Landscape' },
  { value: '1/1', label: '1:1 Square Frame' },
  { value: '16/9', label: '16:9 Cinema Banner' },
];

const POSITION_OPTIONS: { value: CollectionImagePosition; label: string }[] = [
  { value: 'center', label: 'Center Focus' },
  { value: 'top', label: 'Top Focus' },
  { value: 'bottom', label: 'Bottom Focus' },
  { value: 'left', label: 'Left Focus' },
  { value: 'right', label: 'Right Focus' },
];

const LAYOUT_OPTIONS: { value: CollectionImageLayout; label: string; hint: string }[] = [
  { value: 'editorial', label: 'Editorial Collage', hint: 'Main cover + stacked side frames' },
  { value: 'single', label: 'Single Hero Cover', hint: 'Full frame + clickable thumbnails' },
  { value: 'split', label: '50/50 Split Pair', hint: 'Two equal vertical showcase panes' },
  { value: 'grid', label: 'Symmetric Grid', hint: 'Balanced 2-column photo grid' },
];

function buildInitialGallery(col: Partial<CollectionItem> | null): string[] {
  if (!col) return [''];
  const raw =
    Array.isArray(col.galleryImages) && col.galleryImages.length > 0
      ? col.galleryImages
      : [col.coverImage, col.featuredImage, col.img1, col.img2, col.img3];
  const seen = new Set<string>();
  const clean: string[] = [];
  for (const item of raw) {
    const s = typeof item === 'string' ? item.trim() : '';
    if (s && !seen.has(s)) {
      seen.add(s);
      clean.push(s);
    }
  }
  return clean.length > 0 ? clean : [''];
}

export const CollectionEditorModal: React.FC<CollectionEditorModalProps> = ({
  isOpen,
  initialCollection,
  categories,
  products,
  saving,
  onClose,
  onSave,
}) => {
  const [formState, setFormState] = useState<Partial<CollectionItem>>(() => ({
    ...initialCollection,
    imagePosition: initialCollection?.imagePosition || 'center',
    aspectRatio: initialCollection?.aspectRatio || '4/3',
    imageLayout: initialCollection?.imageLayout || 'editorial',
    published: initialCollection?.published !== false,
    isFeaturedHome: initialCollection?.isFeaturedHome !== false,
    productIds: Array.isArray(initialCollection?.productIds) ? initialCollection!.productIds : [],
  }));

  const [gallerySlots, setGallerySlots] = useState<string[]>(() => buildInitialGallery(initialCollection));
  const [activeEditSlot, setActiveEditSlot] = useState<number>(0);

  const validGallery = useMemo(
    () => gallerySlots.map((u) => u.trim()).filter(Boolean),
    [gallerySlots]
  );

  const previewCollection: CollectionItem = useMemo(() => {
    const primary = validGallery[0] || '';
    return {
      id: formState.id || 'preview',
      n: formState.n || '01',
      slug: formState.slug || slugify(formState.title || 'preview-collection'),
      cat: formState.cat || formState.category || 'Curated Crafts',
      category: formState.category || '',
      title: formState.title?.trim() || 'Untitled Artisan Collection',
      desc:
        formState.desc?.trim() ||
        'Preview how your collection card title, description, and gallery proportions appear across desktop and mobile.',
      published: formState.published !== false,
      isFeaturedHome: formState.isFeaturedHome !== false,
      coverImage: primary,
      featuredImage: primary,
      img1: validGallery[0] || '',
      img2: validGallery[1] || '',
      img3: validGallery[2] || '',
      galleryImages: validGallery,
      imagePosition: formState.imagePosition || 'center',
      aspectRatio: formState.aspectRatio || '4/3',
      imageLayout: formState.imageLayout || 'editorial',
      productIds: formState.productIds || [],
    };
  }, [formState, validGallery]);

  if (!isOpen) return null;

  const updateSlotUrl = (idx: number, url: string) => {
    setGallerySlots((prev) => {
      const next = [...prev];
      next[idx] = url;
      return next;
    });
  };

  const handleSetPrimary = (idx: number) => {
    if (idx <= 0 || idx >= gallerySlots.length) return;
    setGallerySlots((prev) => {
      const next = [...prev];
      const [chosen] = next.splice(idx, 1);
      next.unshift(chosen);
      return next;
    });
    setActiveEditSlot(0);
  };

  const handleMoveImage = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= gallerySlots.length) return;
    setGallerySlots((prev) => {
      const next = [...prev];
      const tmp = next[idx];
      next[idx] = next[target];
      next[target] = tmp;
      return next;
    });
    setActiveEditSlot(target);
  };

  const handleRemoveSlot = (idx: number) => {
    setGallerySlots((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      return next.length > 0 ? next : [''];
    });
    setActiveEditSlot((prev) => Math.max(0, prev >= idx ? prev - 1 : prev));
  };

  const handleAddSlot = () => {
    if (gallerySlots.length >= 8) return;
    setGallerySlots((prev) => [...prev, '']);
    setActiveEditSlot(gallerySlots.length);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = (formState.title || '').trim();
    if (!title) return;

    const cleanGallery = gallerySlots.map((u) => u.trim()).filter(Boolean);
    const primary = cleanGallery[0] || '';

    await onSave({
      ...formState,
      title,
      slug: (formState.slug || '').trim() || slugify(title),
      cat: (formState.cat || formState.category || 'Curated Crafts').trim(),
      desc: (formState.desc || 'Curated handcrafted collection by verified Indian makers.').trim(),
      coverImage: primary,
      featuredImage: primary,
      img1: cleanGallery[0] || '',
      img2: cleanGallery[1] || '',
      img3: cleanGallery[2] || '',
      galleryImages: cleanGallery,
      imagePosition: formState.imagePosition || 'center',
      aspectRatio: formState.aspectRatio || '4/3',
      imageLayout: formState.imageLayout || 'editorial',
      published: formState.published !== false,
      isFeaturedHome: formState.isFeaturedHome !== false,
      productIds: Array.isArray(formState.productIds) ? formState.productIds : [],
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[90] bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
    >
      <div className="bg-white rounded-3xl max-w-5xl w-full shadow-2xl border border-[#e7e0d8] overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Modal Header */}
        <div className="px-6 py-4 sm:px-8 sm:py-5 border-b border-[#e7e0d8] bg-[#FAF9F6] flex items-center justify-between gap-4 shrink-0">
          <div>
            <h3 className="text-lg sm:text-xl font-black text-[#1E293B]">
              {formState.id ? `Edit Collection · ${formState.title || 'Collection'}` : 'Create New Collection'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Changes sync live with Supabase and update both the Collections page and Homepage showcase.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close collection editor"
            className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 sm:p-8 space-y-6">
          {/* Top Fields Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Collection Title *</label>
              <input
                type="text"
                required
                value={formState.title || ''}
                onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                placeholder="e.g. Terracotta & Pottery"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">URL Slug</label>
              <input
                type="text"
                value={formState.slug || ''}
                onChange={(e) => setFormState({ ...formState, slug: e.target.value })}
                placeholder="auto-generated"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Collection #</label>
              <input
                type="text"
                value={formState.n || ''}
                onChange={(e) => setFormState({ ...formState, n: e.target.value })}
                placeholder="01"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Category Label (Card Kicker)</label>
              <input
                type="text"
                value={formState.cat || ''}
                onChange={(e) => setFormState({ ...formState, cat: e.target.value })}
                placeholder="e.g. Pottery & Sculpture"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-medium"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Linked Marketplace Category</label>
              <select
                value={formState.category || ''}
                onChange={(e) => setFormState({ ...formState, category: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold"
              >
                <option value="">-- Optional Automatic Category Match --</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Short Editorial Description *</label>
            <textarea
              rows={2}
              required
              value={formState.desc || ''}
              onChange={(e) => setFormState({ ...formState, desc: e.target.value })}
              placeholder="Describe the materials, techniques, and craft tradition behind this collection..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs leading-relaxed"
            />
          </div>

          {/* Image Presentation Settings & Gallery Management */}
          <div className="p-5 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8] space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e7e0d8] pb-3">
              <div>
                <h4 className="text-sm font-black text-[#1E293B]">
                  Image Gallery &amp; Display Settings
                </h4>
                <p className="text-xs text-slate-500">
                  Upload images to Supabase Storage, set primary cover, reorder gallery slots, and control framing.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddSlot}
                disabled={gallerySlots.length >= 8}
                className="px-3.5 py-2 rounded-xl bg-white border border-[#e7e0d8] hover:border-[#C85A32] text-xs font-bold text-[#1E293B] flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5 text-[#C85A32]" />
                <span>Add Image Slot</span>
              </button>
            </div>

            {/* Display Settings Selectors */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Image Layout</label>
                <select
                  value={formState.imageLayout || 'editorial'}
                  onChange={(e) =>
                    setFormState({ ...formState, imageLayout: e.target.value as CollectionImageLayout })
                  }
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold"
                >
                  {LAYOUT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Aspect Ratio</label>
                <select
                  value={formState.aspectRatio || '4/3'}
                  onChange={(e) =>
                    setFormState({ ...formState, aspectRatio: e.target.value as CollectionAspectRatio })
                  }
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold"
                >
                  {ASPECT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Image Position (Focal Area)</label>
                <select
                  value={formState.imagePosition || 'center'}
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      imagePosition: e.target.value as CollectionImagePosition,
                    })
                  }
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold"
                >
                  {POSITION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Ordered Gallery Thumbnails Strip */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700">
                Gallery Order &amp; Primary Cover ({validGallery.length} uploaded)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {gallerySlots.map((slotUrl, idx) => {
                  const isActive = idx === activeEditSlot;
                  const isPrimary = idx === 0;
                  return (
                    <div
                      key={idx}
                      onClick={() => setActiveEditSlot(idx)}
                      className={`p-3 rounded-2xl border bg-white space-y-2.5 cursor-pointer transition ${
                        isActive ? 'border-[#C85A32] ring-2 ring-[#C85A32]/15' : 'border-[#e7e0d8]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-[#1E293B]">
                          {isPrimary ? 'Primary Cover (#1)' : `Gallery Image #${idx + 1}`}
                        </span>
                        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                          {!isPrimary && slotUrl.trim() && (
                            <button
                              type="button"
                              onClick={() => handleSetPrimary(idx)}
                              title="Make Primary Cover"
                              className="p-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 cursor-pointer"
                            >
                              <Star className="w-3 h-3 fill-amber-500" />
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMoveImage(idx, -1)}
                            title="Move earlier"
                            className="p-1.5 rounded-lg bg-slate-100 text-slate-700 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowLeft className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === gallerySlots.length - 1}
                            onClick={() => handleMoveImage(idx, 1)}
                            title="Move later"
                            className="p-1.5 rounded-lg bg-slate-100 text-slate-700 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowRight className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveSlot(idx)}
                            title="Remove image slot"
                            className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      <div className="h-24 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center">
                        {slotUrl.trim() ? (
                          <img
                            src={slotUrl}
                            alt={`Collection slot ${idx + 1}`}
                            className="w-full h-full object-cover"
                            style={{
                              objectPosition: formState.imagePosition || 'center',
                            }}
                          />
                        ) : (
                          <div className="text-slate-400 text-[11px] flex flex-col items-center gap-1">
                            <ImageIcon className="w-4 h-4" />
                            <span>Click to upload or select</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Active Slot Uploader + Media Library + Cropper */}
            <div className="p-4 rounded-2xl bg-white border border-[#e7e0d8]">
              <ImageUploader
                key={`slot-${activeEditSlot}`}
                folder="collections"
                label={`Upload / Replace ${activeEditSlot === 0 ? 'Primary Cover (#1)' : `Gallery Image #${activeEditSlot + 1}`}`}
                value={gallerySlots[activeEditSlot] || ''}
                onChange={(url) => updateSlotUrl(activeEditSlot, url)}
                previewHeight="h-36"
              />
            </div>

            {/* Live Editorial Card Preview */}
            <div className="space-y-2 pt-2">
              <p className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                Live Storefront Card Preview
              </p>
              <div className="max-w-xl">
                <CollectionShowcaseCard collection={previewCollection} index={0} surface="editorial" />
              </div>
            </div>
          </div>

          {/* Publish & Homepage Placement Switches */}
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 bg-[#FAF9F6] px-4 py-2.5 rounded-xl border border-[#e7e0d8] cursor-pointer">
              <input
                type="checkbox"
                checked={formState.published !== false}
                onChange={(e) => setFormState({ ...formState, published: e.target.checked })}
                className="accent-[#C85A32]"
              />
              <span>Published on Storefront</span>
            </label>
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 bg-[#FAF9F6] px-4 py-2.5 rounded-xl border border-[#e7e0d8] cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(formState.isFeaturedHome)}
                onChange={(e) => setFormState({ ...formState, isFeaturedHome: e.target.checked })}
                className="accent-[#C85A32]"
              />
              <span>Featured on Homepage</span>
            </label>
          </div>

          {/* Manual Product Assignment */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700">
              Manually Assign Products ({(formState.productIds || []).length} selected)
            </label>
            <div className="max-h-44 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 p-3 bg-[#FAF9F6] rounded-2xl border border-[#e7e0d8]">
              {products.map((p) => {
                const checked = (formState.productIds || []).includes(p.id);
                return (
                  <label
                    key={p.id}
                    className={`flex items-center gap-2 p-2 rounded-xl border text-[11px] bg-white cursor-pointer ${
                      checked ? 'border-[#C85A32] bg-[#C85A32]/5 font-bold' : 'border-slate-200'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        const prev = formState.productIds || [];
                        setFormState({
                          ...formState,
                          productIds: e.target.checked
                            ? [...prev, p.id]
                            : prev.filter((id) => id !== p.id),
                        });
                      }}
                      className="accent-[#C85A32]"
                    />
                    <span className="truncate">{p.title}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Optional SEO */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              value={formState.seoTitle || ''}
              onChange={(e) => setFormState({ ...formState, seoTitle: e.target.value })}
              placeholder="Optional SEO Title"
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs"
            />
            <input
              type="text"
              value={formState.seoDescription || ''}
              onChange={(e) => setFormState({ ...formState, seoDescription: e.target.value })}
              placeholder="Optional SEO Description"
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs"
            />
          </div>

          {/* Modal Footer */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#e7e0d8]">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-[#C85A32] hover:bg-[#b04a25] text-white text-xs font-bold flex items-center gap-2 cursor-pointer disabled:opacity-50 shadow-xs"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving to Supabase...' : 'Save Collection'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
