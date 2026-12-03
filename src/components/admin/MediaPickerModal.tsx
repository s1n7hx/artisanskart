import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X, Search, Upload, Image as ImageIcon, Check, Loader2, FolderOpen } from 'lucide-react';
import type { MediaAssetItem } from '../../types';
import { fetchMediaAssetsApi } from '../../services/adminApi';
import { processAndUploadImage } from '../../services/supabase';

interface MediaPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (url: string) => void;
  defaultFolder?: string;
  multiSelect?: boolean;
  onSelectMultiple?: (urls: string[]) => void;
}

const FOLDERS = ['all', 'products', 'collections', 'hero', 'branding', 'cms', 'makers', 'general'];

export const MediaPickerModal: React.FC<MediaPickerModalProps> = ({
  isOpen,
  onClose,
  onSelect,
  defaultFolder = 'all',
  multiSelect = false,
  onSelectMultiple,
}) => {
  const [assets, setAssets] = useState<MediaAssetItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [folderFilter, setFolderFilter] = useState<string>(defaultFolder || 'all');
  const [selectedUrls, setSelectedUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadAssets = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchMediaAssetsApi();
      setAssets(list);
    } catch (err: any) {
      setError(err.message || 'Could not load media library.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setFolderFilter(defaultFolder || 'all');
      setSelectedUrls([]);
      loadAssets();
    }
  }, [isOpen, defaultFolder]);

  const filteredAssets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets.filter((item) => {
      const folderOk =
        folderFilter === 'all' ||
        (item.folder || 'general').toLowerCase() === folderFilter.toLowerCase();
      if (!folderOk) return false;
      if (!q) return true;
      return (
        (item.fileName || '').toLowerCase().includes(q) ||
        (item.altText || '').toLowerCase().includes(q) ||
        (item.publicUrl || '').toLowerCase().includes(q) ||
        (item.folder || '').toLowerCase().includes(q)
      );
    });
  }, [assets, folderFilter, search]);

  const handleDirectUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const targetFolder = folderFilter === 'all' ? 'general' : folderFilter;
      const url = await processAndUploadImage(file, 'cms-assets', targetFolder);
      await loadAssets();
      if (multiSelect && onSelectMultiple) {
        setSelectedUrls((prev) => Array.from(new Set([...prev, url])));
      } else {
        onSelect(url);
        onClose();
      }
    } catch (err: any) {
      setError(err.message || 'Upload failed.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[90] bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-3xl border border-[#e7e0d8] shadow-2xl max-w-4xl w-full max-h-[88vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-[#e7e0d8] flex items-center justify-between gap-4 bg-[#FAF9F6]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#C85A32]/10 text-[#C85A32] flex items-center justify-center">
              <FolderOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-[#1E293B]">Media Library</h3>
              <p className="text-xs text-slate-500">Select an existing uploaded asset or upload a new file directly.</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleDirectUpload}
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 rounded-xl bg-[#C85A32] hover:bg-[#b04a25] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
              <span>{uploading ? 'Uploading...' : 'Upload New'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full hover:bg-slate-200 flex items-center justify-center text-slate-500 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="p-4 border-b border-[#e7e0d8] flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-white">
          <div className="flex flex-wrap gap-1.5">
            {FOLDERS.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFolderFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold capitalize cursor-pointer transition ${
                  folderFilter === f
                    ? 'bg-[#1E293B] text-white'
                    : 'bg-[#FAF9F6] border border-[#e7e0d8] text-slate-600 hover:border-[#C85A32]'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
          <div className="relative sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search file name or alt..."
              className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#e7e0d8] text-xs focus:outline-hidden focus:border-[#C85A32]"
            />
          </div>
        </div>

        {/* Asset Grid */}
        <div className="flex-1 overflow-y-auto p-5">
          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {error}
            </div>
          )}

          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center text-slate-400 gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-[#C85A32]" />
              <span className="text-xs font-medium">Loading media assets...</span>
            </div>
          ) : filteredAssets.length === 0 ? (
            <div className="py-16 text-center space-y-2 text-slate-500">
              <ImageIcon className="w-10 h-10 mx-auto text-slate-300" />
              <p className="text-sm font-bold text-slate-700">No media assets found</p>
              <p className="text-xs">Upload an image above to add it to this folder.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
              {filteredAssets.map((item) => {
                const isSelected = selectedUrls.includes(item.publicUrl);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (multiSelect) {
                        setSelectedUrls((prev) =>
                          prev.includes(item.publicUrl)
                            ? prev.filter((u) => u !== item.publicUrl)
                            : [...prev, item.publicUrl]
                        );
                      } else {
                        onSelect(item.publicUrl);
                        onClose();
                      }
                    }}
                    className={`group text-left rounded-2xl overflow-hidden border-2 transition cursor-pointer bg-white ${
                      isSelected
                        ? 'border-[#C85A32] ring-2 ring-[#C85A32]/20'
                        : 'border-[#e7e0d8] hover:border-[#C85A32]/60'
                    }`}
                  >
                    <div className="aspect-square bg-[#FAF9F6] relative overflow-hidden">
                      <img
                        src={item.publicUrl}
                        alt={item.altText || item.fileName}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                      />
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/60 text-white text-[10px] font-bold uppercase">
                        {item.folder || 'general'}
                      </span>
                      {isSelected && (
                        <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#C85A32] text-white flex items-center justify-center shadow">
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>
                    <div className="p-2.5">
                      <p className="text-[11px] font-bold text-slate-800 truncate">{item.fileName}</p>
                      <p className="text-[10px] text-slate-400 truncate">
                        {item.altText || 'Click to select'}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Multi-select footer */}
        {multiSelect && (
          <div className="p-4 border-t border-[#e7e0d8] bg-[#FAF9F6] flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600">
              {selectedUrls.length} image{selectedUrls.length === 1 ? '' : 's'} selected
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={selectedUrls.length === 0}
                onClick={() => {
                  if (onSelectMultiple) {
                    onSelectMultiple(selectedUrls);
                  } else if (selectedUrls[0]) {
                    onSelect(selectedUrls[0]);
                  }
                  onClose();
                }}
                className="px-5 py-2 rounded-xl bg-[#C85A32] hover:bg-[#b04a25] disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
              >
                Use Selected ({selectedUrls.length})
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
