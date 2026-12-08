import React, { useEffect, useState } from 'react';
import {
  TrendingUp,
  ShoppingBag,
  Package,
  Hammer,
  ClipboardCheck,
  Mail,
  FolderOpen,
  RefreshCw,
  ArrowRight,
  AlertCircle,
  Clock,
  Plus,
  Home,
  Settings,
} from 'lucide-react';
import type { AdminPermissionKey } from '../../types';
import { AdminOverviewResponse, fetchAdminOverview } from '../../services/adminApi';

interface DashboardOverviewSectionProps {
  onNavigateSection: (section: AdminPermissionKey) => void;
  currencySymbol?: string;
}

export const DashboardOverviewSection: React.FC<DashboardOverviewSectionProps> = ({
  onNavigateSection,
  currencySymbol = '₹',
}) => {
  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAdminOverview();
      setData(res);
    } catch (err: any) {
      setError(err.message || 'Could not load overview metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const metrics = data?.metrics;

  const kpiCards = [
    {
      label: 'Total Revenue',
      value: metrics ? `${currencySymbol}${Math.round(metrics.totalRevenue).toLocaleString('en-IN')}` : '—',
      sub: `${metrics?.paidOrders ?? metrics?.totalOrders ?? 0} verified paid orders`,
      icon: TrendingUp,
      color: 'bg-[#C85A32]/10 text-[#C85A32]',
      target: 'orders' as AdminPermissionKey,
    },
    {
      label: 'Pending / Active Orders',
      value: metrics ? String(metrics.pendingOrders) : '—',
      sub: 'Awaiting acceptance or dispatch',
      icon: ShoppingBag,
      color: 'bg-amber-100 text-amber-700',
      target: 'orders' as AdminPermissionKey,
    },
    {
      label: 'Catalog Products',
      value: metrics ? `${metrics.publishedProducts}/${metrics.totalProducts}` : '—',
      sub: 'Published / total crafts',
      icon: Package,
      color: 'bg-emerald-100 text-emerald-700',
      target: 'products' as AdminPermissionKey,
    },
    {
      label: 'Active Makers',
      value: metrics ? String(metrics.activeMakers) : '—',
      sub: 'Approved independent creators',
      icon: Hammer,
      color: 'bg-slate-100 text-slate-800',
      target: 'makers' as AdminPermissionKey,
    },
    {
      label: 'Pending Maker Apps',
      value: metrics ? String(metrics.pendingApplications) : '—',
      sub: 'Needs admin approval review',
      icon: ClipboardCheck,
      color: 'bg-blue-100 text-blue-700',
      target: 'applications' as AdminPermissionKey,
    },
    {
      label: 'Open Support Inquiries',
      value: metrics ? String(metrics.newInquiries) : '—',
      sub: 'Unread buyer & partner messages',
      icon: Mail,
      color: 'bg-rose-100 text-rose-700',
      target: 'email_support' as AdminPermissionKey,
    },
    {
      label: 'Media Assets',
      value: metrics ? String(metrics.mediaCount) : '—',
      sub: 'Stored in centralized library',
      icon: FolderOpen,
      color: 'bg-purple-100 text-purple-700',
      target: 'media' as AdminPermissionKey,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="bg-white rounded-3xl p-6 border border-[#e7e0d8] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-[#1E293B]">Operations Overview</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Live metrics aggregated directly from Supabase PostgreSQL and CMS storage.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigateSection('products')}
            className="px-4 py-2 rounded-xl bg-[#C85A32] hover:bg-[#b04a25] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Craft</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateSection('homepage')}
            className="px-4 py-2 rounded-xl bg-[#FAF9F6] border border-[#e7e0d8] hover:border-[#C85A32] text-xs font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Homepage Editor</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateSection('settings')}
            className="px-4 py-2 rounded-xl bg-[#FAF9F6] border border-[#e7e0d8] hover:border-[#C85A32] text-xs font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Settings</span>
          </button>
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="p-2 rounded-xl border border-[#e7e0d8] hover:bg-[#FAF9F6] text-slate-600 cursor-pointer"
            title="Refresh metrics"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2 font-semibold">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Alerts Bar */}
      {metrics && (metrics.pendingApplications > 0 || metrics.newInquiries > 0 || metrics.pendingOrders > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {metrics.pendingOrders > 0 && (
            <button
              type="button"
              onClick={() => onNavigateSection('orders')}
              className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-left hover:border-amber-400 transition cursor-pointer flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-black text-amber-900">{metrics.pendingOrders} Pending Orders</p>
                <p className="text-[11px] text-amber-700">Review fulfillment &amp; courier dispatch</p>
              </div>
              <ArrowRight className="w-4 h-4 text-amber-700" />
            </button>
          )}
          {metrics.pendingApplications > 0 && (
            <button
              type="button"
              onClick={() => onNavigateSection('applications')}
              className="p-4 rounded-2xl bg-blue-50 border border-blue-200 text-left hover:border-blue-400 transition cursor-pointer flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-black text-blue-900">{metrics.pendingApplications} Maker Applications</p>
                <p className="text-[11px] text-blue-700">Portfolios awaiting review</p>
              </div>
              <ArrowRight className="w-4 h-4 text-blue-700" />
            </button>
          )}
          {metrics.newInquiries > 0 && (
            <button
              type="button"
              onClick={() => onNavigateSection('email_support')}
              className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-left hover:border-rose-400 transition cursor-pointer flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-black text-rose-900">{metrics.newInquiries} New Support Inquiries</p>
                <p className="text-[11px] text-rose-700">Inspect buyer &amp; guild messages</p>
              </div>
              <ArrowRight className="w-4 h-4 text-rose-700" />
            </button>
          )}
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => onNavigateSection(card.target)}
              className="bg-white rounded-2xl p-5 border border-[#e7e0d8] hover:border-[#C85A32]/60 text-left transition shadow-2xs cursor-pointer group"
            >
              <div className="flex items-center justify-between mb-3">
                <div className={`w-10 h-10 rounded-xl ${card.color} flex items-center justify-center`}>
                  <Icon className="w-5 h-5" />
                </div>
                <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-[#C85A32] transition" />
              </div>
              <p className="text-xs font-bold text-slate-500">{card.label}</p>
              <p className="text-2xl font-black text-[#1E293B] mt-1 tabular-nums">{card.value}</p>
              <p className="text-[11px] text-slate-400 mt-1">{card.sub}</p>
            </button>
          );
        })}
      </div>

      {/* Recent Orders + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl p-6 border border-[#e7e0d8] shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-black text-[#1E293B]">Recent Orders</h3>
            <button
              type="button"
              onClick={() => onNavigateSection('orders')}
              className="text-xs font-bold text-[#C85A32] hover:underline cursor-pointer"
            >
              Open All Orders →
            </button>
          </div>
          {!data?.recentOrders || data.recentOrders.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">No recent orders recorded yet.</p>
          ) : (
            <div className="space-y-2.5">
              {data.recentOrders.map((ord: any) => {
                const payStatus = String(ord.payment_status ?? ord.paymentStatus ?? 'pending').toLowerCase();
                return (
                <div
                  key={ord.id || ord.order_number}
                  className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8] flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-mono font-bold text-slate-500 text-[11px]">
                        {ord.order_number || ord.orderNumber || ord.id}
                      </p>
                      <span
                        className={`text-[9px] font-extrabold px-2 py-0.5 rounded-full uppercase border ${
                          payStatus === 'paid'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : payStatus === 'failed'
                            ? 'bg-red-50 text-red-700 border-red-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {payStatus === 'paid' ? 'PAID' : payStatus === 'failed' ? 'FAILED' : 'PENDING'}
                      </span>
                    </div>
                    <p className="font-bold text-[#1E293B] truncate mt-0.5">
                      {ord.customer_name || ord.customerName || 'Customer'} · {ord.city || ''}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-black text-[#C85A32] tabular-nums">
                      {currencySymbol}{Math.round(Number(ord.total_amount ?? ord.amount ?? 0))}
                    </p>
                    <span className="text-[10px] font-bold uppercase text-slate-500">
                      {String(ord.status || 'pending_payment').replace(/_/g, ' ')}
                    </span>
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-white rounded-3xl p-6 border border-[#e7e0d8] shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-black text-[#1E293B]">Recent Admin Audit Trail</h3>
            <button
              type="button"
              onClick={() => onNavigateSection('activity_logs')}
              className="text-xs font-bold text-[#C85A32] hover:underline cursor-pointer"
            >
              Full Audit Log →
            </button>
          </div>
          {!data?.recentActivity || data.recentActivity.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">No admin activity logged yet.</p>
          ) : (
            <div className="space-y-2.5">
              {data.recentActivity.map((log) => (
                <div
                  key={log.id}
                  className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8] flex items-start justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-[#1E293B] truncate">{log.summary}</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {log.actorEmail} · {log.action}
                    </p>
                  </div>
                  <span className="text-[10px] text-slate-400 shrink-0 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {new Date(log.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
