import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FolderOpen,
  Upload,
  Search,
  RefreshCw,
  Trash2,
  Copy,
  Check,
  Edit2,
  AlertTriangle,
  X,
} from 'lucide-react';
import type { MediaAssetItem } from '../../types';
import {
  deleteMediaAssetApi,
  fetchMediaAssetsApi,
  updateMediaAssetApi,
} from '../../services/adminApi';
import { processAndUploadImage } from '../../services/supabase';

interface MediaLibrarySectionProps {
  showToast: (message: string, icon?: string) => void;
}

const FOLDERS = ['all', 'products', 'collections', 'banners', 'makers', 'branding', 'general'];

export const MediaLibrarySection: React.FC<MediaLibrarySectionProps> = ({ showToast }) => {
  const [assets, setAssets] = useState<MediaAssetItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [folder, setFolder] = useState('all');
  const [uploadFolder, setUploadFolder] = useState('general');
  const [search, setSearch] = useState('');
  const [uploading, setUploading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingAlt, setEditingAlt] = useState<{ id: string; altText: string } | null>(null);
  const [deleteWarning, setDeleteWarning] = useState<{
    asset: MediaAssetItem;
    references: string[];
  } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const loadAssets = async () => {
    setLoading(true);
    try {
      const list = await fetchMediaAssetsApi();
      setAssets(list);
    } catch (err: any) {
      showToast(err.message || 'Could not load media library.', 'alert-circle');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAssets();
  }, []);

  const filtered = useMemo(() => {
    return assets.filter((a) => {
      if (folder !== 'all' && a.folder !== folder) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        if (
          !a.fileName.toLowerCase().includes(q) &&
          !(a.altText || '').toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [assets, folder, search]);

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files: File[] = e.target.files ? Array.from(e.target.files) : [];
    if (files.length === 0) return;
    setUploading(true);
    try {
      for (const file of files) {
        await processAndUploadImage(file, 'cms-assets', uploadFolder);
      }
      showToast(`Uploaded ${files.length} image(s) to "${uploadFolder}"!`, 'sparkles');
      await loadAssets();
    } catch (err: any) {
      showToast(err.message || 'Upload failed.', 'alert-circle');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleSaveAlt = async () => {
    if (!editingAlt) return;
    try {
      await updateMediaAssetApi(editingAlt.id, { altText: editingAlt.altText });
      setAssets((prev) =>
        prev.map((a) => (a.id === editingAlt.id ? { ...a, altText: editingAlt.altText } : a))
      );
      setEditingAlt(null);
      showToast('Updated image alt text.', 'check-circle');
    } catch (err: any) {
      showToast(err.message || 'Failed to update alt text.', 'alert-circle');
    }
  };

  const handleDelete = async (asset: MediaAssetItem, force = false) => {
    try {
      const res = await deleteMediaAssetApi(asset.id, force);
      if (!res.success && res.inUse) {
        setDeleteWarning({ asset, references: res.references || [] });
        return;
      }
      setAssets((prev) => prev.filter((a) => a.id !== asset.id));
      setDeleteWarning(null);
      showToast(`Deleted ${asset.fileName}.`, 'trash-2');
    } catch (err: any) {
      showToast(err.message || 'Delete failed.', 'alert-circle');
    }
  };

  return (
    <div className="bg-white rounded-3xl p-6 md:p-8 border border-[#e7e0d8] shadow-xs space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#e7e0d8] pb-4">
        <div>
          <h2 className="text-xl font-black text-[#1E293B] flex items-center gap-2">
            <FolderOpen className="w-5 h-5 text-[#C85A32]" />
            Centralized Media Library ({assets.length})
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Supabase Storage (`cms-assets`) gallery with reference-aware safe deletion and alt-text tagging.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={uploadFolder}
            onChange={(e) => setUploadFolder(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 bg-[#FAF9F6] text-xs font-bold"
          >
            {FOLDERS.filter((f) => f !== 'all').map((f) => (
              <option key={f} value={f}>
                Folder: {f}
              </option>
            ))}
          </select>

          <input
            ref={fileRef}
            type="file"
            multiple
            accept="image/*"
            className="hidden"
            onChange={handleUploadFiles}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="px-4 py-2 rounded-xl bg-[#C85A32] hover:bg-[#b04a25] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{uploading ? 'Uploading...' : 'Upload Media'}</span>
          </button>

          <button
            type="button"
            onClick={loadAssets}
            disabled={loading}
            className="p-2 rounded-xl border border-[#e7e0d8] hover:bg-[#FAF9F6] text-slate-600 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {FOLDERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFolder(f)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize cursor-pointer ${
                folder === f
                  ? 'bg-[#1E293B] text-white'
                  : 'bg-[#FAF9F6] border border-[#e7e0d8] text-slate-600'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search filename or alt text..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#e7e0d8] text-xs"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="text-xs text-slate-500 py-10 text-center">No uploaded media assets found in this folder.</p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {filtered.map((a) => (
            <div
              key={a.id}
              className="rounded-2xl border border-[#e7e0d8] bg-[#FAF9F6] overflow-hidden flex flex-col"
            >
              <div className="aspect-square bg-white relative overflow-hidden">
                <img src={a.publicUrl} alt={a.altText || a.fileName} className="w-full h-full object-cover" />
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-slate-900/75 text-white text-[10px] font-bold capitalize">
                  {a.folder}
                </span>
              </div>

              <div className="p-3 space-y-2 text-xs flex-1 flex flex-col justify-between">
                <div>
                  <p className="font-bold text-[#1E293B] truncate" title={a.fileName}>
                    {a.fileName}
                  </p>
                  {editingAlt?.id === a.id ? (
                    <div className="flex gap-1 mt-1">
                      <input
                        type="text"
                        value={editingAlt.altText}
                        onChange={(e) => setEditingAlt({ id: a.id, altText: e.target.value })}
                        placeholder="Describe image..."
                        className="flex-1 px-2 py-1 rounded border border-slate-300 text-[11px] bg-white"
                      />
                      <button
                        type="button"
                        onClick={handleSaveAlt}
                        className="px-2 py-1 rounded bg-emerald-600 text-white text-[10px] font-bold cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">
                      {a.altText || 'No alt text'}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-[#e7e0d8]">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(a.publicUrl);
                      setCopiedId(a.id);
                      setTimeout(() => setCopiedId(null), 1500);
                    }}
                    className="text-[11px] font-bold text-slate-600 hover:text-[#C85A32] inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedId === a.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedId === a.id ? 'Copied' : 'URL'}</span>
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setEditingAlt({ id: a.id, altText: a.altText || '' })}
                      className="p-1.5 rounded-lg hover:bg-white text-slate-600 cursor-pointer"
                      title="Edit alt text"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(a, false)}
                      className="p-1.5 rounded-lg hover:bg-red-50 text-red-600 cursor-pointer"
                      title="Delete asset"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {deleteWarning && (
        <div
          className="fixed inset-0 z-[90] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDeleteWarning(null);
          }}
        >
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-amber-200">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-amber-900 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
                Media Asset In Use
              </h3>
              <button
                type="button"
                onClick={() => setDeleteWarning(null)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              <strong>{deleteWarning.asset.fileName}</strong> is currently referenced by:
            </p>
            <ul className="list-disc pl-5 text-xs text-amber-900 space-y-1">
              {deleteWarning.references.map((ref, i) => (
                <li key={i}>{ref}</li>
              ))}
            </ul>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteWarning(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Keep Image
              </button>
              <button
                type="button"
                onClick={() => handleDelete(deleteWarning.asset, true)}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
              >
                Force Delete Anyway
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
