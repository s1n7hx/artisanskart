import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  Star,
  RefreshCw,
  CheckSquare,
  Square,
  X,
  AlertTriangle,
  Save,
  Package,
} from 'lucide-react';
import type { CategoryItem, CollectionItem, Product } from '../../types';
import { slugify } from '../../types';
import type { UserProfile } from '../../services/supabase';
import {
  AdminMakerFullItem,
  bulkUpdateAdminProducts,
  fetchAdminAllProducts,
  fetchAdminMakersFull,
} from '../../services/adminApi';
import { MultiImageUploader } from '../MultiImageUploader';

interface ProductCatalogSectionProps {
  products: Product[];
  categories: CategoryItem[];
  collections: CollectionItem[];
  makersFallback: UserProfile[];
  currencySymbol?: string;
  onAddProduct: (product: Product) => Promise<boolean>;
  onUpdateProduct: (product: Product) => Promise<boolean>;
  onDeleteProduct: (id: number | string) => Promise<void>;
  onRefreshAll: (includeHidden?: boolean) => Promise<void>;
  showToast: (message: string, icon?: string) => void;
}

export const ProductCatalogSection: React.FC<ProductCatalogSectionProps> = ({
  products: contextProducts,
  categories,
  collections,
  makersFallback,
  currencySymbol = '₹',
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onRefreshAll,
  showToast,
}) => {
  const [adminProducts, setAdminProducts] = useState<Product[]>(contextProducts);
  const [makers, setMakers] = useState<AdminMakerFullItem[]>([]);
  const [staffAccounts, setStaffAccounts] = useState<AdminMakerFullItem[]>([]);
  const [loading, setLoading] = useState(false);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [makerFilter, setMakerFilter] = useState('all');
  const [visibilityFilter, setVisibilityFilter] = useState<'all' | 'published' | 'hidden'>('all');

  const [selectedUuids, setSelectedUuids] = useState<string[]>([]);
  const [bulkMakerId, setBulkMakerId] = useState('');
  const [bulkLoading, setBulkLoading] = useState(false);

  // Form Modal / Drawer State (Create or Edit)
  const [formMode, setFormMode] = useState<'create' | 'edit' | null>(null);
  const [draft, setDraft] = useState<Partial<Product>>({});
  const [customCategory, setCustomCategory] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // In-app delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState<{ mode: 'single' | 'bulk'; product?: Product } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadFullCatalog = async () => {
    setLoading(true);
    try {
      const [allProds, makersRes] = await Promise.all([
        fetchAdminAllProducts().catch(() => contextProducts),
        fetchAdminMakersFull().catch(() => ({ makers: [], staffAccounts: [], globalCommissionPercent: 65 })),
      ]);
      setAdminProducts(allProds.length > 0 ? allProds : contextProducts);

      const fallbackMapped: AdminMakerFullItem[] = makersFallback.map((m) => ({
        id: m.id,
        email: m.email,
        name: m.full_name || m.name || m.email,
        role: m.role,
        school: m.school || 'Independent Craft Studio',
        bio: m.bio || '',
        avatarUrl: m.avatar_url || '',
        studioLogoUrl: m.studioLogoUrl || '',
        phone: '',
        craftSpecialty: m.craftSpecialty || 'Handmade Crafts',
        payoutUpi: m.payout_upi || '',
        isActive: m.isActive !== false,
        commissionPercent: null,
        effectiveCommissionPercent: makersRes.globalCommissionPercent || 65,
        hidePhoto: Boolean(m.hidePhoto),
        productsCount: 0,
        ordersCount: 0,
        totalEarnings: 0,
      }));

      // Combine makers-full response with fallback so newly created/pre-authorized makers always appear
      const combinedMakers = [...makersRes.makers];
      const seenEmails = new Set(combinedMakers.map((m) => (m.email || '').trim().toLowerCase()).filter(Boolean));
      const seenIds = new Set(combinedMakers.map((m) => String(m.id)));
      for (const fb of fallbackMapped) {
        const emailLower = (fb.email || '').trim().toLowerCase();
        if (!seenIds.has(String(fb.id)) && (!emailLower || !seenEmails.has(emailLower))) {
          combinedMakers.push(fb);
          seenIds.add(String(fb.id));
          if (emailLower) seenEmails.add(emailLower);
        }
      }
      combinedMakers.sort((a, b) => a.name.localeCompare(b.name));
      setMakers(combinedMakers);
      setStaffAccounts(makersRes.staffAccounts || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFullCatalog();
  }, [contextProducts, makersFallback]);

  const categoryOptions = useMemo(() => {
    const names = new Set<string>(categories.map((c) => c.name));
    adminProducts.forEach((p) => {
      if (p.category) names.add(p.category);
    });
    return Array.from(names).sort();
  }, [categories, adminProducts]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return adminProducts.filter((p) => {
      const isPub = p.isPublished !== false && p.visibility !== 'hidden';
      if (visibilityFilter === 'published' && !isPub) return false;
      if (visibilityFilter === 'hidden' && isPub) return false;
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (makerFilter !== 'all') {
        if (makerFilter === '__unassigned__' && p.makerId) return false;
        if (makerFilter !== '__unassigned__' && p.makerId !== makerFilter && p.maker !== makerFilter) return false;
      }
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        (p.maker || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q) ||
        (p.slug || '').toLowerCase().includes(q)
      );
    });
  }, [adminProducts, search, categoryFilter, makerFilter, visibilityFilter]);

  const openCreateForm = () => {
    loadFullCatalog();
    setFormMode('create');
    setCustomCategory('');
    setDraft({
      id: Date.now(),
      title: '',
      slug: '',
      category: categoryOptions[0] || 'Clay Crafts',
      subcategory: '',
      price: 349,
      originalPrice: undefined,
      inStockCount: 15,
      stock: 'In Stock • Made on Demand',
      isMadeToOrder: true,
      prepTimeDays: 3,
      featured: false,
      visibility: 'published',
      isPublished: true,
      makerId: '',
      maker: '',
      school: 'Independent Craft Studio',
      cls: 'Artisan Series',
      description: '',
      materials: '',
      dimensions: '',
      careInstructions: '',
      collectionIds: [],
      seoTitle: '',
      seoDescription: '',
      image: '',
      images: [],
    });
  };

  const openEditForm = (p: Product) => {
    loadFullCatalog();
    setFormMode('edit');
    setCustomCategory('');
    setDraft({
      ...p,
      collectionIds: p.collectionIds || [],
      visibility: p.visibility || (p.isPublished === false ? 'hidden' : 'published'),
      isPublished: p.isPublished !== false && p.visibility !== 'hidden',
      inStockCount: p.inStockCount ?? 15,
      isMadeToOrder: p.isMadeToOrder !== false,
    });
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    const effectiveCategory =
      draft.category === '__custom__' ? customCategory.trim() || 'Other Crafts' : (draft.category || 'Clay Crafts');
    const images = draft.images && draft.images.length > 0 ? draft.images : draft.image ? [draft.image] : [];
    if (!draft.title?.trim()) {
      showToast('Product title is required.', 'alert-circle');
      return;
    }
    if (images.length === 0) {
      showToast('Please upload or select at least 1 product photograph.', 'alert-circle');
      return;
    }

    const primaryImage = draft.image && images.includes(draft.image) ? draft.image : images[0];
    const isPub = draft.visibility !== 'hidden' && draft.isPublished !== false;

    const payload: Product = {
      ...(draft as Product),
      id: Number(draft.id || Date.now()),
      title: draft.title.trim(),
      slug: (draft.slug || '').trim() || `${slugify(draft.title)}-${draft.id || Date.now()}`,
      category: effectiveCategory,
      subcategory: (draft.subcategory || '').trim(),
      price: Number(draft.price || 0),
      originalPrice: draft.originalPrice ? Number(draft.originalPrice) : undefined,
      inStockCount: Number(draft.inStockCount ?? 15),
      isMadeToOrder: Boolean(draft.isMadeToOrder),
      prepTimeDays: Number(draft.prepTimeDays || 3),
      featured: Boolean(draft.featured),
      visibility: isPub ? 'published' : 'hidden',
      isPublished: isPub,
      makerId: draft.makerId ?? '',
      maker: (draft.maker || '').trim() || 'Independent Maker',
      school: (draft.school || '').trim() || 'Independent Craft Studio',
      cls: draft.cls || 'Artisan Series',
      stock: isPub
        ? (draft.isMadeToOrder ? 'In Stock • Made on Demand' : `In Stock (${draft.inStockCount ?? 15} left)`)
        : 'Hidden Draft',
      image: primaryImage,
      images,
      collectionIds: Array.isArray(draft.collectionIds) ? draft.collectionIds : [],
      seoTitle: (draft.seoTitle || '').trim(),
      seoDescription: (draft.seoDescription || '').trim(),
      source: 'custom',
    };

    setIsSaving(true);
    try {
      const ok =
        formMode === 'create' ? await onAddProduct(payload) : await onUpdateProduct(payload);
      if (ok) {
        showToast(
          formMode === 'create'
            ? `Created "${payload.title}" in live catalog!`
            : `Updated "${payload.title}" & synced storefront!`,
          'check-circle-2'
        );
        setFormMode(null);
        await onRefreshAll(true);
        await loadFullCatalog();
      }
    } finally {
      setIsSaving(false);
    }
  };

  const allAssignableMakers = useMemo(() => [...makers, ...staffAccounts], [makers, staffAccounts]);

  const handleBulkAction = async (action: 'publish' | 'hide' | 'assign_maker') => {
    if (selectedUuids.length === 0) return;
    if (action === 'assign_maker' && !bulkMakerId) {
      showToast('Select a maker for bulk assignment.', 'alert-circle');
      return;
    }
    const targetMaker = allAssignableMakers.find((m) => m.id === bulkMakerId);
    setBulkLoading(true);
    try {
      await bulkUpdateAdminProducts({
        action,
        productUuids: selectedUuids,
        makerId: bulkMakerId,
        makerName: targetMaker?.name,
        makerSchool: targetMaker?.school,
      });
      showToast(`Bulk action (${action}) completed for ${selectedUuids.length} items.`, 'sparkles');
      setSelectedUuids([]);
      await onRefreshAll(true);
      await loadFullCatalog();
    } catch (err: any) {
      showToast(err.message || 'Bulk action failed.', 'alert-circle');
    } finally {
      setBulkLoading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.mode === 'single' && deleteTarget.product) {
        await onDeleteProduct(deleteTarget.product.uuid || deleteTarget.product.id);
      } else if (deleteTarget.mode === 'bulk' && selectedUuids.length > 0) {
        await bulkUpdateAdminProducts({ action: 'delete', productUuids: selectedUuids });
        setSelectedUuids([]);
      }
      await onRefreshAll(true);
      await loadFullCatalog();
      showToast('Selected product(s) removed from catalog.', 'trash-2');
      setDeleteTarget(null);
    } catch (err: any) {
      showToast(err.message || 'Delete failed.', 'alert-circle');
    } finally {
      setDeleting(false);
    }
  };

  const toggleSelectAllVisible = () => {
    const visibleIds = filteredProducts.map((p) => String(p.uuid || p.id)).filter(Boolean);
    const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedUuids.includes(id));
    if (allSelected) {
      setSelectedUuids((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedUuids((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  return (
    <div className="bg-white rounded-3xl p-6 md:p-8 border border-[#e7e0d8] shadow-xs space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#e7e0d8]">
        <div>
          <h2 className="text-xl font-black text-[#1E293B]">Product Catalog Manager</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Full lifecycle control: pricing, stock, maker attribution, collections, SEO metadata, visibility &amp; bulk operations.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadFullCatalog}
            disabled={loading}
            className="p-2.5 rounded-xl border border-[#e7e0d8] hover:bg-[#FAF9F6] text-slate-600 cursor-pointer"
            title="Reload full catalog"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={openCreateForm}
            className="bg-[#C85A32] hover:bg-[#b04a25] text-white text-xs font-bold px-5 py-2.5 rounded-full flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Product</span>
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, slug, maker..."
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#e7e0d8] bg-[#FAF9F6] focus:bg-white text-xs focus:outline-hidden focus:border-[#C85A32]"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2.5 rounded-xl border border-[#e7e0d8] bg-[#FAF9F6] text-xs font-semibold text-slate-700"
        >
          <option value="all">All Categories</option>
          {categoryOptions.map((cat) => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
        <select
          value={makerFilter}
          onChange={(e) => setMakerFilter(e.target.value)}
          className="px-3 py-2.5 rounded-xl border border-[#e7e0d8] bg-[#FAF9F6] text-xs font-semibold text-slate-700"
        >
          <option value="all">All Makers ({makers.length})</option>
          <option value="__unassigned__">Unassigned / No Maker ID</option>
          {makers.map((m) => (
            <option key={m.id} value={m.id}>{m.name} ({m.school})</option>
          ))}
        </select>
        <select
          value={visibilityFilter}
          onChange={(e) => setVisibilityFilter(e.target.value as any)}
          className="px-3 py-2.5 rounded-xl border border-[#e7e0d8] bg-[#FAF9F6] text-xs font-semibold text-slate-700"
        >
          <option value="all">All Statuses ({adminProducts.length})</option>
          <option value="published">Published Only</option>
          <option value="hidden">Hidden / Draft Only</option>
        </select>
      </div>

      {/* Bulk Action Bar */}
      {selectedUuids.length > 0 && (
        <div className="p-4 rounded-2xl bg-[#1E293B] text-white flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-bold">
            {selectedUuids.length} craft{selectedUuids.length === 1 ? '' : 's'} selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={bulkLoading}
              onClick={() => handleBulkAction('publish')}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-xs font-bold cursor-pointer"
            >
              Publish
            </button>
            <button
              type="button"
              disabled={bulkLoading}
              onClick={() => handleBulkAction('hide')}
              className="px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-bold cursor-pointer"
            >
              Hide
            </button>
            <div className="flex items-center gap-1.5">
              <select
                value={bulkMakerId}
                onChange={(e) => setBulkMakerId(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-600 text-xs text-white"
              >
                <option value="">Assign Maker...</option>
                {makers.length > 0 && (
                  <optgroup label={`Approved Makers (${makers.length})`}>
                    {makers.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.school})
                      </option>
                    ))}
                  </optgroup>
                )}
                {staffAccounts.length > 0 && (
                  <optgroup label="Platform Admins (Optional)">
                    {staffAccounts.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.role === 'master_admin' ? 'Master Admin' : 'Admin'})
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
              <button
                type="button"
                disabled={bulkLoading || !bulkMakerId}
                onClick={() => handleBulkAction('assign_maker')}
                className="px-3 py-1.5 rounded-lg bg-[#C85A32] hover:bg-[#b04a25] disabled:opacity-40 text-xs font-bold cursor-pointer"
              >
                Apply Maker
              </button>
            </div>
            <button
              type="button"
              disabled={bulkLoading}
              onClick={() => setDeleteTarget({ mode: 'bulk' })}
              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-xs font-bold cursor-pointer"
            >
              Delete
            </button>
          </div>
        </div>
      )}

      {/* Create / Edit Full Product Form */}
      {formMode && (
        <form
          onSubmit={handleSaveForm}
          className="p-6 rounded-3xl bg-[#FAF9F6] border-2 border-[#C85A32]/30 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-[#e7e0d8] pb-3">
            <h3 className="text-base font-black text-[#1E293B]">
              {formMode === 'create' ? 'Create New Product Listing' : `Edit Product: ${draft.title}`}
            </h3>
            <button
              type="button"
              onClick={() => setFormMode(null)}
              className="text-xs font-bold text-slate-500 hover:text-slate-900 cursor-pointer flex items-center gap-1"
            >
              <X className="w-4 h-4" /> Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Product Title *</label>
              <input
                type="text"
                required
                value={draft.title || ''}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">URL Slug</label>
              <input
                type="text"
                value={draft.slug || ''}
                onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
                placeholder="auto-generated-slug"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Category *</label>
              <select
                value={draft.category || ''}
                onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold"
              >
                {categoryOptions.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
                <option value="__custom__">+ Custom Category</option>
              </select>
              {draft.category === '__custom__' && (
                <input
                  type="text"
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  placeholder="Enter custom category"
                  className="mt-2 w-full px-3 py-2 rounded-xl border border-[#C85A32] bg-white text-xs"
                />
              )}
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Subcategory</label>
              <input
                type="text"
                value={draft.subcategory || ''}
                onChange={(e) => setDraft({ ...draft, subcategory: e.target.value })}
                placeholder="e.g. Floral Bouquets"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Selling Price ({currencySymbol}) *</label>
              <input
                type="number"
                min={1}
                required
                value={draft.price ?? 0}
                onChange={(e) => setDraft({ ...draft, price: Number(e.target.value) })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-black text-[#C85A32]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Original MRP ({currencySymbol})</label>
              <input
                type="number"
                min={0}
                value={draft.originalPrice ?? ''}
                onChange={(e) =>
                  setDraft({ ...draft, originalPrice: e.target.value ? Number(e.target.value) : undefined })
                }
                placeholder="Optional compare-at"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-xs"
              />
            </div>
          </div>

          {/* Maker Assignment */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-2xl bg-white border border-[#e7e0d8]">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Assign Maker Account</label>
              <select
                value={allAssignableMakers.some((m) => m.id === draft.makerId) ? draft.makerId || '' : ''}
                onChange={(e) => {
                  const val = e.target.value;
                  if (!val) {
                    setDraft({
                      ...draft,
                      makerId: '',
                      maker: draft.maker && allAssignableMakers.some((m) => m.name === draft.maker) ? 'ArtisansKart Studio' : draft.maker,
                      school: 'Independent Craft Studio',
                    });
                    return;
                  }
                  const match = allAssignableMakers.find((m) => m.id === val || m.email === val);
                  setDraft({
                    ...draft,
                    makerId: val,
                    maker: match ? match.name : draft.maker,
                    school: match ? match.school : draft.school,
                  });
                }}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold"
              >
                <option value="">-- Unassigned (ArtisansKart Studio) --</option>
                {makers.length > 0 && (
                  <optgroup label={`Approved Makers (${makers.length})`}>
                    {makers.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.school}){m.isActive === false ? ' [Paused]' : ''}
                      </option>
                    ))}
                  </optgroup>
                )}
                {staffAccounts.length > 0 && (
                  <optgroup label="Platform Admins (Optional)">
                    {staffAccounts.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.role === 'master_admin' ? 'Master Admin' : 'Admin'})
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
              {makers.length === 0 && (
                <p className="text-[11px] text-amber-700 mt-1">
                  No maker accounts found yet. Add a maker in Makers &amp; Studios or Admin &amp; Permissions.
                </p>
              )}
              {draft.makerId && !allAssignableMakers.some((m) => m.id === draft.makerId) && (
                <p className="text-[11px] text-amber-700 mt-1">
                  Previously assigned maker was removed. Select an active maker above to re-link.
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Public Maker Name *</label>
              <input
                type="text"
                required
                value={draft.maker || ''}
                onChange={(e) => setDraft({ ...draft, maker: e.target.value })}
                placeholder="Maker / Creator display name"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Studio / Craft Hub</label>
              <input
                type="text"
                value={draft.school || ''}
                onChange={(e) => setDraft({ ...draft, school: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-xs"
              />
            </div>
          </div>

          {/* Inventory & Flags */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 items-end">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Stock Qty</label>
              <input
                type="number"
                min={0}
                value={draft.inStockCount ?? 15}
                onChange={(e) => setDraft({ ...draft, inStockCount: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Prep Days</label>
              <input
                type="number"
                min={1}
                max={30}
                value={draft.prepTimeDays ?? 3}
                onChange={(e) => setDraft({ ...draft, prepTimeDays: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Visibility</label>
              <select
                value={draft.visibility === 'hidden' || draft.isPublished === false ? 'hidden' : 'published'}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    visibility: e.target.value as 'published' | 'hidden',
                    isPublished: e.target.value === 'published',
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold"
              >
                <option value="published">Published (Live)</option>
                <option value="hidden">Hidden (Draft)</option>
              </select>
            </div>
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 bg-white p-2.5 rounded-xl border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(draft.featured)}
                onChange={(e) => setDraft({ ...draft, featured: e.target.checked })}
                className="accent-[#C85A32]"
              />
              <span>Featured Craft</span>
            </label>
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 bg-white p-2.5 rounded-xl border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.isMadeToOrder !== false}
                onChange={(e) => setDraft({ ...draft, isMadeToOrder: e.target.checked })}
                className="accent-[#C85A32]"
              />
              <span>Made to Order</span>
            </label>
          </div>

          {/* Collection Membership */}
          {collections.length > 0 && (
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">Assigned Collections</label>
              <div className="flex flex-wrap gap-2">
                {collections.map((col) => {
                  const colId = col.id || col.slug || col.title;
                  const checked = (draft.collectionIds || []).includes(colId);
                  return (
                    <label
                      key={colId}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer flex items-center gap-1.5 ${
                        checked
                          ? 'bg-[#C85A32]/10 border-[#C85A32] text-[#C85A32]'
                          : 'bg-white border-slate-200 text-slate-600'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          const prev = draft.collectionIds || [];
                          setDraft({
                            ...draft,
                            collectionIds: e.target.checked
                              ? [...prev, colId]
                              : prev.filter((id) => id !== colId),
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
          )}

          {/* Description & Craft Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
              <textarea
                rows={3}
                value={draft.description || ''}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs leading-relaxed"
              />
            </div>
            <div className="grid grid-cols-1 gap-3">
              <input
                type="text"
                value={draft.materials || ''}
                onChange={(e) => setDraft({ ...draft, materials: e.target.value })}
                placeholder="Materials (e.g. Cotton Yarn, Natural Terracotta Clay)"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs"
              />
              <input
                type="text"
                value={draft.seoTitle || ''}
                onChange={(e) => setDraft({ ...draft, seoTitle: e.target.value })}
                placeholder="Optional SEO Title override"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs"
              />
              <input
                type="text"
                value={draft.seoDescription || ''}
                onChange={(e) => setDraft({ ...draft, seoDescription: e.target.value })}
                placeholder="Optional SEO Meta Description"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs"
              />
            </div>
          </div>

          {/* Multi Image Uploader */}
          <MultiImageUploader
            folder="products"
            images={draft.images || (draft.image ? [draft.image] : [])}
            primaryImage={draft.image || ''}
            onChange={(imgs, primary) => setDraft({ ...draft, images: imgs, image: primary || imgs[0] || '' })}
            label="Product Photographs (Upload, Crop, or Select from Media Library)"
          />

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormMode(null)}
              className="px-5 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-6 py-2.5 rounded-xl bg-[#C85A32] hover:bg-[#b04a25] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'Saving to Supabase...' : 'Save Product'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Products Table */}
      <div className="overflow-x-auto border border-[#e7e0d8] rounded-2xl">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#FAF9F6] text-slate-500 font-extrabold uppercase tracking-wider border-b border-[#e7e0d8]">
            <tr>
              <th className="py-3 px-3 w-10">
                <button
                  type="button"
                  onClick={toggleSelectAllVisible}
                  className="text-slate-500 hover:text-[#1E293B] cursor-pointer"
                  title="Select all visible"
                >
                  {filteredProducts.length > 0 &&
                  filteredProducts.every((p) => selectedUuids.includes(String(p.uuid || p.id))) ? (
                    <CheckSquare className="w-4 h-4 text-[#C85A32]" />
                  ) : (
                    <Square className="w-4 h-4" />
                  )}
                </button>
              </th>
              <th className="py-3 px-3">Craft Item</th>
              <th className="py-3 px-3">Category</th>
              <th className="py-3 px-3">Price</th>
              <th className="py-3 px-3">Maker &amp; Studio</th>
              <th className="py-3 px-3">Status</th>
              <th className="py-3 px-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e7e0d8]">
            {filteredProducts.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-slate-500">
                  <Package className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  No products match the selected filters.
                </td>
              </tr>
            ) : (
              filteredProducts.map((p) => {
                const rowKey = String(p.uuid || p.id);
                const checked = selectedUuids.includes(rowKey);
                const isPub = p.isPublished !== false && p.visibility !== 'hidden';
                return (
                  <tr key={rowKey} className="hover:bg-[#FAF9F6]/70 transition">
                    <td className="py-3 px-3">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedUuids((prev) =>
                            prev.includes(rowKey) ? prev.filter((id) => id !== rowKey) : [...prev, rowKey]
                          )
                        }
                        className="text-slate-500 hover:text-[#1E293B] cursor-pointer"
                      >
                        {checked ? <CheckSquare className="w-4 h-4 text-[#C85A32]" /> : <Square className="w-4 h-4" />}
                      </button>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={p.image}
                          alt={p.title}
                          className="w-11 h-11 rounded-xl object-cover border border-slate-200 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="font-bold text-[#1E293B] truncate max-w-[200px]">{p.title}</p>
                            {p.featured && (
                              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400 shrink-0" />
                            )}
                          </div>
                          <p className="text-[11px] text-slate-400">
                            Stock: {p.inStockCount ?? 15} · {p.isMadeToOrder !== false ? 'Made to order' : 'Ready stock'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-700">{p.category}</td>
                    <td className="py-3 px-3">
                      <span className="font-black text-[#C85A32] text-sm">{currencySymbol}{p.price}</span>
                      {p.originalPrice && p.originalPrice > p.price && (
                        <span className="block text-[10px] text-slate-400 line-through">
                          {currencySymbol}{p.originalPrice}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <p className="font-bold text-slate-800">{p.maker || 'Unassigned'}</p>
                      <p className="text-[11px] text-slate-400 truncate max-w-[160px]">{p.school}</p>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                          isPub
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {isPub ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                        {isPub ? 'Published' : 'Hidden'}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditForm(p)}
                          className="p-2 rounded-lg border border-[#e7e0d8] hover:bg-white text-slate-700 cursor-pointer"
                          title="Edit full product"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ mode: 'single', product: p })}
                          className="p-2 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600 cursor-pointer"
                          title="Delete product"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* In-App Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-[85] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deleting) setDeleteTarget(null);
          }}
        >
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 border border-rose-200 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">Confirm Product Deletion</h3>
                <p className="text-xs text-slate-500">
                  {deleteTarget.mode === 'bulk'
                    ? `Delete ${selectedUuids.length} selected products from Supabase?`
                    : `Permanently delete "${deleteTarget.product?.title}"?`}
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
