import React, { useState } from 'react';
import {
  LayoutDashboard,
  Package,
  Layers,
  Home,
  FileText,
  Hammer,
  ClipboardCheck,
  ShoppingBag,
  Users,
  Star,
  Ticket,
  Truck,
  CreditCard,
  Mail,
  Globe,
  FolderOpen,
  Settings,
  ShieldCheck,
  History,
  Menu,
  X,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type { AdminPermissionKey } from '../../types';

export interface SidebarSectionItem {
  key: AdminPermissionKey;
  label: string;
  group: string;
  icon: React.FC<{ className?: string }>;
}

export const ADMIN_SIDEBAR_SECTIONS: SidebarSectionItem[] = [
  { key: 'overview', label: 'Overview', group: 'Core Operations', icon: LayoutDashboard },
  { key: 'products', label: 'Product Catalog', group: 'Core Operations', icon: Package },
  { key: 'orders', label: 'Orders Management', group: 'Core Operations', icon: ShoppingBag },
  { key: 'makers', label: 'Maker Management', group: 'Makers & Community', icon: Hammer },
  { key: 'applications', label: 'Maker Applications', group: 'Makers & Community', icon: ClipboardCheck },
  { key: 'customers', label: 'Customer Management', group: 'Makers & Community', icon: Users },
  { key: 'reviews', label: 'Reviews & Ratings', group: 'Makers & Community', icon: Star },
  { key: 'categories_collections', label: 'Categories & Collections', group: 'Storefront & CMS', icon: Layers },
  { key: 'homepage', label: 'Homepage Editor', group: 'Storefront & CMS', icon: Home },
  { key: 'cms', label: 'Website Content / CMS', group: 'Storefront & CMS', icon: FileText },
  { key: 'media', label: 'Media Library', group: 'Storefront & CMS', icon: FolderOpen },
  { key: 'seo', label: 'SEO Management', group: 'Storefront & CMS', icon: Globe },
  { key: 'promotions', label: 'Promotions & Coupons', group: 'Commerce & Support', icon: Ticket },
  { key: 'shipping', label: 'Shipping Management', group: 'Commerce & Support', icon: Truck },
  { key: 'payments', label: 'Payment Management', group: 'Commerce & Support', icon: CreditCard },
  { key: 'email_support', label: 'Email & Support Settings', group: 'Commerce & Support', icon: Mail },
  { key: 'settings', label: 'Global Website Settings', group: 'System & Access', icon: Settings },
  { key: 'permissions', label: 'Admin Users & Permissions', group: 'System & Access', icon: ShieldCheck },
  { key: 'activity_logs', label: 'Activity Logs', group: 'System & Access', icon: History },
];

interface AdminLayoutProps {
  activeSection: AdminPermissionKey;
  onSelectSection: (section: AdminPermissionKey) => void;
  allowedSections: AdminPermissionKey[];
  isMasterAdmin: boolean;
  badges?: Partial<Record<AdminPermissionKey, number | string>>;
  siteName?: string;
  currencySymbol?: string;
  totalRevenue: number;
  makerSharePaid: number;
  makerEarningPercent: number;
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  activeSection,
  onSelectSection,
  allowedSections,
  isMasterAdmin,
  badges = {},
  siteName = 'ArtisansKart',
  currencySymbol = '₹',
  totalRevenue,
  makerSharePaid,
  makerEarningPercent,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const visibleSections = ADMIN_SIDEBAR_SECTIONS.filter((s) => allowedSections.includes(s.key));
  const groups = Array.from(new Set(visibleSections.map((s) => s.group)));
  const currentMeta = ADMIN_SIDEBAR_SECTIONS.find((s) => s.key === activeSection);

  const renderSidebarNav = () => (
    <nav className="space-y-5" aria-label="Master Admin Sidebar">
      {groups.map((group) => (
        <div key={group} className="space-y-1">
          <p className="px-3 text-[10px] font-black uppercase tracking-widest text-slate-400">
            {group}
          </p>
          {visibleSections
            .filter((s) => s.group === group)
            .map((item) => {
              const Icon = item.icon;
              const isActive = item.key === activeSection;
              const badge = badges[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    onSelectSection(item.key);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    isActive
                      ? 'bg-[#C85A32] text-white shadow-xs'
                      : 'text-slate-700 hover:bg-[#FAF9F6] hover:text-[#1E293B]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-500'}`} />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {badge !== undefined && badge !== '' && Number(badge) !== 0 && (
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded-full shrink-0 ${
                        isActive ? 'bg-white/20 text-white' : 'bg-[#FAF9F6] border border-[#e7e0d8] text-slate-700'
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
        </div>
      ))}
    </nav>
  );

  return (
    <div className="max-w-[1440px] mx-auto px-4 md:px-6 lg:px-8 py-6 md:py-8 space-y-6">
      {/* Top Control Header */}
      <div className="bg-[#1E293B] text-white rounded-3xl p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5 shadow-lg border border-slate-800">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-[#C85A32] text-white text-[11px] font-extrabold px-3 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              {isMasterAdmin ? 'Master Admin Control Center' : 'Co-Admin Control Center'}
            </span>
            <span className="bg-emerald-500/20 text-emerald-300 text-[11px] font-bold px-2.5 py-0.5 rounded-full border border-emerald-500/30">
              Live Sync Enabled
            </span>
            <Link
              to="/"
              className="text-[11px] font-semibold text-slate-300 hover:text-white inline-flex items-center gap-1 ml-1"
            >
              View Live Storefront <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            {siteName} Operations &amp; CMS
          </h1>
          <p className="text-slate-300 text-xs sm:text-sm max-w-2xl">
            Manage catalog, independent makers, storefront CMS pages, collections, shipping, payments, SEO, support inbox, and RBAC security.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 bg-slate-800/85 p-3.5 rounded-2xl border border-slate-700 shrink-0">
          <div className="pr-3 border-r border-slate-700">
            <span className="text-[10px] uppercase tracking-wider text-slate-400 block font-bold">Total Order Revenue</span>
            <span className="text-xl sm:text-2xl font-black text-white tabular-nums">
              {currencySymbol}{Math.round(totalRevenue).toLocaleString('en-IN')}
            </span>
          </div>
          <div>
            <span className="text-[10px] uppercase tracking-wider text-[#E6A373] block font-bold">
              Maker Allocation ({makerEarningPercent}%)
            </span>
            <span className="text-xl sm:text-2xl font-black text-[#E6A373] tabular-nums">
              {currencySymbol}{Math.round(makerSharePaid).toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Bar */}
      <div className="lg:hidden flex items-center justify-between gap-3 bg-white border border-[#e7e0d8] rounded-2xl p-3.5 shadow-2xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[11px] font-bold uppercase text-slate-400">Section</span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="text-xs font-black text-[#1E293B] truncate">
            {currentMeta?.label || activeSection}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="px-3.5 py-2 rounded-xl bg-[#1E293B] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Menu className="w-4 h-4" />
          <span>Menu ({visibleSections.length})</span>
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-[85] bg-slate-900/60 backdrop-blur-xs lg:hidden flex"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <div className="w-72 max-w-[85vw] bg-white h-full overflow-y-auto p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#e7e0d8] pb-3">
              <span className="font-black text-sm text-[#1E293B]">Admin Sections</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderSidebarNav()}
          </div>
        </div>
      )}

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="hidden lg:block lg:col-span-3 sticky top-24 bg-white rounded-3xl border border-[#e7e0d8] p-4 shadow-xs max-h-[calc(100vh-7rem)] overflow-y-auto">
          {renderSidebarNav()}
        </aside>

        <section className="lg:col-span-9 min-w-0 space-y-6">
          {children}
        </section>
      </div>
    </div>
  );
};
