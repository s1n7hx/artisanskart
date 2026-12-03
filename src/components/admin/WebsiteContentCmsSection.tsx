import React, { useEffect, useState } from 'react';
import {
  Save,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Eye,
  FileText,
  Compass,
} from 'lucide-react';
import type { CmsPageRecord, NavigationLinkItem } from '../../types';
import { saveCmsPageApi, saveNavigationLinksApi } from '../../services/adminApi';

interface WebsiteContentCmsSectionProps {
  navigationLinks: NavigationLinkItem[];
  cmsPages: Record<string, CmsPageRecord>;
  onRefreshSiteBundle: () => Promise<void>;
  showToast: (message: string, icon?: string) => void;
}

const CMS_PAGE_TABS = [
  { slug: 'about', label: 'About Us' },
  { slug: 'how-it-works', label: 'How It Works' },
  { slug: 'contact', label: 'Contact Page' },
  { slug: 'shipping-policy', label: 'Shipping Policy' },
  { slug: 'returns-refund-policy', label: 'Returns & Refunds' },
  { slug: 'cancellation-policy', label: 'Cancellation Policy' },
  { slug: 'privacy-policy', label: 'Privacy Policy' },
  { slug: 'terms-and-conditions', label: 'Terms & Conditions' },
];

const NAV_LOCATIONS: Array<{ id: NavigationLinkItem['location']; label: string }> = [
  { id: 'header', label: 'Top Navbar Links' },
  { id: 'footer_shop', label: 'Footer — Shop Column' },
  { id: 'footer_makers', label: 'Footer — Makers Column' },
  { id: 'footer_support', label: 'Footer — Support & Policies Column' },
];

