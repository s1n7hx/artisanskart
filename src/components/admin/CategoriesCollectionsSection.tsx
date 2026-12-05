import React, { useEffect, useState } from 'react';
import {
  Plus,
  Edit2,
  Trash2,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Home,
  AlertTriangle,
  Layers,
} from 'lucide-react';
import type { CategoryItem, CollectionItem, Product } from '../../types';
import { slugify } from '../../types';
import {
  fetchAdminAllCollections,
  saveCategoryAction,
  saveCollectionAction,
} from '../../services/adminApi';
import { ImageUploader } from '../ImageUploader';
import { CollectionEditorModal } from './CollectionEditorModal';

interface CategoriesCollectionsSectionProps {
  categories: CategoryItem[];
  collections: CollectionItem[];
  products: Product[];
  onRefreshSiteBundle: () => Promise<void>;
  showToast: (message: string, icon?: string) => void;
}

export const CategoriesCollectionsSection: React.FC<CategoriesCollectionsSectionProps> = ({
  categories: ctxCategories,
  collections: ctxCollections,
  products,
  onRefreshSiteBundle,
  showToast,
}) => {
  const [subTab, setSubTab] = useState<'collections' | 'categories'>('collections');
  const [allCollections, setAllCollections] = useState<CollectionItem[]>(ctxCollections);
  const [saving, setSaving] = useState(false);

  // Collection Form State
  const [editingCol, setEditingCol] = useState<Partial<CollectionItem> | null>(null);
  const [colDeleteTarget, setColDeleteTarget] = useState<CollectionItem | null>(null);

  // Category Form State
  const [editingCat, setEditingCat] = useState<Partial<CategoryItem> | null>(null);
  const [catDeleteTarget, setCatDeleteTarget] = useState<CategoryItem | null>(null);

  const loadCollections = async () => {
    try {
      const list = await fetchAdminAllCollections();
      if (list.length > 0) setAllCollections(list);
    } catch {
      setAllCollections(ctxCollections);
    }
  };

  useEffect(() => {
    loadCollections();
  }, [ctxCollections.length]);

  const handleSaveCollection = async (collectionPayload: Partial<CollectionItem>) => {
    if (!collectionPayload?.title?.trim()) {
      showToast('Collection title is required.', 'alert-circle');
      return;
    }
    setSaving(true);
    try {
      const isCreate = !collectionPayload.id;
      const list = await saveCollectionAction({
        action: isCreate ? 'create' : 'update',
        id: collectionPayload.id,
        collection: {
          ...collectionPayload,
          title: collectionPayload.title.trim(),
          slug: collectionPayload.slug?.trim() || slugify(collectionPayload.title),
        },
      });
      setAllCollections(list);
      setEditingCol(null);
      await onRefreshSiteBundle();
      showToast(isCreate ? 'Collection created!' : 'Collection updated & synced live!', 'sparkles');
    } catch (err: any) {
      showToast(err.message || 'Could not save collection.', 'alert-circle');
    } finally {
      setSaving(false);
    }
  };

  const handleReorderCollection = async (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= allCollections.length) return;
    const reordered = [...allCollections];
    const tmp = reordered[index];
    reordered[index] = reordered[target];
    reordered[target] = tmp;
    const orderedIds = reordered.map((c) => c.id || '').filter(Boolean);
    setSaving(true);
    try {
      const list = await saveCollectionAction({ action: 'reorder', orderedIds });
      setAllCollections(list);
      await onRefreshSiteBundle();
    } catch (err: any) {
      showToast(err.message || 'Could not reorder collections.', 'alert-circle');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCat?.name?.trim()) {
      showToast('Category name is required.', 'alert-circle');
      return;
    }
    setSaving(true);
    try {
      const isCreate = !editingCat.id;
      await saveCategoryAction({
        action: isCreate ? 'create' : 'update',
        id: editingCat.id,
        category: {
          ...editingCat,
          name: editingCat.name.trim(),
          slug: editingCat.slug?.trim() || slugify(editingCat.name),
        },
      });
      setEditingCat(null);
      await onRefreshSiteBundle();
      showToast(isCreate ? 'Category added!' : 'Category updated!', 'sparkles');
    } catch (err: any) {
      showToast(err.message || 'Could not save category.', 'alert-circle');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-6 md:p-8 border border-[#e7e0d8] shadow-xs space-y-6">
      {/* Header & Sub-Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#e7e0d8] pb-4">
        <div>
          <h2 className="text-xl font-black text-[#1E293B]">Categories &amp; Collections</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Control marketplace taxonomy categories and curated homepage / collection gallery shelves.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex p-1 bg-[#FAF9F6] border border-[#e7e0d8] rounded-xl text-xs font-bold">
            <button
              type="button"
              onClick={() => setSubTab('collections')}
              className={`px-4 py-2 rounded-lg transition cursor-pointer ${
                subTab === 'collections' ? 'bg-[#1E293B] text-white' : 'text-slate-600'
              }`}
            >
              Collections ({allCollections.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('categories')}
              className={`px-4 py-2 rounded-lg transition cursor-pointer ${
                subTab === 'categories' ? 'bg-[#1E293B] text-white' : 'text-slate-600'
              }`}
            >
              Categories ({ctxCategories.length})
            </button>
          </div>
        </div>
      </div>

      {/* COLLECTIONS TAB */}
      {subTab === 'collections' && (
        <div className="space-y-5">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() =>
                setEditingCol({
                  title: '',
                  slug: '',
                  n: `0${allCollections.length + 1}`,
                  cat: 'Curated Crafts',
                  category: ctxCategories[0]?.name || 'Crochet',
                  desc: '',
                  published: true,
                  isFeaturedHome: true,
                  featuredImage: '',
                  coverImage: '',
                  img1: '',
                  img2: '',
                  img3: '',
                  galleryImages: [],
                  imagePosition: 'center',
                  aspectRatio: '4/3',
                  imageLayout: 'editorial',
                  productIds: [],
                  seoTitle: '',
                  seoDescription: '',
                })
              }
              className="bg-[#C85A32] hover:bg-[#b04a25] text-white text-xs font-bold px-5 py-2.5 rounded-full flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Collection</span>
            </button>
          </div>

          {editingCol && (
            <CollectionEditorModal
              key={editingCol.id || 'new-collection'}
              isOpen={Boolean(editingCol)}
              initialCollection={editingCol}
              categories={ctxCategories}
              products={products}
              saving={saving}
              onClose={() => setEditingCol(null)}
              onSave={handleSaveCollection}
            />
          )}

          {/* Collections Grid */}
          <div className="space-y-3">
            {allCollections.map((col, idx) => {
              const thumbUrl =
                col.coverImage ||
                col.featuredImage ||
                (Array.isArray(col.galleryImages) ? col.galleryImages[0] : '') ||
                col.img1 ||
                '';
              return (
              <div
                key={col.id || col.slug || idx}
                className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4 min-w-0">
                  {thumbUrl ? (
                    <img
                      src={thumbUrl}
                      alt={col.title}
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 rounded-2xl object-cover border border-slate-200 shrink-0"
                      style={{ objectPosition: col.imagePosition || 'center' }}
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-white border border-[#e7e0d8] flex items-center justify-center text-[#C85A32] shrink-0">
                      <Layers className="w-6 h-6" />
                    </div>
                  )}
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-black text-[#C85A32]">#{col.n || `0${idx + 1}`}</span>
                      <h4 className="font-bold text-sm text-[#1E293B] truncate">{col.title}</h4>
                      <span
                        className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase ${
                          col.published !== false
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {col.published !== false ? 'Published' : 'Draft'}
                      </span>
                      {col.isFeaturedHome && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 flex items-center gap-1">
                          <Home className="w-3 h-3" /> Homepage
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 line-clamp-1">{col.desc}</p>
                    <p className="text-[11px] text-slate-400">
                      Category: {col.category || 'Manual'} · {(col.productIds || []).length} manual picks · Layout: {col.imageLayout || 'editorial'} ({col.aspectRatio || '4/3'}, {col.imagePosition || 'center'})
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0 || saving}
                    onClick={() => handleReorderCollection(idx, -1)}
                    className="p-2 rounded-lg bg-white border border-[#e7e0d8] text-slate-600 disabled:opacity-30 cursor-pointer"
                    title="Move up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === allCollections.length - 1 || saving}
                    onClick={() => handleReorderCollection(idx, 1)}
                    className="p-2 rounded-lg bg-white border border-[#e7e0d8] text-slate-600 disabled:opacity-30 cursor-pointer"
                    title="Move down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!col.id) return;
                      const list = await saveCollectionAction({
                        action: 'toggle_publish',
                        id: col.id,
                        published: col.published === false,
                      });
                      setAllCollections(list);
                      await onRefreshSiteBundle();
                    }}
                    className="p-2 rounded-lg bg-white border border-[#e7e0d8] text-slate-700 cursor-pointer"
                    title={col.published !== false ? 'Unpublish' : 'Publish'}
                  >
                    {col.published !== false ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingCol(col)}
                    className="p-2 rounded-lg bg-white border border-[#e7e0d8] text-slate-700 cursor-pointer"
                    title="Edit collection"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setColDeleteTarget(col)}
                    className="p-2 rounded-lg bg-white border border-rose-200 text-rose-600 cursor-pointer"
                    title="Delete collection"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              );
            })}
          </div>
        </div>
      )}

      {/* CATEGORIES TAB */}
      {subTab === 'categories' && (
        <div className="space-y-5">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() =>
                setEditingCat({
                  name: '',
                  slug: '',
                  description: '',
                  imageUrl: '',
                  isActive: true,
                  isFeatured: true,
                  sortOrder: ctxCategories.length + 1,
                })
              }
              className="bg-[#C85A32] hover:bg-[#b04a25] text-white text-xs font-bold px-5 py-2.5 rounded-full flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Category</span>
            </button>
          </div>

          {editingCat && (
            <form
              onSubmit={handleSaveCategory}
              className="p-6 rounded-3xl bg-[#FAF9F6] border-2 border-[#C85A32]/30 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-black text-[#1E293B]">
                  {editingCat.id ? `Edit Category: ${editingCat.name}` : 'Create Category'}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingCat(null)}
                  className="text-xs font-bold text-slate-500 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Category Name *</label>
                  <input
                    type="text"
                    required
                    value={editingCat.name || ''}
                    onChange={(e) => setEditingCat({ ...editingCat, name: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Slug</label>
                  <input
                    type="text"
                    value={editingCat.slug || ''}
                    onChange={(e) => setEditingCat({ ...editingCat, slug: e.target.value })}
                    placeholder="auto-generated"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Sort Order</label>
                  <input
                    type="number"
                    value={editingCat.sortOrder ?? 1}
                    onChange={(e) => setEditingCat({ ...editingCat, sortOrder: Number(e.target.value) })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold"
                  />
                </div>
              </div>
              <input
                type="text"
                value={editingCat.description || ''}
                onChange={(e) => setEditingCat({ ...editingCat, description: e.target.value })}
                placeholder="Category description..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs"
              />
              <ImageUploader
                folder="collections"
                label="Category Thumbnail (Optional)"
                value={editingCat.imageUrl || ''}
                onChange={(url) => setEditingCat({ ...editingCat, imageUrl: url })}
                previewHeight="h-28"
              />
              <div className="flex flex-wrap gap-4 items-center">
                <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingCat.isActive !== false}
                    onChange={(e) => setEditingCat({ ...editingCat, isActive: e.target.checked })}
                    className="accent-[#C85A32]"
                  />
                  <span>Active in Filters</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingCat.isFeatured !== false}
                    onChange={(e) => setEditingCat({ ...editingCat, isFeatured: e.target.checked })}
                    className="accent-[#C85A32]"
                  />
                  <span>Featured on Homepage</span>
                </label>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-[#C85A32] text-white text-xs font-bold cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Category'}
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {ctxCategories.map((cat) => (
              <div
                key={cat.id}
                className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8] flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-black text-slate-400">#{cat.sortOrder}</span>
                    <h4 className="font-bold text-sm text-[#1E293B] truncate">{cat.name}</h4>
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase ${
                        cat.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {cat.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 truncate mt-0.5">{cat.description || cat.slug}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setEditingCat(cat)}
                    className="p-2 rounded-lg bg-white border border-[#e7e0d8] text-slate-700 cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setCatDeleteTarget(cat)}
                    className="p-2 rounded-lg bg-white border border-rose-200 text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal for Collections / Categories */}
      {(colDeleteTarget || catDeleteTarget) && (
        <div className="fixed inset-0 z-[85] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 border border-rose-200 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">
                  Delete {colDeleteTarget ? 'Collection' : 'Category'}?
                </h3>
                <p className="text-xs text-slate-500">
                  Remove &quot;{colDeleteTarget?.title || catDeleteTarget?.name}&quot;? Products remain intact.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setColDeleteTarget(null);
                  setCatDeleteTarget(null);
                }}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={async () => {
                  setSaving(true);
                  try {
                    if (colDeleteTarget?.id) {
                      const list = await saveCollectionAction({ action: 'delete', id: colDeleteTarget.id });
                      setAllCollections(list);
                      setColDeleteTarget(null);
                    } else if (catDeleteTarget?.id) {
                      await saveCategoryAction({ action: 'delete', id: catDeleteTarget.id });
                      setCatDeleteTarget(null);
                    }
                    await onRefreshSiteBundle();
                    showToast('Deleted successfully.', 'trash-2');
                  } finally {
                    setSaving(false);
                  }
                }}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
