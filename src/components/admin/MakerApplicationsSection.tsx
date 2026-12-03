import React, { useEffect, useState } from 'react';
import {
  Hammer,
  RotateCcw,
  Phone,
  ExternalLink,
  CheckCircle2,
  X,
} from 'lucide-react';
import type { UserAccount, UserRole, UserStatus } from '../../types';
import {
  fetchAllMakerApplications,
  MakerApplicationItem,
  reviewMakerApplication,
} from '../../services/supabase';

interface MakerApplicationsSectionProps {
  usersList: UserAccount[];
  makerEarningPercent: number;
  onPromoteUserRole: (userId: string, role: UserRole, status?: UserStatus) => Promise<void>;
  onNavigateToMakers: () => void;
  showToast: (message: string, icon?: string) => void;
}

export const MakerApplicationsSection: React.FC<MakerApplicationsSectionProps> = ({
  usersList,
  makerEarningPercent,
  onPromoteUserRole,
  onNavigateToMakers,
  showToast,
}) => {
  const [makerApps, setMakerApps] = useState<MakerApplicationItem[]>([]);
  const [loadingApps, setLoadingApps] = useState(false);
  const [appFilter, setAppFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');

  const loadApps = async (notify = false) => {
    setLoadingApps(true);
    try {
      const apps = await fetchAllMakerApplications();
      setMakerApps(apps);
      if (notify) showToast('Maker applications refreshed.', 'rotate-ccw');
    } catch (err: any) {
      showToast(err.message || 'Could not load maker applications.', 'alert-circle');
    } finally {
      setLoadingApps(false);
    }
  };

  useEffect(() => {
    loadApps(false);
  }, []);

  const visibleApps = makerApps.filter((a) => appFilter === 'all' || a.status === appFilter);

  return (
    <div className="bg-white rounded-3xl p-6 md:p-8 border border-[#e7e0d8] shadow-xs space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#e7e0d8]">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-black text-slate-900">
              Maker Applications &amp; Creator Portfolios
            </h2>
            <span className="text-xs bg-[#C85A32]/10 text-[#C85A32] font-black px-2.5 py-0.5 rounded-full">
              {makerApps.length} total applications
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Review creator applications. Approving automatically upgrades the account role to <strong>Maker</strong> in Supabase.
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

      {/* Active Payout Policy Banner */}
      <div className="p-4 bg-orange-50/70 rounded-2xl border border-orange-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#C85A32] text-white flex items-center justify-center font-black shrink-0 text-sm">
            %
          </div>
          <div>
            <p className="font-bold text-slate-900">
              Active Creator Split: <span className="text-[#C85A32] font-black">{makerEarningPercent}%</span>
            </p>
            <p className="text-[11px] text-slate-500">
              Approved makers earn {makerEarningPercent}% directly upon completion (₹{Math.round(1000 * (makerEarningPercent / 100))} per ₹1,000 order).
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

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2 pt-1 pb-1">
        {[
          { id: 'all', label: 'All Applications', count: makerApps.length },
          { id: 'pending', label: 'Pending Review', count: makerApps.filter((a) => a.status === 'pending').length },
          { id: 'approved', label: 'Approved Makers', count: makerApps.filter((a) => a.status === 'approved').length },
          { id: 'rejected', label: 'Rejected', count: makerApps.filter((a) => a.status === 'rejected').length },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setAppFilter(tab.id as any)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 border ${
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

      {visibleApps.length === 0 ? (
        <div className="p-10 text-center rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8] space-y-3">
          <Hammer className="w-10 h-10 text-slate-400 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">
            {appFilter === 'all' ? 'No Maker Applications Found' : `No ${appFilter.toUpperCase()} Applications`}
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {appFilter === 'pending'
              ? 'There are no pending applications awaiting review right now.'
              : 'When creators apply through Become a Maker, their portfolio submissions appear here for review.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleApps.map((app) => {
            const userMatch = usersList.find((u) => u.id === app.user_id);
            const applicantEmail = app.applicant_email || (app as any).email || userMatch?.email || 'Independent Creator';
            const applicantName = app.applicant_name || (app as any).full_name || userMatch?.name || 'Applicant';
            const contactPhone = app.applicant_phone || app.phone || (app as any).contact_phone || '';
            const craftCategory = app.craft_type || app.category || app.grade_class || 'Handmade Crafts';
            const studioName = app.school || app.studio_name || 'Independent Artisan';
            const photoList = Array.isArray(app.photos)
              ? app.photos.filter(Boolean)
              : Array.isArray(app.images)
              ? app.images.filter(Boolean)
              : [];
            const isPending = app.status === 'pending';
            const isRejected = app.status === 'rejected';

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
                        className={`text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider ${
                          app.status === 'approved'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : isPending
                            ? 'bg-amber-100 text-amber-800 border border-amber-200'
                            : 'bg-red-100 text-red-800 border border-red-200'
                        }`}
                      >
                        {app.status}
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
                      Submitted: {new Date(app.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">ID: {app.id.slice(0, 14)}</span>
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
                    <span>User Account Role:</span>
                    <span className="font-bold text-slate-800 uppercase px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[11px]">
                      {userMatch?.role || 'Customer'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {isPending ? (
                      <>
                        <button
                          type="button"
                          onClick={async () => {
                            await reviewMakerApplication(app.id, app.user_id, 'approved');
                            setMakerApps((prev) =>
                              prev.map((a) => (a.id === app.id ? { ...a, status: 'approved' } : a))
                            );
                            await onPromoteUserRole(app.user_id, 'maker', 'approved');
                            showToast(`Approved maker application for ${applicantName}!`, 'check-circle-2');
                          }}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition cursor-pointer shadow-xs flex items-center gap-1.5"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Approve Maker</span>
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await reviewMakerApplication(app.id, app.user_id, 'rejected');
                            setMakerApps((prev) =>
                              prev.map((a) => (a.id === app.id ? { ...a, status: 'rejected' } : a))
                            );
                            await onPromoteUserRole(app.user_id, 'customer', 'rejected');
                            showToast(`Rejected application for ${applicantName}.`, 'alert-circle');
                          }}
                          className="px-4 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-bold text-xs transition cursor-pointer flex items-center gap-1.5"
                        >
                          <X className="w-4 h-4" />
                          <span>Reject</span>
                        </button>
                      </>
                    ) : isRejected ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await reviewMakerApplication(app.id, app.user_id, 'approved');
                          setMakerApps((prev) =>
                            prev.map((a) => (a.id === app.id ? { ...a, status: 'approved' } : a))
                          );
                          await onPromoteUserRole(app.user_id, 'maker', 'approved');
                          showToast(`Re-approved maker application for ${applicantName}!`, 'check-circle-2');
                        }}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition cursor-pointer flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Re-Approve as Maker</span>
                      </button>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200 flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Approved Maker</span>
                        </span>
                        <button
                          type="button"
                          onClick={async () => {
                            await reviewMakerApplication(app.id, app.user_id, 'rejected');
                            setMakerApps((prev) =>
                              prev.map((a) => (a.id === app.id ? { ...a, status: 'rejected' } : a))
                            );
                            await onPromoteUserRole(app.user_id, 'customer', 'rejected');
                            showToast(`Revoked maker status for ${applicantName}.`, 'alert-circle');
                          }}
                          className="text-xs text-red-600 hover:text-red-800 font-bold px-2 py-1 rounded-lg hover:bg-red-50 transition cursor-pointer"
                        >
                          Revoke
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