export const WebsiteContentCmsSection: React.FC<WebsiteContentCmsSectionProps> = ({
  navigationLinks,
  cmsPages,
  onRefreshSiteBundle,
  showToast,
}) => {
  const [mode, setMode] = useState<'navigation' | 'pages'>('navigation');
  const [navDraft, setNavDraft] = useState<NavigationLinkItem[]>(navigationLinks);
  const [selectedSlug, setSelectedSlug] = useState<string>('about');
  const [pageDraft, setPageDraft] = useState<CmsPageRecord | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setNavDraft(navigationLinks);
  }, [navigationLinks]);

  useEffect(() => {
    const existing = cmsPages[selectedSlug];
    if (existing) {
      setPageDraft(JSON.parse(JSON.stringify(existing)));
    } else {
      setPageDraft({
        slug: selectedSlug,
        title: selectedSlug,
        subtitle: '',
        isPublished: true,
        content: { highlights: [], steps: [], faqs: [] },
      });
    }
  }, [selectedSlug, cmsPages]);

  const handleSaveNavigation = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const normalized = navDraft.map((item, idx) => ({
        ...item,
        sortOrder: item.sortOrder || idx + 1,
      }));
      await saveNavigationLinksApi(normalized);
      await onRefreshSiteBundle();
      showToast('Navigation menus updated across Header & Footer!', 'sparkles');
    } catch (err: any) {
      showToast(err.message || 'Could not save navigation links.', 'alert-circle');
    } finally {
      setSaving(false);
    }
  };

  const handleSavePage = async (publishOverride?: boolean) => {
    if (!pageDraft) return;
    setSaving(true);
    try {
      const nextIsPublished = publishOverride !== undefined ? publishOverride : pageDraft.isPublished;
      const saved = await saveCmsPageApi(selectedSlug, {
        ...pageDraft,
        isPublished: nextIsPublished,
      });
      setPageDraft(saved);
      await onRefreshSiteBundle();
      showToast(
        nextIsPublished ? `Published "${saved.title}" live!` : `Saved draft for "${saved.title}".`,
        'check-circle-2'
      );
    } catch (err: any) {
      showToast(err.message || 'Could not save CMS page.', 'alert-circle');
    } finally {
      setSaving(false);
    }
  };

  const moveNavLink = (loc: NavigationLinkItem['location'], idxInLoc: number, dir: -1 | 1) => {
    const inLoc = navDraft.filter((l) => l.location === loc).sort((a, b) => a.sortOrder - b.sortOrder);
    const others = navDraft.filter((l) => l.location !== loc);
    const target = idxInLoc + dir;
    if (target < 0 || target >= inLoc.length) return;
    const tmp = inLoc[idxInLoc];
    inLoc[idxInLoc] = inLoc[target];
    inLoc[target] = tmp;
    const reindexed = inLoc.map((l, idx) => ({ ...l, sortOrder: idx + 1 }));
    setNavDraft([...others, ...reindexed]);
  };

  return (
    <div className="bg-white rounded-3xl p-6 md:p-8 border border-[#e7e0d8] shadow-xs space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#e7e0d8] pb-4">
        <div>
          <h2 className="text-xl font-black text-[#1E293B]">Website Content &amp; Navigation CMS</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage Header/Footer menus, About Us, How It Works, Contact, and all 5 legal policy documents.
          </p>
        </div>

        <div className="inline-flex p-1 bg-[#FAF9F6] border border-[#e7e0d8] rounded-xl text-xs font-bold">
          <button
            type="button"
            onClick={() => setMode('navigation')}
            className={`px-4 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer ${
              mode === 'navigation' ? 'bg-[#1E293B] text-white' : 'text-slate-600'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Navigation Menus</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('pages')}
            className={`px-4 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer ${
              mode === 'pages' ? 'bg-[#1E293B] text-white' : 'text-slate-600'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Content &amp; Policy Pages</span>
          </button>
        </div>
      </div>

      {/* NAVIGATION MENUS EDITOR */}
      {mode === 'navigation' && (
        <form onSubmit={handleSaveNavigation} className="space-y-6">
          {NAV_LOCATIONS.map((loc) => {
            const links = navDraft
              .filter((l) => l.location === loc.id)
              .sort((a, b) => a.sortOrder - b.sortOrder);
            return (
              <div key={loc.id} className="p-5 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8] space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-[#1E293B]">{loc.label}</h3>
                  <button
                    type="button"
                    onClick={() =>
                      setNavDraft((prev) => [
                        ...prev,
                        {
                          id: `nav_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                          location: loc.id,
                          label: 'New Link',
                          path: '/marketplace',
                          isEnabled: true,
                          sortOrder: links.length + 1,
                        },
                      ])
                    }
                    className="px-3 py-1.5 rounded-lg bg-white border border-[#e7e0d8] hover:border-[#C85A32] text-xs font-bold text-slate-700 flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Link
                  </button>
                </div>

                <div className="space-y-2">
                  {links.map((link, idx) => (
                    <div
                      key={link.id}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-white p-2.5 rounded-xl border border-slate-200 text-xs"
                    >
                      <input
                        type="text"
                        value={link.label}
                        onChange={(e) =>
                          setNavDraft((prev) =>
                            prev.map((l) => (l.id === link.id ? { ...l, label: e.target.value } : l))
                          )
                        }
                        placeholder="Label"
                        className="sm:col-span-4 px-3 py-1.5 rounded-lg border border-slate-300 font-semibold"
                      />
                      <input
                        type="text"
                        value={link.path}
                        onChange={(e) =>
                          setNavDraft((prev) =>
                            prev.map((l) => (l.id === link.id ? { ...l, path: e.target.value } : l))
                          )
                        }
                        placeholder="/path"
                        className="sm:col-span-4 px-3 py-1.5 rounded-lg border border-slate-300 font-mono"
                      />
                      <label className="sm:col-span-2 flex items-center gap-1.5 font-bold text-slate-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={link.isEnabled}
                          onChange={(e) =>
                            setNavDraft((prev) =>
                              prev.map((l) => (l.id === link.id ? { ...l, isEnabled: e.target.checked } : l))
                            )
                          }
                          className="accent-[#C85A32]"
                        />
                        <span>Visible</span>
                      </label>
                      <div className="sm:col-span-2 flex items-center justify-end gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveNavLink(loc.id, idx, -1)}
                          className="p-1.5 rounded border border-slate-200 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === links.length - 1}
                          onClick={() => moveNavLink(loc.id, idx, 1)}
                          className="p-1.5 rounded border border-slate-200 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setNavDraft((prev) => prev.filter((l) => l.id !== link.id))}
                          className="p-1.5 rounded border border-rose-200 text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-full bg-[#C85A32] hover:bg-[#b04a25] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving Navigation...' : 'Save Navigation Links'}</span>
            </button>
          </div>
        </form>
      )}

      {/* CMS PAGES EDITOR */}
      {mode === 'pages' && pageDraft && (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-1.5">
            {CMS_PAGE_TABS.map((tab) => (
              <button
                key={tab.slug}
                type="button"
                onClick={() => {
                  setSelectedSlug(tab.slug);
                  setShowPreview(false);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  selectedSlug === tab.slug
                    ? 'bg-[#C85A32] text-white shadow-xs'
                    : 'bg-[#FAF9F6] border border-[#e7e0d8] text-slate-700 hover:border-[#C85A32]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Page Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8]">
            <div className="flex items-center gap-2">
              <span
                className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                  pageDraft.isPublished ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                }`}
              >
                {pageDraft.isPublished ? 'Published Live' : 'Draft Mode'}
              </span>
              <span className="text-xs font-mono text-slate-500">/{pageDraft.slug}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowPreview(!showPreview)}
                className="px-3.5 py-2 rounded-xl bg-white border border-[#e7e0d8] text-xs font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{showPreview ? 'Back to Editor' : 'Preview Page'}</span>
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSavePage(false)}
                className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-xs font-bold text-slate-800 cursor-pointer"
              >
                Save Draft
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSavePage(true)}
                className="px-5 py-2 rounded-xl bg-[#C85A32] hover:bg-[#b04a25] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving...' : 'Publish Live'}</span>
              </button>
            </div>
          </div>

          {showPreview ? (
            <div className="p-6 sm:p-8 rounded-3xl border border-[#e7e0d8] bg-[#FAF9F6] space-y-5">
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#C85A32]">
                {pageDraft.content.heroBadge || 'CMS Page Preview'}
              </span>
              <h3 className="text-2xl font-black text-[#1E293B]">
                {pageDraft.content.heroTitle || pageDraft.title}
              </h3>
              <p className="text-sm text-slate-600">{pageDraft.content.heroSubtitle || pageDraft.subtitle}</p>
              {(pageDraft.content.highlights || []).map((h, i) => (
                <div key={i} className="p-4 rounded-2xl bg-white border border-[#e7e0d8]">
                  <h4 className="font-bold text-sm text-[#1E293B]">{h.title}</h4>
                  <p className="text-xs text-slate-600 mt-1 whitespace-pre-line">{h.description}</p>
                </div>
              ))}
              {(pageDraft.content.steps || []).map((s, i) => (
                <div key={i} className="p-4 rounded-2xl bg-white border border-[#e7e0d8] flex gap-3">
                  <span className="font-black text-[#C85A32] text-lg">{s.n}</span>
                  <div>
                    <h4 className="font-bold text-sm text-[#1E293B]">{s.title}</h4>
                    <p className="text-xs text-slate-600 mt-1">{s.description}</p>
                  </div>
                </div>
              ))}
              {(pageDraft.content.faqs || []).map((f, i) => (
                <div key={i} className="p-4 rounded-2xl bg-white border border-[#e7e0d8]">
                  <h4 className="font-bold text-sm text-[#1E293B]">{f.question}</h4>
                  <p className="text-xs text-slate-600 mt-1">{f.answer}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Hero Title / Heading</label>
                  <input
                    type="text"
                    value={pageDraft.content.heroTitle ?? pageDraft.title}
                    onChange={(e) =>
                      setPageDraft({
                        ...pageDraft,
                        title: e.target.value,
                        content: { ...pageDraft.content, heroTitle: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Badge / Eyebrow Label</label>
                  <input
                    type="text"
                    value={pageDraft.content.heroBadge || ''}
                    onChange={(e) =>
                      setPageDraft({
                        ...pageDraft,
                        content: { ...pageDraft.content, heroBadge: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Hero Subtitle / Intro Copy</label>
                <textarea
                  rows={2}
                  value={pageDraft.content.heroSubtitle ?? pageDraft.subtitle ?? ''}
                  onChange={(e) =>
                    setPageDraft({
                      ...pageDraft,
                      subtitle: e.target.value,
                      content: { ...pageDraft.content, heroSubtitle: e.target.value },
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs"
                />
              </div>

              {/* Contact-specific fields */}
              {selectedSlug === 'contact' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8]">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Operating Hours</label>
                    <input
                      type="text"
                      value={pageDraft.content.contactHours || ''}
                      onChange={(e) =>
                        setPageDraft({
                          ...pageDraft,
                          content: { ...pageDraft.content, contactHours: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Response SLA</label>
                    <input
                      type="text"
                      value={pageDraft.content.responseTime || ''}
                      onChange={(e) =>
                        setPageDraft({
                          ...pageDraft,
                          content: { ...pageDraft.content, responseTime: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Studio Hub Address Note</label>
                    <input
                      type="text"
                      value={pageDraft.content.supportNote || ''}
                      onChange={(e) =>
                        setPageDraft({
                          ...pageDraft,
                          content: { ...pageDraft.content, supportNote: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                    />
                  </div>
                </div>
              )}

              {/* Policy Effective Date */}
              {selectedSlug.includes('policy') || selectedSlug === 'terms-and-conditions' ? (
                <div className="max-w-xs">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Effective Date Label</label>
                  <input
                    type="text"
                    value={pageDraft.content.effectiveDate || ''}
                    onChange={(e) =>
                      setPageDraft({
                        ...pageDraft,
                        content: { ...pageDraft.content, effectiveDate: e.target.value },
                      })
                    }
                    placeholder="e.g. December 2026"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                </div>
              ) : null}

              {/* Highlights / Policy Sections Editor */}
              {selectedSlug !== 'how-it-works' && selectedSlug !== 'contact' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700">
                      {selectedSlug === 'about' ? 'Guiding Pillars' : 'Policy Clauses / Sections'}
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setPageDraft({
                          ...pageDraft,
                          content: {
                            ...pageDraft.content,
                            highlights: [
                              ...(pageDraft.content.highlights || []),
                              { title: 'New Section Heading', description: '' },
                            ],
                          },
                        })
                      }
                      className="px-3 py-1.5 rounded-lg bg-[#FAF9F6] border border-[#e7e0d8] text-xs font-bold text-slate-700 flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Section
                    </button>
                  </div>
                  {(pageDraft.content.highlights || []).map((item, idx) => (
                    <div key={idx} className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8] space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <input
                          type="text"
                          value={item.title}
                          onChange={(e) =>
                            setPageDraft({
                              ...pageDraft,
                              content: {
                                ...pageDraft.content,
                                highlights: (pageDraft.content.highlights || []).map((h, i) =>
                                  i === idx ? { ...h, title: e.target.value } : h
                                ),
                              },
                            })
                          }
                          className="flex-1 px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setPageDraft({
                              ...pageDraft,
                              content: {
                                ...pageDraft.content,
                                highlights: (pageDraft.content.highlights || []).filter((_, i) => i !== idx),
                              },
                            })
                          }
                          className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <textarea
                        rows={3}
                        value={item.description}
                        onChange={(e) =>
                          setPageDraft({
                            ...pageDraft,
                            content: {
                              ...pageDraft.content,
                              highlights: (pageDraft.content.highlights || []).map((h, i) =>
                                i === idx ? { ...h, description: e.target.value } : h
                              ),
                            },
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs leading-relaxed"
                      />
                    </div>
                  ))}
                </div>
              )}

              {/* How It Works Steps & FAQs */}
              {selectedSlug === 'how-it-works' && (
                <div className="space-y-6">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-700">Journey Steps</label>
                      <button
                        type="button"
                        onClick={() =>
                          setPageDraft({
                            ...pageDraft,
                            content: {
                              ...pageDraft.content,
                              steps: [
                                ...(pageDraft.content.steps || []),
                                { n: `0${(pageDraft.content.steps || []).length + 1}`, title: 'New Step', description: '' },
                              ],
                            },
                          })
                        }
                        className="px-3 py-1.5 rounded-lg bg-[#FAF9F6] border border-[#e7e0d8] text-xs font-bold text-slate-700 flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Step
                      </button>
                    </div>
                    {(pageDraft.content.steps || []).map((st, idx) => (
                      <div key={idx} className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8] space-y-2">
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={st.n}
                            onChange={(e) =>
                              setPageDraft({
                                ...pageDraft,
                                content: {
                                  ...pageDraft.content,
                                  steps: (pageDraft.content.steps || []).map((s, i) =>
                                    i === idx ? { ...s, n: e.target.value } : s
                                  ),
                                },
                              })
                            }
                            className="w-16 px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-black text-center text-[#C85A32]"
                          />
                          <input
                            type="text"
                            value={st.title}
                            onChange={(e) =>
                              setPageDraft({
                                ...pageDraft,
                                content: {
                                  ...pageDraft.content,
                                  steps: (pageDraft.content.steps || []).map((s, i) =>
                                    i === idx ? { ...s, title: e.target.value } : s
                                  ),
                                },
                              })
                            }
                            className="flex-1 px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-bold"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setPageDraft({
                                ...pageDraft,
                                content: {
                                  ...pageDraft.content,
                                  steps: (pageDraft.content.steps || []).filter((_, i) => i !== idx),
                                },
                              })
                            }
                            className="p-1.5 text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <textarea
                          rows={2}
                          value={st.description}
                          onChange={(e) =>
                            setPageDraft({
                              ...pageDraft,
                              content: {
                                ...pageDraft.content,
                                steps: (pageDraft.content.steps || []).map((s, i) =>
                                  i === idx ? { ...s, description: e.target.value } : s
                                ),
                              },
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-700">FAQs</label>
                      <button
                        type="button"
                        onClick={() =>
                          setPageDraft({
                            ...pageDraft,
                            content: {
                              ...pageDraft.content,
                              faqs: [
                                ...(pageDraft.content.faqs || []),
                                { question: 'New Question?', answer: '' },
                              ],
                            },
                          })
                        }
                        className="px-3 py-1.5 rounded-lg bg-[#FAF9F6] border border-[#e7e0d8] text-xs font-bold text-slate-700 flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add FAQ
                      </button>
                    </div>
                    {(pageDraft.content.faqs || []).map((faq, idx) => (
                      <div key={idx} className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8] space-y-2">
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={faq.question}
                            onChange={(e) =>
                              setPageDraft({
                                ...pageDraft,
                                content: {
                                  ...pageDraft.content,
                                  faqs: (pageDraft.content.faqs || []).map((f, i) =>
                                    i === idx ? { ...f, question: e.target.value } : f
                                  ),
                                },
                              })
                            }
                            className="flex-1 px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-bold"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setPageDraft({
                                ...pageDraft,
                                content: {
                                  ...pageDraft.content,
                                  faqs: (pageDraft.content.faqs || []).filter((_, i) => i !== idx),
                                },
                              })
                            }
                            className="p-1.5 text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <textarea
                          rows={2}
                          value={faq.answer}
                          onChange={(e) =>
                            setPageDraft({
                              ...pageDraft,
                              content: {
                                ...pageDraft.content,
                                faqs: (pageDraft.content.faqs || []).map((f, i) =>
                                  i === idx ? { ...f, answer: e.target.value } : f
                                ),
                              },
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Page SEO Overrides */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#e7e0d8]">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Page SEO Title</label>
                  <input
                    type="text"
                    value={pageDraft.seoTitle || ''}
                    onChange={(e) => setPageDraft({ ...pageDraft, seoTitle: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Page SEO Description</label>
                  <input
                    type="text"
                    value={pageDraft.seoDescription || ''}
                    onChange={(e) => setPageDraft({ ...pageDraft, seoDescription: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
