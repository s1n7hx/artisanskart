import React, { useEffect, useMemo, useState } from 'react';
import {
  Hammer,
  RefreshCw,
  Edit2,
  EyeOff,
  Eye,
  Package,
  CheckCircle2,
  Sliders,
  X,
  Save,
  Search,
  AlertCircle,
  CheckSquare,
  Square,
  Plus,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import type { Product } from '../../types';
import {
  AdminMakerFullItem,
  assignMakerProductsApi,
  createAdminMakerApi,
  deleteAdminMakerApi,
  fetchAdminAllProducts,
  fetchAdminMakersFull,
  updateAdminMaker,
} from '../../services/adminApi';
import { ImageUploader } from '../ImageUploader';

interface MakerManagementSectionProps {
  makerEarningPercent: number;
  currencySymbol?: string;
  onUpdateGlobalCommission: (percent: number) => Promise<void>;
  onRefreshAll: () => Promise<void>;
  onRefreshUsers?: () => Promise<any>;
  showToast: (message: string, icon?: string) => void;
}

export const MakerManagementSection: React.FC<MakerManagementSectionProps> = ({
  makerEarningPercent,
  currencySymbol = '₹',
  onUpdateGlobalCommission,
  onRefreshAll,
  onRefreshUsers,
  showToast,
}) => {
  const [makers, setMakers] = useState<AdminMakerFullItem[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  // Global split editor
  const [splitInput, setSplitInput] = useState(makerEarningPercent);
  const [savingSplit, setSavingSplit] = useState(false);

  // Edit Maker modal
  const [editingMaker, setEditingMaker] = useState<AdminMakerFullItem | null>(null);
  const [makerDraft, setMakerDraft] = useState<{
    name: string;
    school: string;
    bio: string;
    avatarUrl: string;
    studioLogoUrl: string;
    phone: string;
    craftSpecialty: string;
    payoutUpi: string;
    isActive: boolean;
    commissionPercent: string;
    hidePhoto: boolean;
    syncExistingProducts: boolean;
  } | null>(null);
  const [savingMaker, setSavingMaker] = useState(false);

  // Assign Products modal
  const [assignMaker, setAssignMaker] = useState<AdminMakerFullItem | null>(null);
  const [selectedProdUuids, setSelectedProdUuids] = useState<string[]>([]);
  const [assignSearch, setAssignSearch] = useState('');
  const [assigning, setAssigning] = useState(false);

  // Add Maker modal
  const [creatingMakerOpen, setCreatingMakerOpen] = useState(false);
  const [newMakerDraft, setNewMakerDraft] = useState({
    name: '',
    email: '',
    school: 'Independent Craft Studio',
    craftSpecialty: 'Handmade Crafts',
    phone: '',
    payoutUpi: '',
    bio: '',
    commissionPercent: '',
    isActive: true,
    hidePhoto: false,
  });
  const [creatingMaker, setCreatingMaker] = useState(false);

  // Delete Maker modal
  const [deletingMaker, setDeletingMaker] = useState<AdminMakerFullItem | null>(null);
  const [isDeletingMaker, setIsDeletingMaker] = useState(false);

  useEffect(() => {
    setSplitInput(makerEarningPercent);
  }, [makerEarningPercent]);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [makersRes, prods] = await Promise.all([
        fetchAdminMakersFull(),
        fetchAdminAllProducts().catch(() => [] as Product[]),
      ]);
      setMakers(makersRes.makers);
      setAllProducts(prods);
    } catch (err: any) {
      setError(err.message || 'Failed to load makers directory.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredMakers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return makers;
    return makers.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.school.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.craftSpecialty.toLowerCase().includes(q)
    );
  }, [makers, search]);

  const openEditMaker = (m: AdminMakerFullItem) => {
    setEditingMaker(m);
    setMakerDraft({
      name: m.name || '',
      school: m.school || '',
      bio: m.bio || '',
      avatarUrl: m.avatarUrl || '',
      studioLogoUrl: m.studioLogoUrl || '',
      phone: m.phone || '',
      craftSpecialty: m.craftSpecialty || 'Handmade Crafts',
      payoutUpi: m.payoutUpi || '',
      isActive: m.isActive !== false,
      commissionPercent: m.commissionPercent != null ? String(m.commissionPercent) : '',
      hidePhoto: Boolean(m.hidePhoto),
      syncExistingProducts: true,
    });
  };

  const handleSaveMaker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMaker || !makerDraft) return;
    setSavingMaker(true);
    try {
      await updateAdminMaker({
        makerId: editingMaker.id,
        name: makerDraft.name.trim(),
        school: makerDraft.school.trim(),
        bio: makerDraft.bio.trim(),
        avatarUrl: makerDraft.avatarUrl.trim(),
        studioLogoUrl: makerDraft.studioLogoUrl.trim(),
        phone: makerDraft.phone.trim(),
        craftSpecialty: makerDraft.craftSpecialty.trim(),
        payoutUpi: makerDraft.payoutUpi.trim(),
        isActive: makerDraft.isActive,
        commissionPercent:
          makerDraft.commissionPercent.trim() === ''
            ? null
            : Math.min(95, Math.max(10, Number(makerDraft.commissionPercent))),
        hidePhoto: makerDraft.hidePhoto,
        syncExistingProducts: makerDraft.syncExistingProducts,
      });
      showToast(`Saved maker profile for ${makerDraft.name} & synced products.`, 'check-circle');
      setEditingMaker(null);
      setMakerDraft(null);
      await Promise.all([loadData(), onRefreshAll(), onRefreshUsers?.()]);
    } catch (err: any) {
      showToast(err.message || 'Failed to update maker profile.', 'alert-circle');
    } finally {
      setSavingMaker(false);
    }
  };

  const handleCreateMaker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMakerDraft.name.trim() || !newMakerDraft.email.trim()) {
      showToast('Maker name and email address are required.', 'alert-circle');
      return;
    }
    setCreatingMaker(true);
    try {
      await createAdminMakerApi({
        name: newMakerDraft.name.trim(),
        email: newMakerDraft.email.trim().toLowerCase(),
        school: newMakerDraft.school.trim() || 'Independent Craft Studio',
        craftSpecialty: newMakerDraft.craftSpecialty.trim() || 'Handmade Crafts',
        phone: newMakerDraft.phone.trim(),
        payoutUpi: newMakerDraft.payoutUpi.trim(),
        bio: newMakerDraft.bio.trim(),
        commissionPercent:
          newMakerDraft.commissionPercent.trim() === ''
            ? null
            : Math.min(95, Math.max(10, Number(newMakerDraft.commissionPercent))),
        isActive: newMakerDraft.isActive,
        hidePhoto: newMakerDraft.hidePhoto,
      });
      showToast(`Added Maker "${newMakerDraft.name.trim()}" to Supabase!`, 'check-circle');
      setCreatingMakerOpen(false);
      setNewMakerDraft({
        name: '',
        email: '',
        school: 'Independent Craft Studio',
        craftSpecialty: 'Handmade Crafts',
        phone: '',
        payoutUpi: '',
        bio: '',
        commissionPercent: '',
        isActive: true,
        hidePhoto: false,
      });
      await Promise.all([loadData(), onRefreshAll(), onRefreshUsers?.()]);
    } catch (err: any) {
      showToast(err.message || 'Failed to create maker.', 'alert-circle');
    } finally {
      setCreatingMaker(false);
    }
  };

  const handleConfirmDeleteMaker = async () => {
    if (!deletingMaker) return;
    setIsDeletingMaker(true);
    try {
      await deleteAdminMakerApi({
        makerId: deletingMaker.id,
        email: deletingMaker.email,
      });
      showToast(`Permanently deleted Maker "${deletingMaker.name}" from Supabase.`, 'trash-2');
      setDeletingMaker(null);
      await Promise.all([loadData(), onRefreshAll(), onRefreshUsers?.()]);
    } catch (err: any) {
      showToast(err.message || 'Failed to delete maker.', 'alert-circle');
    } finally {
      setIsDeletingMaker(false);
    }
  };

  const openAssignModal = (m: AdminMakerFullItem) => {
    setAssignMaker(m);
    setAssignSearch('');
    const ownedUuids = allProducts
      .filter((p) => p.uuid && (p.makerId === m.id || p.maker.toLowerCase() === m.name.toLowerCase()))
      .map((p) => String(p.uuid));
    setSelectedProdUuids(ownedUuids);
  };

  const handleAssignProducts = async () => {
    if (!assignMaker || selectedProdUuids.length === 0) {
      showToast('Select at least one product to assign.', 'alert-circle');
      return;
    }
    setAssigning(true);
    try {
      const count = await assignMakerProductsApi({
        makerId: assignMaker.id,
        makerName: assignMaker.name,
        makerSchool: assignMaker.school,
        productUuids: selectedProdUuids,
      });
      showToast(`Assigned ${count} product(s) to ${assignMaker.name}.`, 'sparkles');
      setAssignMaker(null);
      await Promise.all([loadData(), onRefreshAll()]);
    } catch (err: any) {
      showToast(err.message || 'Failed to assign products.', 'alert-circle');
    } finally {
      setAssigning(false);
    }
  };

  const handleSaveGlobalSplit = async () => {
    setSavingSplit(true);
    try {
      await onUpdateGlobalCommission(splitInput);
      showToast(`Global Maker Payout Split updated to ${splitInput}%!`, 'check-circle');
      await loadData();
    } catch (err: any) {
      showToast(err.message || 'Failed to update commission split.', 'alert-circle');
    } finally {
      setSavingSplit(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Global Commission Policy Panel */}
      <div className="bg-white rounded-3xl p-6 border border-[#e7e0d8] shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-black text-[#1E293B] flex items-center gap-2">
              <Sliders className="w-5 h-5 text-[#C85A32]" />
              Global Maker Revenue Split Policy
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Default share allocated to creators unless overridden individually on a maker profile below.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-black bg-[#FAF9F6] border border-[#e7e0d8] px-3 py-1.5 rounded-xl text-[#C85A32]">
              Maker: {splitInput}% · Platform: {100 - splitInput}%
            </span>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center gap-4 bg-[#FAF9F6] p-4 rounded-2xl border border-[#e7e0d8]">
          <input
            type="range"
            min={30}
            max={95}
            step={1}
            value={splitInput}
            onChange={(e) => setSplitInput(Number(e.target.value))}
            className="flex-1 accent-[#C85A32] cursor-pointer"
          />
          <div className="flex flex-wrap items-center gap-2">
            {[65, 75, 85, 90].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setSplitInput(preset)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  splitInput === preset
                    ? 'bg-[#1E293B] text-white border-[#1E293B]'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-[#C85A32]'
                }`}
              >
                {preset}%
              </button>
            ))}
            <button
              type="button"
              disabled={savingSplit}
              onClick={handleSaveGlobalSplit}
              className="px-4 py-2 rounded-xl bg-[#C85A32] hover:bg-[#b04a25] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingSplit ? 'Saving...' : 'Save Global Split'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Makers Directory */}
      <div className="bg-white rounded-3xl p-6 border border-[#e7e0d8] shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#e7e0d8] pb-4">
          <div>
            <h3 className="text-xl font-black text-[#1E293B] flex items-center gap-2">
              <Hammer className="w-5 h-5 text-[#C85A32]" />
              Makers &amp; Artisan Studios ({makers.length})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Edit studio branding, toggle photo privacy, set per-maker commission rates, and reassign catalog products.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search maker, studio, craft..."
                className="pl-9 pr-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#e7e0d8] text-xs w-52 focus:outline-hidden focus:border-[#C85A32]"
              />
            </div>
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className="p-2 rounded-xl border border-[#e7e0d8] hover:bg-[#FAF9F6] text-slate-600 cursor-pointer"
              title="Refresh makers from Supabase"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => setCreatingMakerOpen(true)}
              className="px-4 py-2 rounded-xl bg-[#C85A32] hover:bg-[#b04a25] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Maker</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading && makers.length === 0 ? (
          <p className="text-xs text-slate-500 py-8 text-center">Loading makers...</p>
        ) : filteredMakers.length === 0 ? (
          <p className="text-xs text-slate-500 py-8 text-center">No makers match your search.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredMakers.map((m) => (
              <div
                key={m.id}
                className="p-5 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8] hover:bg-white hover:border-[#C85A32]/50 transition space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {m.avatarUrl && !m.hidePhoto ? (
                      <img
                        src={m.avatarUrl}
                        alt={m.name}
                        className="w-12 h-12 rounded-2xl object-cover border border-[#e7e0d8] shrink-0"
                      />
                    ) : m.studioLogoUrl ? (
                      <img
                        src={m.studioLogoUrl}
                        alt={m.school}
                        className="w-12 h-12 rounded-2xl object-cover border border-[#e7e0d8] shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-2xl bg-[#1E293B] text-white font-black flex items-center justify-center text-base shrink-0">
                        {m.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-black text-[#1E293B] text-sm truncate">{m.name}</h4>
                        <span
                          className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase ${
                            m.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {m.isActive ? 'Active' : 'Paused'}
                        </span>
                        {m.hidePhoto && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 flex items-center gap-1">
                            <EyeOff className="w-3 h-3" /> Photo Hidden
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 font-semibold truncate">{m.school}</p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {m.craftSpecialty} · {m.email}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs bg-white p-3 rounded-xl border border-[#e7e0d8]">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-slate-400 block">Products</span>
                    <span className="font-black text-[#1E293B]">{m.productsCount}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase text-slate-400 block">Earnings</span>
                    <span className="font-black text-[#C85A32]">
                      {currencySymbol}{Math.round(m.totalEarnings).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase text-slate-400 block">Split Rate</span>
                    <span className="font-black text-emerald-700">
                      {m.effectiveCommissionPercent}%
                      {m.commissionPercent != null ? ' (Custom)' : ''}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => openEditMaker(m)}
                    className="flex-1 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:border-[#C85A32] text-xs font-bold text-slate-800 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5 text-[#C85A32]" />
                    <span>Edit Studio &amp; Sync</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openAssignModal(m)}
                    className="flex-1 px-3 py-2 rounded-xl bg-[#1E293B] hover:bg-[#C85A32] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
                  >
                    <Package className="w-3.5 h-3.5" />
                    <span>Assign Products</span>
                  </button>
                  {m.role === 'maker' && (
                    <button
                      type="button"
                      onClick={() => setDeletingMaker(m)}
                      className="p-2 rounded-xl border border-rose-200 hover:bg-rose-50 text-rose-600 cursor-pointer"
                      title={`Delete maker ${m.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit Maker Modal */}
      {editingMaker && makerDraft && (
        <div
          className="fixed inset-0 z-[80] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !savingMaker) {
              setEditingMaker(null);
              setMakerDraft(null);
            }
          }}
        >
          <form
            onSubmit={handleSaveMaker}
            className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 space-y-4 shadow-2xl border border-[#e7e0d8] max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[#e7e0d8] pb-3">
              <div>
                <span className="text-[10px] font-black uppercase text-[#C85A32]">Maker Studio Editor</span>
                <h3 className="text-lg font-black text-[#1E293B]">{editingMaker.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingMaker(null);
                  setMakerDraft(null);
                }}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Maker Display Name *</label>
                <input
                  type="text"
                  required
                  value={makerDraft.name}
                  onChange={(e) => setMakerDraft({ ...makerDraft, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Studio / Guild Name *</label>
                <input
                  type="text"
                  required
                  value={makerDraft.school}
                  onChange={(e) => setMakerDraft({ ...makerDraft, school: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Craft Specialty</label>
                <input
                  type="text"
                  value={makerDraft.craftSpecialty}
                  onChange={(e) => setMakerDraft({ ...makerDraft, craftSpecialty: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Contact Phone</label>
                <input
                  type="text"
                  value={makerDraft.phone}
                  onChange={(e) => setMakerDraft({ ...makerDraft, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Payout UPI ID</label>
                <input
                  type="text"
                  value={makerDraft.payoutUpi}
                  onChange={(e) => setMakerDraft({ ...makerDraft, payoutUpi: e.target.value })}
                  placeholder="name@upi"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Custom Commission % (blank = {makerEarningPercent}% global)
                </label>
                <input
                  type="number"
                  min={10}
                  max={95}
                  value={makerDraft.commissionPercent}
                  onChange={(e) => setMakerDraft({ ...makerDraft, commissionPercent: e.target.value })}
                  placeholder={`${makerEarningPercent} (Default)`}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
            </div>

            <div className="text-xs">
              <label className="block font-bold text-slate-700 mb-1">Maker Story &amp; Studio Bio</label>
              <textarea
                rows={3}
                value={makerDraft.bio}
                onChange={(e) => setMakerDraft({ ...makerDraft, bio: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <ImageUploader
                label="Maker Portrait / Avatar"
                value={makerDraft.avatarUrl}
                onChange={(url) => setMakerDraft({ ...makerDraft, avatarUrl: url })}
                folder="makers"
                helperText="Shown publicly unless Hide Photo is enabled."
              />
              <ImageUploader
                label="Studio Logo (Fallback when photo hidden)"
                value={makerDraft.studioLogoUrl}
                onChange={(url) => setMakerDraft({ ...makerDraft, studioLogoUrl: url })}
                folder="makers"
                helperText="Displayed on public Maker Storefront when maker hides portrait."
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-1">
              <label className="flex items-center gap-2 p-3 rounded-xl bg-[#FAF9F6] border border-[#e7e0d8] cursor-pointer">
                <input
                  type="checkbox"
                  checked={makerDraft.hidePhoto}
                  onChange={(e) => setMakerDraft({ ...makerDraft, hidePhoto: e.target.checked })}
                  className="accent-[#C85A32]"
                />
                <span className="font-bold text-slate-800 flex items-center gap-1">
                  {makerDraft.hidePhoto ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  Hide Personal Photo
                </span>
              </label>

              <label className="flex items-center gap-2 p-3 rounded-xl bg-[#FAF9F6] border border-[#e7e0d8] cursor-pointer">
                <input
                  type="checkbox"
                  checked={makerDraft.isActive}
                  onChange={(e) => setMakerDraft({ ...makerDraft, isActive: e.target.checked })}
                  className="accent-emerald-600"
                />
                <span className="font-bold text-slate-800">Active Maker Studio</span>
              </label>

              <label className="flex items-center gap-2 p-3 rounded-xl bg-[#FAF9F6] border border-[#e7e0d8] cursor-pointer">
                <input
                  type="checkbox"
                  checked={makerDraft.syncExistingProducts}
                  onChange={(e) => setMakerDraft({ ...makerDraft, syncExistingProducts: e.target.checked })}
                  className="accent-[#C85A32]"
                />
                <span className="font-bold text-slate-800">Sync Assigned Products</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#e7e0d8]">
              <button
                type="button"
                onClick={() => {
                  setEditingMaker(null);
                  setMakerDraft(null);
                }}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingMaker}
                className="px-5 py-2 rounded-xl bg-[#C85A32] hover:bg-[#b04a25] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{savingMaker ? 'Saving & Syncing...' : 'Save Maker & Sync Storefront'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Assign Products Modal */}
      {assignMaker && (
        <div
          className="fixed inset-0 z-[80] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !assigning) setAssignMaker(null);
          }}
        >
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 space-y-4 shadow-2xl border border-[#e7e0d8] max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-[#e7e0d8] pb-3">
              <div>
                <span className="text-[10px] font-black uppercase text-[#C85A32]">Reassign Catalog Ownership</span>
                <h3 className="text-lg font-black text-[#1E293B]">Assign Products to {assignMaker.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setAssignMaker(null)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <input
              type="text"
              value={assignSearch}
              onChange={(e) => setAssignSearch(e.target.value)}
              placeholder="Filter products by title or current maker..."
              className="w-full px-3.5 py-2 rounded-xl bg-[#FAF9F6] border border-[#e7e0d8] text-xs"
            />

            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {allProducts
                .filter((p) => Boolean(p.uuid))
                .filter((p) => {
                  const q = assignSearch.trim().toLowerCase();
                  if (!q) return true;
                  return p.title.toLowerCase().includes(q) || p.maker.toLowerCase().includes(q);
                })
                .map((p) => {
                  const uuid = String(p.uuid);
                  const checked = selectedProdUuids.includes(uuid);
                  return (
                    <button
                      key={uuid}
                      type="button"
                      onClick={() =>
                        setSelectedProdUuids((prev) =>
                          checked ? prev.filter((x) => x !== uuid) : [...prev, uuid]
                        )
                      }
                      className={`w-full p-3 rounded-xl border text-left flex items-center gap-3 transition cursor-pointer text-xs ${
                        checked
                          ? 'bg-orange-50 border-[#C85A32]'
                          : 'bg-[#FAF9F6] border-[#e7e0d8] hover:bg-white'
                      }`}
                    >
                      {checked ? (
                        <CheckSquare className="w-4 h-4 text-[#C85A32] shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                      <img src={p.image} alt={p.title} className="w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-[#1E293B] truncate">{p.title}</p>
                        <p className="text-[11px] text-slate-500 truncate">
                          Current: {p.maker} · {currencySymbol}{p.price}
                        </p>
                      </div>
                    </button>
                  );
                })}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-[#e7e0d8]">
              <span className="text-xs font-bold text-slate-600">{selectedProdUuids.length} product(s) selected</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAssignMaker(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={assigning || selectedProdUuids.length === 0}
                  onClick={handleAssignProducts}
                  className="px-5 py-2 rounded-xl bg-[#C85A32] hover:bg-[#b04a25] text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  {assigning ? 'Assigning...' : 'Confirm Assignment'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add New Maker Modal */}
      {creatingMakerOpen && (
        <div
          className="fixed inset-0 z-[85] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !creatingMaker) setCreatingMakerOpen(false);
          }}
        >
          <form
            onSubmit={handleCreateMaker}
            className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 space-y-4 shadow-2xl border border-[#e7e0d8] max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[#e7e0d8] pb-3">
              <div>
                <span className="text-[10px] font-black uppercase text-[#C85A32]">Register Artisan Studio</span>
                <h3 className="text-lg font-black text-[#1E293B]">Add New Maker to Supabase</h3>
              </div>
              <button
                type="button"
                disabled={creatingMaker}
                onClick={() => setCreatingMakerOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Maker Display Name *</label>
                <input
                  type="text"
                  required
                  value={newMakerDraft.name}
                  onChange={(e) => setNewMakerDraft({ ...newMakerDraft, name: e.target.value })}
                  placeholder="e.g. Riya Sharma"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Maker Email Address *</label>
                <input
                  type="email"
                  required
                  value={newMakerDraft.email}
                  onChange={(e) => setNewMakerDraft({ ...newMakerDraft, email: e.target.value })}
                  placeholder="maker@gmail.com"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Studio / Craft Hub</label>
                <input
                  type="text"
                  value={newMakerDraft.school}
                  onChange={(e) => setNewMakerDraft({ ...newMakerDraft, school: e.target.value })}
                  placeholder="Independent Craft Studio"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Craft Specialty</label>
                <input
                  type="text"
                  value={newMakerDraft.craftSpecialty}
                  onChange={(e) => setNewMakerDraft({ ...newMakerDraft, craftSpecialty: e.target.value })}
                  placeholder="e.g. Crochet, Clay Crafts"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Phone (Optional)</label>
                <input
                  type="text"
                  value={newMakerDraft.phone}
                  onChange={(e) => setNewMakerDraft({ ...newMakerDraft, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Payout UPI (Optional)</label>
                <input
                  type="text"
                  value={newMakerDraft.payoutUpi}
                  onChange={(e) => setNewMakerDraft({ ...newMakerDraft, payoutUpi: e.target.value })}
                  placeholder="name@upi"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono"
                />
              </div>
            </div>

            <div className="text-xs">
              <label className="block font-bold text-slate-700 mb-1">Studio Bio (Optional)</label>
              <textarea
                rows={2}
                value={newMakerDraft.bio}
                onChange={(e) => setNewMakerDraft({ ...newMakerDraft, bio: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="flex items-center gap-2 p-3 rounded-xl bg-[#FAF9F6] border border-[#e7e0d8] cursor-pointer">
                <input
                  type="checkbox"
                  checked={newMakerDraft.isActive}
                  onChange={(e) => setNewMakerDraft({ ...newMakerDraft, isActive: e.target.checked })}
                  className="accent-emerald-600"
                />
                <span className="font-bold text-slate-800">Active &amp; Approved Immediately</span>
              </label>
              <label className="flex items-center gap-2 p-3 rounded-xl bg-[#FAF9F6] border border-[#e7e0d8] cursor-pointer">
                <input
                  type="checkbox"
                  checked={newMakerDraft.hidePhoto}
                  onChange={(e) => setNewMakerDraft({ ...newMakerDraft, hidePhoto: e.target.checked })}
                  className="accent-[#C85A32]"
                />
                <span className="font-bold text-slate-800">Hide Personal Photo Publicly</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#e7e0d8]">
              <button
                type="button"
                disabled={creatingMaker}
                onClick={() => setCreatingMakerOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creatingMaker}
                className="px-5 py-2 rounded-xl bg-[#C85A32] hover:bg-[#b04a25] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{creatingMaker ? 'Saving Maker...' : 'Save Maker to Supabase'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Maker Confirmation Modal */}
      {deletingMaker && (
        <div
          className="fixed inset-0 z-[85] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isDeletingMaker) setDeletingMaker(null);
          }}
        >
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 border border-rose-200 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">Delete Maker Account</h3>
                <p className="text-xs text-slate-500">
                  Remove <strong>{deletingMaker.name}</strong> ({deletingMaker.email}) permanently from Supabase? Past orders remain archived and assigned products will be unlinked.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isDeletingMaker}
                onClick={() => setDeletingMaker(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeletingMaker}
                onClick={handleConfirmDeleteMaker}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {isDeletingMaker ? 'Deleting...' : 'Delete Maker'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
