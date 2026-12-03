import React, { useEffect, useMemo, useState } from 'react';
import {
  Hammer,
  RotateCcw,
  Phone,
  ExternalLink,
  CheckCircle2,
  X,
  Search,
  Clock,
  FileQuestion,
  AlertCircle,
  Eye,
  ShieldCheck,
  ArrowUpDown,
} from 'lucide-react';
import type {
  MakerApplicationRecord,
  MakerApplicationStatus,
  UserAccount,
} from '../../types';
import {
  fetchAllMakerApplications,
  reviewMakerApplication,
} from '../../services/supabase';

interface MakerApplicationsSectionProps {
  usersList: UserAccount[];
  makerEarningPercent: number;
  onRefreshUsers?: () => Promise<any>;
  onRefreshMakers?: () => Promise<any>;
  onNavigateToMakers: () => void;
  showToast: (message: string, icon?: string) => void;
}

const STATUS_BADGE: Record<
  MakerApplicationStatus,
  { label: string; cls: string }
> = {
  pending: {
    label: 'Pending Review',
    cls: 'bg-amber-100 text-amber-800 border border-amber-200',
  },
  under_review: {
    label: 'Under Review',
    cls: 'bg-blue-100 text-blue-800 border border-blue-200',
  },
  additional_info_required: {
    label: 'Info Required',
    cls: 'bg-purple-100 text-purple-800 border border-purple-200',
  },
  approved: {
    label: 'Approved',
    cls: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
  },
  rejected: {
    label: 'Rejected',
    cls: 'bg-rose-100 text-rose-800 border border-rose-200',
  },
};

