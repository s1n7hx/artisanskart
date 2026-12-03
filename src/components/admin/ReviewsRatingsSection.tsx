import React, { useEffect, useState } from 'react';
import {
  Star,
  CheckCircle2,
  EyeOff,
  Trash2,
  RefreshCw,
  AlertCircle,
  ShieldCheck,
  X,
} from 'lucide-react';
import { fetchAdminReviewsApi, moderateReviewApi } from '../../services/adminApi';

interface ReviewsRatingsSectionProps {
  showToast: (message: string, icon?: string) => void;
}

export const ReviewsRatingsSection: React.FC<ReviewsRatingsSectionProps> = ({ showToast }) => {
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'approved' | 'hidden'>('all');
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [actingId, setActingId] = useState<string | null>(null);

  const loadReviews = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchAdminReviewsApi();
      setReviews(list);
    } catch (err: any) {
      setError(err.message || 'Could not load reviews.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReviews();
  }, []);

  const handleModerate = async (id: string, action: 'approve' | 'hide' | 'delete') => {
    setActingId(id);
    try {
      const updated = await moderateReviewApi(id, action);
      setReviews(updated);
      showToast(`Review ${action === 'delete' ? 'deleted' : action + 'd'}.`, 'check-circle');
      if (action === 'delete') setDeleteTarget(null);
    } catch (err: any) {
      showToast(err.message || 'Moderation failed.', 'alert-circle');
    } finally {
      setActingId(null);
    }
  };

  const visible = reviews.filter((r) => statusFilter === 'all' || (r.status || 'approved') === statusFilter);

  return (
    <div className="bg-white rounded-3xl p-6 md:p-8 border border-[#e7e0d8] shadow-xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#e7e0d8] pb-4">
        <div>
          <h2 className="text-xl font-black text-[#1E293B] flex items-center gap-2">
            <Star className="w-5 h-5 text-[#C85A32]" />
            Patron Reviews &amp; Ratings ({reviews.length})
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Moderate verified buyer reviews across products and artisan storefronts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {(['all', 'approved', 'hidden'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setStatusFilter(f)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize cursor-pointer ${
                statusFilter === f
                  ? 'bg-[#1E293B] text-white'
                  : 'bg-[#FAF9F6] border border-[#e7e0d8] text-slate-600'
              }`}
            >
              {f}
            </button>
          ))}
          <button
            type="button"
            onClick={loadReviews}
            disabled={loading}
            className="p-2 rounded-xl border border-[#e7e0d8] hover:bg-[#FAF9F6] text-slate-600 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading && reviews.length === 0 ? (
        <p className="text-xs text-slate-500 py-8 text-center">Loading reviews...</p>
      ) : visible.length === 0 ? (
        <p className="text-xs text-slate-500 py-8 text-center">No patron reviews found in this filter.</p>
      ) : (
        <div className="space-y-3">
          {visible.map((rev) => {
            const isHidden = rev.status === 'hidden';
            return (
              <div
                key={rev.id}
                className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-black text-sm text-[#1E293B]">{rev.authorName}</span>
                    {rev.authorCity && <span className="text-[11px] text-slate-500">({rev.authorCity})</span>}
                    <span className="text-amber-500 font-black text-xs">
                      {'★'.repeat(Math.max(1, Math.min(5, Number(rev.rating || 5))))}
                    </span>
                    {rev.verifiedPurchase && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 inline-flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3" /> Verified Buyer
                      </span>
                    )}
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase ${
                        isHidden ? 'bg-slate-200 text-slate-700' : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {rev.status || 'approved'}
                    </span>
                  </div>
                  {rev.productTitle && (
                    <p className="text-[11px] font-bold text-[#C85A32]">Product: {rev.productTitle}</p>
                  )}
                  <p className="text-xs text-slate-700 leading-relaxed">{rev.comment}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {isHidden ? (
                    <button
                      type="button"
                      disabled={actingId === rev.id}
                      onClick={() => handleModerate(rev.id, 'approve')}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={actingId === rev.id}
                      onClick={() => handleModerate(rev.id, 'hide')}
                      className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>Hide</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={actingId === rev.id}
                    onClick={() => setDeleteTarget(rev)}
                    className="p-2 rounded-xl border border-red-200 hover:bg-red-50 text-red-600 cursor-pointer"
                    title="Delete review"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {deleteTarget && (
        <div
          className="fixed inset-0 z-[90] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDeleteTarget(null);
          }}
        >
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-red-200">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900">Delete Review</h3>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Permanently remove the review by <strong>{deleteTarget.authorName}</strong>?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actingId === deleteTarget.id}
                onClick={() => handleModerate(deleteTarget.id, 'delete')}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
              >
                {actingId === deleteTarget.id ? 'Deleting...' : 'Delete Review'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
