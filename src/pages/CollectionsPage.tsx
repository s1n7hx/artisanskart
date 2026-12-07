import React, { Suspense, lazy, useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { m } from 'motion/react';
import {
  Layers,
  Plus,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Search,
  X,
  AlertTriangle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CollectionItem, Product } from '../types';
import {
  fetchCollections,
  saveCollection,
  deleteCollection,
  togglePublishCollection,
} from '../services/supabase';
import { fetchAdminAllCollections, saveCollectionAction } from '../services/adminApi';
import { SEO } from '../components/SEO';
import { StorefrontProductCard } from '../components/StorefrontProductCard';
import { CollectionShowcaseCard } from '../components/CollectionShowcaseCard';
import { ScrollReveal, StaggerGrid, StaggerItem } from '../components/MotionPrimitives';

const CollectionEditorModal = lazy(() =>
  import('../components/admin/CollectionEditorModal').then((mod) => ({
    default: mod.CollectionEditorModal,
  }))
);

export const CollectionsPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    products,
    showToast,
    currentUser,
    userRole,
    setActiveCategory,
    collections: contextCollections,
    categories: cmsCategories,
    refreshSiteBundle,
  } = useApp();

  const isMaster =
    (currentUser?.email || '').trim().toLowerCase() === 'ssumollah@gmail.com' ||
    userRole === 'master_admin';
  const isAdmin = userRole === 'admin' || userRole === 'master_admin' || isMaster;

  // Live collections state synced from Supabase
  const [collections, setCollections] = useState<CollectionItem[]>(contextCollections || []);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [selectedColId, setSelectedColId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Unified Admin Editor Modal State
  const [editingCollection, setEditingCollection] = useState<Partial<CollectionItem> | null>(null);
  const [isEditorOpen, setIsEditorOpen] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [pendingDeleteCol, setPendingDeleteCol] = useState<CollectionItem | null>(null);
  const [isDeletingCol, setIsDeletingCol] = useState<boolean>(false);

  const loadCollections = async () => {
    setIsLoading(true);
    try {
      const data = isAdmin
        ? await fetchAdminAllCollections().catch(() => fetchCollections())
        : await fetchCollections();
      if (Array.isArray(data) && data.length > 0) {
        setCollections(data.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)));
      }
    } catch (err: any) {
      console.warn('Error loading collections:', err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (Array.isArray(contextCollections) && contextCollections.length > 0 && collections.length === 0) {
      setCollections(contextCollections);
    }
  }, [contextCollections, collections.length]);

  useEffect(() => {
    loadCollections();
  }, [isAdmin]);

  // Helper: Match catalog products to a collection cleanly
  const getProductsForCollection = (col: CollectionItem): Product[] => {
    if (!products || products.length === 0) return [];

    if (Array.isArray(col.productIds) && col.productIds.length > 0) {
      const manual = col.productIds
        .map((id) => products.find((p) => p.id === id))
        .filter((p): p is Product => Boolean(p));
      if (manual.length > 0) return manual;
    }

    const colCat = (col.category || col.cat || '').trim().toLowerCase();
    const colTitle = (col.title || '').toLowerCase();

    return products.filter((p) => {
      const prodCat = (p.category || '').trim().toLowerCase();
      if (!prodCat) return false;
      if (colCat && (prodCat === colCat || colCat.includes(prodCat) || prodCat.includes(colCat))) {
        return true;
      }
      if (colCat.includes('crochet') && prodCat.includes('crochet')) return true;
      if (colCat.includes('clay') && (prodCat.includes('clay') || prodCat.includes('pottery'))) return true;
      if (colTitle.includes(prodCat)) return true;
      return false;
    });
  };

  const visibleCatalogCollections = useMemo(() => {
    return collections.filter((c) => isAdmin || c.published !== false);
  }, [collections, isAdmin]);

  const displayedCollections = useMemo(() => {
    return visibleCatalogCollections.filter((c) => {
      if (selectedColId !== 'all' && c.id !== selectedColId) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = (c.title || '').toLowerCase().includes(q);
        const matchesDesc = (c.desc || '').toLowerCase().includes(q);
        const matchesCat = (c.category || c.cat || '').toLowerCase().includes(q);
        return matchesTitle || matchesDesc || matchesCat;
      }

      return true;
    });
  }, [visibleCatalogCollections, selectedColId, searchQuery]);

  // Navigation / Smooth Scroll Helpers
  const scrollToCollectionShelf = (col: CollectionItem, idx: number) => {
    const shelfId = `collection-shelf-${col.slug || col.id || idx}`;
    const el = document.getElementById(shelfId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      const targetCategory = col.category || col.cat || 'All';
      setActiveCategory(targetCategory);
      navigate(`/marketplace?category=${encodeURIComponent(targetCategory)}`);
    }
  };

  const goToMarketplaceCategory = (col: CollectionItem) => {
    const targetCategory = col.category || col.cat || 'All';
    setActiveCategory(targetCategory);
    navigate(`/marketplace?category=${encodeURIComponent(targetCategory)}`);
  };

  // Admin Handlers
  const handleOpenCreate = () => {
    setEditingCollection({
      title: '',
      slug: '',
      n: String(collections.length + 1).padStart(2, '0'),
      cat: 'Curated Crafts',
      category: cmsCategories[0]?.name || 'Crochet',
      desc: '',
      published: true,
      isFeaturedHome: true,
      galleryImages: [],
      imagePosition: 'center',
      aspectRatio: '4/3',
      imageLayout: 'editorial',
      productIds: [],
    });
    setIsEditorOpen(true);
  };

  const handleOpenEdit = (col: CollectionItem) => {
    setEditingCollection({ ...col });
    setIsEditorOpen(true);
  };

  const handleSaveEditor = async (payload: Partial<CollectionItem>) => {
    setIsSaving(true);
    try {
      const isCreate = !payload.id;
      const result = await saveCollection(payload, currentUser?.email);
      if (result.success && result.collections) {
        setCollections(result.collections);
        refreshSiteBundle().catch(() => {});
        setIsEditorOpen(false);
        setEditingCollection(null);
        showToast(
          isCreate ? 'Collection created and published!' : 'Collection updated & synced!',
          'sparkles'
        );
      } else {
        showToast(result.error || 'Failed to save collection.', 'alert-circle');
      }
    } catch (err: any) {
      showToast(err.message || 'Error saving collection.', 'alert-circle');
    } finally {
      setIsSaving(false);
    }
  };

  const handleTogglePublish = async (col: CollectionItem) => {
    if (!col.id) return;
    const nextState = col.published === false;
    try {
      const result = await togglePublishCollection(col.id, nextState, currentUser?.email);
      if (result.success && result.collections) {
        setCollections(result.collections);
        refreshSiteBundle().catch(() => {});
        showToast(
          nextState ? `"${col.title}" is now live!` : `"${col.title}" moved to draft.`,
          'sparkles'
        );
      } else {
        showToast(result.error || 'Failed to update publish status.', 'alert-circle');
      }
    } catch (err: any) {
      showToast(err.message || 'Error updating status.', 'alert-circle');
    }
  };

  const handleReorderCollection = async (colId: string | undefined, dir: -1 | 1) => {
    if (!colId) return;
    const index = collections.findIndex((c) => c.id === colId);
    const target = index + dir;
    if (index < 0 || target < 0 || target >= collections.length) return;

    const reordered = [...collections];
    const tmp = reordered[index];
    reordered[index] = reordered[target];
    reordered[target] = tmp;

    const orderedIds = reordered.map((c) => c.id || '').filter(Boolean);
    setCollections(reordered);
    try {
      const saved = await saveCollectionAction({ action: 'reorder', orderedIds });
      setCollections(saved);
      refreshSiteBundle().catch(() => {});
      showToast('Collection display order updated.', 'sparkles');
    } catch (err: any) {
      loadCollections();
      showToast(err.message || 'Could not update collection order.', 'alert-circle');
    }
  };

  const confirmDeleteCollection = async () => {
    if (!pendingDeleteCol?.id) return;
    setIsDeletingCol(true);
    try {
      const result = await deleteCollection(pendingDeleteCol.id, currentUser?.email);
      if (result.success && result.collections) {
        setCollections(result.collections);
        if (selectedColId === pendingDeleteCol.id) setSelectedColId('all');
        refreshSiteBundle().catch(() => {});
        showToast(`Collection "${pendingDeleteCol.title}" deleted.`, 'check-circle');
        setPendingDeleteCol(null);
      } else {
        showToast(result.error || 'Failed to delete collection.', 'alert-circle');
      }
    } catch (err: any) {
      showToast(err.message || 'Error deleting collection.', 'alert-circle');
    } finally {
      setIsDeletingCol(false);
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 md:pt-14 pb-16 sm:pb-24 space-y-10 sm:space-y-12 overflow-x-clip">
      <SEO
        title="Curated Handmade Collections & Artisan Crafts | ArtisansKart"
        description="Browse curated craft collections including crochet creations, hand-carved decor, handmade gifts, and bespoke accessories by verified independent Indian artisans."
        canonicalPath="/collections"
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Collections', path: '/collections' },
        ]}
      />

      {/* Editorial Page Header */}
      <header className="max-w-3xl mx-auto text-center space-y-3.5 px-2">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest flex flex-wrap items-center justify-center gap-2">
          <span>Curated Editions</span>
          <span aria-hidden="true">·</span>
          <span>Verified Indian Studios</span>
        </p>
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-[#1E293B] tracking-tight heading-balance leading-[1.08]">
          Handcrafted Collections
        </h1>
        <p className="text-slate-600 text-sm sm:text-base leading-relaxed max-w-2xl mx-auto">
          Thoughtfully edited craft editions shaped, hooked, and kiln-fired in small batches by independent artisan creators across India.
        </p>
      </header>

      {/* Master Admin Management Strip */}
      {isAdmin && (
        <section
          aria-label="Collection Administration"
          className="bg-white border border-[#e7e0d8] rounded-3xl p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs"
        >
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#C85A32]/10 text-[#C85A32] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0 space-y-0.5">
              <p className="text-xs font-bold text-[#1E293B] uppercase tracking-wider">
                Collection Studio Controls
              </p>
              <p className="text-xs text-slate-500 leading-relaxed">
                Add collections, reorder shelves, adjust image aspect ratios &amp; focal framing, or toggle publishing live.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleOpenCreate}
            className="btn-terracotta min-h-[44px] text-xs font-bold px-5 py-2.5 rounded-full flex items-center justify-center gap-2 cursor-pointer shadow-xs whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>New Collection</span>
          </button>
        </section>
      )}

      {/* Filter Tabs & Search Bar — Safe padding prevents border/focus clipping */}
      <section
        aria-label="Filter Collections"
        className="flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-2 overflow-x-auto lg:flex-wrap p-1.5 -mx-1.5 no-scrollbar">
          <button
            type="button"
            onClick={() => setSelectedColId('all')}
            className={`relative min-h-[40px] px-4 py-2 text-xs font-bold rounded-full whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              selectedColId === 'all'
                ? 'text-white'
                : 'bg-white border border-[#e7e0d8] text-[#1E293B] hover:border-[#C85A32]'
            }`}
          >
            {selectedColId === 'all' && (
              <m.span
                layoutId="collectionsFilterPill"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-full bg-[#1E293B]"
              />
            )}
            <span className="relative z-10">
              All Collections ({visibleCatalogCollections.length})
            </span>
          </button>

          {visibleCatalogCollections.map((c) => {
            const isSelected = selectedColId === c.id;
            return (
              <button
                key={c.id || c.title}
                type="button"
                onClick={() => setSelectedColId(c.id || 'all')}
                className={`relative min-h-[40px] px-4 py-2 text-xs font-bold rounded-full whitespace-nowrap shrink-0 transition-colors cursor-pointer flex items-center gap-1.5 ${
                  isSelected
                    ? 'text-white'
                    : 'bg-white border border-[#e7e0d8] text-[#1E293B] hover:border-[#C85A32]'
                }`}
              >
                {isSelected && (
                  <m.span
                    layoutId="collectionsFilterPill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[#1E293B]"
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  <span>{c.title}</span>
                  {isAdmin && c.published === false && (
                    <span className="text-[10px] bg-amber-200 text-amber-900 px-1.5 py-0.5 rounded font-bold">
                      Draft
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search Collections Input */}
        <div className="relative w-full lg:w-72 shrink-0">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search collections..."
            aria-label="Search collections"
            className="w-full min-h-[42px] pl-9 pr-9 py-2 rounded-full bg-white border border-[#e7e0d8] text-xs placeholder:text-slate-400 focus:outline-hidden focus:border-[#C85A32]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </section>

      {/* Loading Skeleton */}
      {isLoading && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 animate-pulse">
          {[1, 2].map((i) => (
            <div key={i} className="p-6 sm:p-7 rounded-3xl bg-white border border-[#e7e0d8] space-y-5">
              <div className="h-4 w-32 bg-slate-200 rounded" />
              <div className="h-7 w-64 bg-slate-200 rounded" />
              <div className="h-4 w-full bg-slate-100 rounded" />
              <div className="aspect-[4/3] w-full bg-slate-200 rounded-2xl" />
              <div className="h-10 w-40 bg-slate-200 rounded-full" />
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!isLoading && displayedCollections.length === 0 && (
        <div className="text-center py-16 bg-white rounded-3xl border border-[#e7e0d8] p-8 space-y-4">
          <Layers className="w-12 h-12 text-slate-300 mx-auto" />
          <h2 className="text-lg font-bold text-[#1E293B]">No Collections Found</h2>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
            {searchQuery
              ? `No curated collections matched "${searchQuery}". Reset your filters to view all collections.`
              : 'There are currently no published collections available. Check back shortly.'}
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedColId('all');
              }}
              className="min-h-[40px] px-5 py-2 rounded-full bg-[#1E293B] text-white text-xs font-bold cursor-pointer"
            >
              Show All Collections
            </button>
          </div>
        </div>
      )}

      {/* Editorial Collection Showcase Cards — 2 per row desktop, 1 column mobile */}
      {!isLoading && displayedCollections.length > 0 && (
        <section aria-label="Curated Collections Showcase" className="space-y-6">
          <StaggerGrid
            immediate
            className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-stretch"
            stagger={0.05}
          >
            {displayedCollections.map((col, idx) => {
              const colProducts = getProductsForCollection(col);
              const fullIndex = collections.findIndex((item) => item.id === col.id);
              return (
                <StaggerItem key={col.id || col.slug || idx} className="h-full">
                  <CollectionShowcaseCard
                    collection={col}
                    index={idx}
                    linkedProducts={colProducts}
                    surface="editorial"
                    onShopCollection={() => scrollToCollectionShelf(col, idx)}
                    onBrowseMarketplace={() => goToMarketplaceCategory(col)}
                    isAdmin={isAdmin}
                    canMoveUp={fullIndex > 0}
                    canMoveDown={fullIndex >= 0 && fullIndex < collections.length - 1}
                    onMoveUp={() => handleReorderCollection(col.id, -1)}
                    onMoveDown={() => handleReorderCollection(col.id, 1)}
                    onTogglePublish={() => handleTogglePublish(col)}
                    onEdit={() => handleOpenEdit(col)}
                    onDelete={() => setPendingDeleteCol(col)}
                  />
                </StaggerItem>
              );
            })}
          </StaggerGrid>
        </section>
      )}

      {/* Curated Product Shelves per Collection */}
      {!isLoading && displayedCollections.length > 0 && (
        <div className="space-y-10 sm:space-y-12 pt-4">
          {displayedCollections.map((col, index) => {
            const colProducts = getProductsForCollection(col);
            const isDraft = col.published === false;
            const shelfId = `collection-shelf-${col.slug || col.id || index}`;

            return (
              <ScrollReveal key={shelfId}>
                <section
                  id={shelfId}
                  className={`scroll-mt-32 md:scroll-mt-24 rounded-3xl p-5 sm:p-8 lg:p-10 border transition ${
                    isDraft
                      ? 'bg-amber-50/40 border-dashed border-amber-300'
                      : 'bg-white border-[#e7e0d8]'
                  }`}
                >
                  {/* Shelf Header */}
                  <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E7E0D8]">
                    <div className="space-y-1.5 min-w-0">
                      <p className="text-xs font-bold text-[#C85A32] uppercase tracking-wider flex flex-wrap items-center gap-2">
                        <span>{col.n || String(index + 1).padStart(2, '0')}</span>
                        <span aria-hidden="true">·</span>
                        <span>{col.cat || col.category || 'Curated'}</span>
                        {colProducts.length > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-slate-500 font-medium tabular-nums">
                              {colProducts.length} handcrafted {colProducts.length === 1 ? 'piece' : 'pieces'}
                            </span>
                          </>
                        )}
                      </p>
                      <h2 className="text-2xl sm:text-3xl font-black text-[#1E293B] tracking-tight break-words">
                        {col.title}
                      </h2>
                      <p className="text-slate-600 text-xs sm:text-sm max-w-2xl leading-relaxed break-words">
                        {col.desc}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => goToMarketplaceCategory(col)}
                      className="group min-h-[44px] px-5 py-2.5 rounded-full bg-[#1E293B] hover:bg-[#0F172A] text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition whitespace-nowrap shrink-0 self-start md:self-auto"
                    >
                      <span>View in Marketplace</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                    </button>
                  </div>

                  {/* Shelf Products Grid */}
                  <div className="mt-7">
                    {colProducts.length === 0 ? (
                      <div className="text-center py-12 px-4 rounded-2xl bg-[#FAF9F6] border border-dashed border-[#e7e0d8] space-y-3">
                        <Sparkles className="w-8 h-8 text-slate-400 mx-auto" />
                        <p className="text-sm font-bold text-slate-700">
                          New pieces in progress for this collection
                        </p>
                        <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                          Artisans are finishing fresh batches in {col.cat || col.category || col.title}. Explore available works across our marketplace.
                        </p>
                        <Link
                          to="/marketplace"
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#C85A32] hover:underline pt-1"
                        >
                          <span>Explore full marketplace</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    ) : (
                      <StaggerGrid
                        immediate
                        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
                        stagger={0.04}
                      >
                        {colProducts.map((product) => (
                          <StaggerItem key={product.id}>
                            <StorefrontProductCard product={product} showDescription={false} />
                          </StaggerItem>
                        ))}
                      </StaggerGrid>
                    )}
                  </div>
                </section>
              </ScrollReveal>
            );
          })}
        </div>
      )}

      {/* Sustainable Craft Pledge Footer Strip */}
      <section className="bg-[#1E293B] text-white rounded-3xl p-8 sm:p-10 text-center space-y-2.5">
        <p className="text-[#8A9A86] text-xs font-semibold uppercase tracking-widest">
          Artisan Craftsmanship Promise
        </p>
        <h3 className="text-xl sm:text-2xl font-black tracking-tight">
          Authentic Studio Creations
        </h3>
        <p className="text-xs sm:text-sm text-white/75 max-w-xl mx-auto leading-relaxed">
          Every collection is shaped by verified independent craftspeople with shock-protective eco-packaging and trackable pan-India delivery.
        </p>
      </section>

      {/* Unified Collection & Gallery Editor Modal */}
      {isEditorOpen && (
        <Suspense fallback={null}>
          <CollectionEditorModal
            isOpen={isEditorOpen}
            initialCollection={editingCollection}
            categories={cmsCategories || []}
            products={products}
            saving={isSaving}
            onClose={() => {
              setIsEditorOpen(false);
              setEditingCollection(null);
            }}
            onSave={handleSaveEditor}
          />
        </Suspense>
      )}

      {/* In-app Delete Confirmation Modal */}
      {pendingDeleteCol && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[95] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#e7e0d8] space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-black text-[#1E293B]">Delete Collection?</h3>
                <p className="text-xs text-slate-600 leading-relaxed mt-0.5">
                  Remove <strong>&ldquo;{pendingDeleteCol.title}&rdquo;</strong> from the curated collections showcase? Products remain available in the marketplace.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingDeleteCol(null)}
                disabled={isDeletingCol}
                className="min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteCollection}
                disabled={isDeletingCol}
                className="min-h-[40px] px-5 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer disabled:opacity-50"
              >
                {isDeletingCol ? 'Deleting...' : 'Delete Collection'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