export const MakerApplicationsSection: React.FC<MakerApplicationsSectionProps> = ({
  usersList,
  makerEarningPercent,
  onRefreshUsers,
  onRefreshMakers,
  onNavigateToMakers,
  showToast,
}) => {
  const [makerApps, setMakerApps] = useState<MakerApplicationRecord[]>([]);
  const [loadingApps, setLoadingApps] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [appFilter, setAppFilter] = useState<'all' | MakerApplicationStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');

  // Detailed Review Modal State
  const [selectedApp, setSelectedApp] = useState<MakerApplicationRecord | null>(null);
  const [reviewNotes, setReviewNotes] = useState('');
  const [actionMode, setActionMode] = useState<'none' | 'reject' | 'request_info'>('none');
  const [rejectionReason, setRejectionReason] = useState('');
  const [requestedInfo, setRequestedInfo] = useState('');
  const [processingId, setProcessingId] = useState<string | null>(null);

  const loadApps = async (notify = false) => {
    setLoadingApps(true);
    setLoadError(null);
    try {
      const apps = await fetchAllMakerApplications();
      setMakerApps(apps);
      if (selectedApp) {
        const updatedMatch = apps.find((a) => a.id === selectedApp.id);
        if (updatedMatch) setSelectedApp(updatedMatch);
      }
      if (notify) showToast('Maker applications refreshed.', 'rotate-ccw');
    } catch (err: any) {
      const msg = err.message || 'Could not load maker applications.';
      setLoadError(msg);
      showToast(msg, 'alert-circle');
    } finally {
      setLoadingApps(false);
    }
  };

  useEffect(() => {
    loadApps(false);
  }, []);

  const stats = useMemo(() => {
    return {
      total: makerApps.length,
      pending: makerApps.filter((a) => a.status === 'pending').length,
      under_review: makerApps.filter((a) => a.status === 'under_review').length,
      additional_info_required: makerApps.filter(
        (a) => a.status === 'additional_info_required'
      ).length,
      approved: makerApps.filter((a) => a.status === 'approved').length,
      rejected: makerApps.filter((a) => a.status === 'rejected').length,
    };
  }, [makerApps]);

  const visibleApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return makerApps
      .filter((a) => {
        if (appFilter !== 'all' && a.status !== appFilter) return false;
        if (!q) return true;
        const name = (a.applicant_name || a.full_name || '').toLowerCase();
        const email = (a.applicant_email || a.email || '').toLowerCase();
        const studio = (a.studio_name || a.school || '').toLowerCase();
        const craft = (a.craft_type || a.category || '').toLowerCase();
        const phone = (a.phone || a.applicant_phone || '').toLowerCase();
        return (
          name.includes(q) ||
          email.includes(q) ||
          studio.includes(q) ||
          craft.includes(q) ||
          phone.includes(q)
        );
      })
      .sort((a, b) => {
        const diff =
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        return sortOrder === 'newest' ? diff : -diff;
      });
  }, [makerApps, appFilter, searchQuery, sortOrder]);

  const openReviewModal = (
    app: MakerApplicationRecord,
    initialMode: 'none' | 'reject' | 'request_info' = 'none'
  ) => {
    setSelectedApp(app);
    setReviewNotes(app.review_notes || '');
    setRejectionReason(app.rejection_reason || '');
    setRequestedInfo(app.requested_info || '');
    setActionMode(initialMode);
  };

  const executeStatusUpdate = async (
    app: MakerApplicationRecord,
    nextStatus: MakerApplicationStatus,
    extra?: {
      reviewNotes?: string;
      rejectionReason?: string;
      requestedInfo?: string;
    }
  ) => {
    if (nextStatus === 'rejected' && !extra?.rejectionReason?.trim()) {
      showToast('Please enter a clear rejection reason before rejecting.', 'alert-circle');
      return;
    }
    if (nextStatus === 'additional_info_required' && !extra?.requestedInfo?.trim()) {
      showToast('Please describe what additional information is needed.', 'alert-circle');
      return;
    }

    setProcessingId(app.id);
    try {
      const result = await reviewMakerApplication(app.id, app.user_id, nextStatus, {
        reviewNotes: extra?.reviewNotes ?? reviewNotes,
        rejectionReason: extra?.rejectionReason,
        requestedInfo: extra?.requestedInfo,
      });

      await loadApps(false);
      await Promise.all([
        onRefreshUsers?.().catch(() => {}),
        onRefreshMakers?.().catch(() => {}),
      ]);

      if (result?.application) {
        setSelectedApp(result.application);
      }
      setActionMode('none');

      const applicantLabel =
        app.applicant_name || app.full_name || app.applicant_email || 'Applicant';
      if (nextStatus === 'approved') {
        showToast(
          `Approved ${applicantLabel} — account upgraded to Maker!`,
          'check-circle-2'
        );
      } else if (nextStatus === 'under_review') {
        showToast(`Marked ${applicantLabel} as Under Review.`, 'clock');
      } else if (nextStatus === 'additional_info_required') {
        showToast(
          `Requested additional info from ${applicantLabel}.`,
          'alert-circle'
        );
      } else {
        showToast(`Application rejected for ${applicantLabel}.`, 'alert-circle');
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to update application status.', 'alert-circle');
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-6 md:p-8 border border-[#e7e0d8] shadow-xs space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#e7e0d8]">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-xl font-black text-slate-900">
              Maker Applications &amp; Onboarding Review
            </h2>
            <span className="text-xs bg-[#C85A32]/10 text-[#C85A32] font-black px-2.5 py-0.5 rounded-full">
              {stats.total} total
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Review craft portfolios, request additional details, track review history, and atomically upgrade approved creators to <strong>Maker</strong>.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadApps(true)}
          disabled={loadingApps}
          className="p-2 px-3 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-[#e7e0d8] transition cursor-pointer self-start sm:self-auto flex items-center gap-1.5 text-xs font-bold"
        >
          <RotateCcw className={`w-4 h-4 ${loadingApps ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
        {[
          { label: 'Total', value: stats.total, cls: 'bg-[#FAF9F6] border-[#e7e0d8] text-slate-900' },
          { label: 'Pending', value: stats.pending, cls: 'bg-amber-50/70 border-amber-200 text-amber-900' },
          { label: 'Under Review', value: stats.under_review, cls: 'bg-blue-50/70 border-blue-200 text-blue-900' },
          { label: 'Info Required', value: stats.additional_info_required, cls: 'bg-purple-50/70 border-purple-200 text-purple-900' },
          { label: 'Approved', value: stats.approved, cls: 'bg-emerald-50/70 border-emerald-200 text-emerald-900' },
          { label: 'Rejected', value: stats.rejected, cls: 'bg-rose-50/70 border-rose-200 text-rose-900' },
        ].map((card) => (
          <div key={card.label} className={`p-3 rounded-2xl border ${card.cls}`}>
            <span className="text-[10px] font-bold uppercase tracking-wider opacity-75 block">
              {card.label}
            </span>
            <span className="text-lg font-black mt-0.5 block">{card.value}</span>
          </div>
        ))}
      </div>

      {/* Active Payout Policy Banner */}
      <div className="p-4 bg-orange-50/70 rounded-2xl border border-orange-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#C85A32] text-white flex items-center justify-center font-black shrink-0 text-sm">
            %
          </div>
          <div>
            <p className="font-bold text-slate-900">
              Active Creator Split:{' '}
              <span className="text-[#C85A32] font-black">{makerEarningPercent}%</span>
            </p>
            <p className="text-[11px] text-slate-500">
              Approved makers earn {makerEarningPercent}% directly upon completion (₹
              {Math.round(1000 * (makerEarningPercent / 100))} per ₹1,000 order).
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onNavigateToMakers}
          className="px-3.5 py-1.5 bg-[#C85A32] hover:bg-[#b04a25] text-white font-bold rounded-xl transition text-[11px] shrink-0 self-start sm:self-auto cursor-pointer"
        >
          Manage Split &amp; Studios
        </button>
      </div>

      {/* Search, Sort & 5-Status Filters */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-3 justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, email, studio, craft, phone..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#FAF9F6] border border-[#e7e0d8] text-xs"
            />
          </div>

          <button
            type="button"
            onClick={() => setSortOrder((s) => (s === 'newest' ? 'oldest' : 'newest'))}
            className="px-3.5 py-2 rounded-xl border border-[#e7e0d8] bg-[#FAF9F6] hover:bg-white text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer self-start"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-[#C85A32]" />
            <span>{sortOrder === 'newest' ? 'Newest First' : 'Oldest First'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'all', label: 'All', count: stats.total },
            { id: 'pending', label: 'Pending', count: stats.pending },
            { id: 'under_review', label: 'Under Review', count: stats.under_review },
            { id: 'additional_info_required', label: 'Info Required', count: stats.additional_info_required },
            { id: 'approved', label: 'Approved', count: stats.approved },
            { id: 'rejected', label: 'Rejected', count: stats.rejected },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setAppFilter(tab.id as any)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 border ${
                appFilter === tab.id
                  ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-[#C85A32]'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                  appFilter === tab.id ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {loadError && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      {visibleApps.length === 0 ? (
        <div className="p-10 text-center rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8] space-y-3">
          <Hammer className="w-10 h-10 text-slate-400 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">
            {appFilter === 'all'
              ? 'No Maker Applications Found'
              : `No ${STATUS_BADGE[appFilter]?.label || appFilter} Applications`}
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {searchQuery.trim()
              ? 'No applications match your current search filter.'
              : 'When creators apply through Become a Maker, their portfolio submissions appear here for review.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleApps.map((app) => {
            const userMatch = usersList.find((u) => u.id === app.user_id);
            const applicantEmail =
              app.applicant_email || app.email || userMatch?.email || 'Independent Creator';
            const applicantName =
              app.applicant_name || app.full_name || userMatch?.name || 'Applicant';
            const contactPhone = app.applicant_phone || app.phone || '';
            const craftCategory =
              app.craft_type || app.category || app.grade_class || 'Handmade Crafts';
            const studioName = app.school || app.studio_name || 'Independent Artisan';
            const photoList = Array.isArray(app.photos)
              ? app.photos.filter(Boolean)
              : Array.isArray(app.images)
              ? app.images.filter(Boolean)
              : [];
            const badge = STATUS_BADGE[app.status] || STATUS_BADGE.pending;
            const isBusy = processingId === app.id;

            return (
              <div
                key={app.id}
                className="p-5 rounded-2xl border border-[#e7e0d8] bg-[#FAF9F6] hover:bg-white hover:border-[#C85A32]/40 transition space-y-4 shadow-2xs"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-extrabold text-slate-900 text-base">{applicantName}</h4>
                      <span
                        className={`text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#C85A32]/10 text-[#C85A32]">
                        {craftCategory}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs pt-0.5">
                      <span className="text-slate-600 font-mono">{applicantEmail}</span>
                      {contactPhone ? (
                        <a
                          href={`tel:${contactPhone}`}
                          className="inline-flex items-center gap-1 font-bold text-slate-800 hover:text-[#C85A32] transition bg-white px-2 py-0.5 rounded-lg border border-slate-200"
                        >
                          <Phone className="w-3.5 h-3.5 text-[#C85A32]" />
                          <span>{contactPhone}</span>
                        </a>
                      ) : (
                        <span className="text-slate-400 italic">No phone provided</span>
                      )}
                      <span className="text-slate-700 font-medium">
                        Studio: <strong>{studioName}</strong>
                      </span>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-[11px] text-slate-400 block">
                      Submitted:{' '}
                      {new Date(app.created_at).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      ID: {app.id.slice(0, 14)}
                    </span>
                  </div>
                </div>

                {(app.message || app.description) && (
                  <div className="p-3.5 bg-white rounded-xl border border-slate-200 text-xs text-slate-700 leading-relaxed space-y-1">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">
                      Craft Statement &amp; Description:
                    </span>
                    <p className="whitespace-pre-wrap">{app.message || app.description}</p>
                  </div>
                )}

                {app.requested_info && (
                  <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 text-xs text-purple-900">
                    <span className="text-[10px] font-black uppercase block text-purple-700">
                      Requested Additional Info:
                    </span>
                    <p className="mt-0.5">{app.requested_info}</p>
                    {app.additional_info_response && (
                      <div className="mt-2 pt-2 border-t border-purple-200 text-slate-800">
                        <span className="text-[10px] font-black uppercase text-emerald-700 block">
                          Applicant Response:
                        </span>
                        <p className="mt-0.5 whitespace-pre-wrap">{app.additional_info_response}</p>
                      </div>
                    )}
                  </div>
                )}

                {app.rejection_reason && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900">
                    <span className="text-[10px] font-black uppercase block text-rose-700">
                      Rejection Reason:
                    </span>
                    <p className="mt-0.5">{app.rejection_reason}</p>
                  </div>
                )}

                {photoList.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                      Uploaded Craft Photos ({photoList.length}):
                    </span>
                    <div className="flex flex-wrap gap-2.5">
                      {photoList.map((imgUrl, pIdx) => (
                        <a
                          key={pIdx}
                          href={imgUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="relative group w-20 h-20 rounded-xl overflow-hidden border border-slate-200 bg-white block shadow-2xs hover:border-[#C85A32] transition"
                          title="Click to view full photograph"
                        >
                          <img
                            src={imgUrl}
                            alt={`Craft sample ${pIdx + 1}`}
                            className="w-full h-full object-cover group-hover:scale-105 transition"
                          />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
                            <ExternalLink className="w-4 h-4 text-white" />
                          </div>
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[#e7e0d8]">
                  <div className="text-xs text-slate-500 flex items-center gap-2">
                    <span>Account Role:</span>
                    <span className="font-bold text-slate-800 uppercase px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[11px]">
                      {userMatch?.role || 'Customer'}
                    </span>
                    {app.reviewer_email && (
                      <span className="text-[11px] text-slate-400">
                        · Reviewed by {app.reviewer_email}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openReviewModal(app, 'none')}
                      className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-bold text-xs transition cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#C85A32]" />
                      <span>Inspect &amp; Review</span>
                    </button>

                    {app.status === 'pending' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => executeStatusUpdate(app, 'under_review')}
                        className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 font-bold text-xs transition cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
                      >
                        <Clock className="w-3.5 h-3.5" />
                        <span>Mark Under Review</span>
                      </button>
                    )}

                    {app.status !== 'approved' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => executeStatusUpdate(app, 'approved')}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition cursor-pointer shadow-xs disabled:opacity-50 inline-flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{isBusy ? 'Saving...' : 'Approve Maker'}</span>
                      </button>
                    )}

                    {app.status !== 'rejected' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => openReviewModal(app, 'reject')}
                        className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs transition cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>{app.status === 'approved' ? 'Revoke' : 'Reject'}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Detailed Review & Decision Modal */}
      {selectedApp && (
        <div
          className="fixed inset-0 z-[90] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !processingId) {
              setSelectedApp(null);
              setActionMode('none');
            }
          }}
        >
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 space-y-5 shadow-2xl border border-[#e7e0d8] max-h-[90vh] flex flex-col">
            <div className="flex items-start justify-between gap-3 border-b border-[#e7e0d8] pb-4">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-black uppercase text-[#C85A32]">
                    Maker Application Review
                  </span>
                  <span
                    className={`text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase ${
                      (STATUS_BADGE[selectedApp.status] || STATUS_BADGE.pending).cls
                    }`}
                  >
                    {(STATUS_BADGE[selectedApp.status] || STATUS_BADGE.pending).label}
                  </span>
                </div>
                <h3 className="text-xl font-black text-[#1E293B] mt-1">
                  {selectedApp.applicant_name || selectedApp.full_name || 'Applicant'}
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedApp.studio_name || selectedApp.school || 'Independent Studio'} ·{' '}
                  {selectedApp.craft_type || selectedApp.category || 'Handicrafts'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedApp(null);
                  setActionMode('none');
                }}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 pr-1 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#FAF9F6] p-4 rounded-2xl border border-[#e7e0d8]">
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">
                    Email
                  </span>
                  <span className="font-mono font-bold text-slate-800">
                    {selectedApp.applicant_email || selectedApp.email}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">
                    Phone
                  </span>
                  <span className="font-bold text-slate-800">
                    {selectedApp.phone || selectedApp.applicant_phone || 'Not provided'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">
                    Submitted
                  </span>
                  <span className="font-bold text-slate-800">
                    {new Date(selectedApp.created_at).toLocaleString('en-IN')}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">
                    Last Reviewer
                  </span>
                  <span className="font-bold text-slate-800">
                    {selectedApp.reviewer_email || 'Pending Admin Review'}
                  </span>
                </div>
              </div>

              {(selectedApp.message || selectedApp.description) && (
                <div className="p-4 rounded-2xl border border-[#e7e0d8] bg-white space-y-1">
                  <span className="text-[10px] font-black uppercase text-slate-400 block">
                    Craft Statement
                  </span>
                  <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">
                    {selectedApp.message || selectedApp.description}
                  </p>
                </div>
              )}

              {selectedApp.additional_info_response && (
                <div className="p-4 rounded-2xl border border-emerald-200 bg-emerald-50/60 space-y-1">
                  <span className="text-[10px] font-black uppercase text-emerald-700 block">
                    Applicant Follow-Up Response
                  </span>
                  <p className="text-slate-800 leading-relaxed whitespace-pre-wrap">
                    {selectedApp.additional_info_response}
                  </p>
                </div>
              )}

              {Array.isArray(selectedApp.photos) && selectedApp.photos.length > 0 && (
                <div className="space-y-2">
                  <span className="text-[10px] font-black uppercase text-slate-500 block">
                    Craft Portfolio Photos ({selectedApp.photos.length})
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {selectedApp.photos.map((url, idx) => (
                      <a
                        key={idx}
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        className="w-20 h-20 rounded-xl overflow-hidden border border-slate-200 block hover:border-[#C85A32]"
                      >
                        <img
                          src={url}
                          alt={`Portfolio ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Internal Review Notes */}
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-600 mb-1.5">
                  Reviewer Notes (Saved with decision)
                </label>
                <textarea
                  rows={2}
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  placeholder="Optional internal evaluation notes, studio quality observations..."
                  className="w-full p-3 rounded-xl border border-slate-300 bg-[#FAF9F6] text-xs"
                />
              </div>

              {actionMode === 'request_info' && (
                <div className="p-4 rounded-2xl bg-purple-50 border border-purple-200 space-y-2.5">
                  <label className="block font-black text-purple-900">
                    What additional information is required from the applicant? *
                  </label>
                  <textarea
                    rows={3}
                    value={requestedInfo}
                    onChange={(e) => setRequestedInfo(e.target.value)}
                    placeholder="e.g. Please share clearer studio photos showing handmade packaging or clarify shipping pincode..."
                    className="w-full p-3 rounded-xl border border-purple-300 bg-white text-xs"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setActionMode('none')}
                      className="px-3 py-1.5 rounded-xl border border-purple-200 text-purple-800 font-bold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={processingId === selectedApp.id}
                      onClick={() =>
                        executeStatusUpdate(selectedApp, 'additional_info_required', {
                          reviewNotes,
                          requestedInfo,
                        })
                      }
                      className="px-4 py-1.5 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-bold cursor-pointer disabled:opacity-50"
                    >
                      {processingId === selectedApp.id ? 'Sending...' : 'Send Info Request'}
                    </button>
                  </div>
                </div>
              )}

              {actionMode === 'reject' && (
                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 space-y-2.5">
                  <label className="block font-black text-rose-900">
                    Rejection / Revocation Reason (Required) *
                  </label>
                  <textarea
                    rows={3}
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Provide a clear reason (e.g. factory-manufactured items detected, incomplete craft samples)..."
                    className="w-full p-3 rounded-xl border border-rose-300 bg-white text-xs"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setActionMode('none')}
                      className="px-3 py-1.5 rounded-xl border border-rose-200 text-rose-800 font-bold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={processingId === selectedApp.id}
                      onClick={() =>
                        executeStatusUpdate(selectedApp, 'rejected', {
                          reviewNotes,
                          rejectionReason,
                        })
                      }
                      className="px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer disabled:opacity-50"
                    >
                      {processingId === selectedApp.id ? 'Saving...' : 'Confirm Rejection'}
                    </button>
                  </div>
                </div>
              )}

              {/* Application Review History Timeline */}
              {Array.isArray(selectedApp.history) && selectedApp.history.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-[#e7e0d8]">
                  <span className="text-[10px] font-black uppercase text-slate-500 block">
                    Review History Timeline ({selectedApp.history.length})
                  </span>
                  <div className="space-y-2">
                    {selectedApp.history.map((entry, idx) => (
                      <div
                        key={`${entry.timestamp}_${idx}`}
                        className="p-2.5 rounded-xl bg-[#FAF9F6] border border-[#e7e0d8] flex items-start justify-between gap-3 text-[11px]"
                      >
                        <div className="space-y-0.5">
                          <span className="font-bold uppercase text-slate-800">
                            {entry.status.replace(/_/g, ' ')}
                          </span>
                          {entry.note && <p className="text-slate-600">{entry.note}</p>}
                          {entry.requestedInfo && (
                            <p className="text-purple-800">Requested: {entry.requestedInfo}</p>
                          )}
                          {entry.rejectionReason && (
                            <p className="text-rose-800">Reason: {entry.rejectionReason}</p>
                          )}
                          {entry.actorEmail && (
                            <span className="text-[10px] text-slate-400 font-mono block">
                              by {entry.actorEmail}
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-400 shrink-0">
                          {new Date(entry.timestamp).toLocaleString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#e7e0d8] text-xs">
              <div className="flex flex-wrap items-center gap-2">
                {selectedApp.status !== 'under_review' && (
                  <button
                    type="button"
                    disabled={processingId === selectedApp.id}
                    onClick={() =>
                      executeStatusUpdate(selectedApp, 'under_review', { reviewNotes })
                    }
                    className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 font-bold cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>Mark Under Review</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={processingId === selectedApp.id}
                  onClick={() => setActionMode('request_info')}
                  className="px-3.5 py-2 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 font-bold cursor-pointer inline-flex items-center gap-1.5"
                >
                  <FileQuestion className="w-3.5 h-3.5" />
                  <span>Request Info</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={processingId === selectedApp.id}
                  onClick={() => setActionMode('reject')}
                  className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold cursor-pointer"
                >
                  {selectedApp.status === 'approved' ? 'Revoke Status' : 'Reject'}
                </button>

                {selectedApp.status !== 'approved' && (
                  <button
                    type="button"
                    disabled={processingId === selectedApp.id}
                    onClick={() =>
                      executeStatusUpdate(selectedApp, 'approved', { reviewNotes })
                    }
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>
                      {processingId === selectedApp.id
                        ? 'Approving...'
                        : 'Approve & Upgrade to Maker'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
