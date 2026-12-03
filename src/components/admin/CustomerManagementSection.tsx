import React, { useEffect, useMemo, useState } from 'react';
import { Users, Search, RefreshCw, AlertCircle, MapPin, ShoppingBag } from 'lucide-react';
import { AdminCustomerSummary, fetchAdminCustomers } from '../../services/adminApi';

interface CustomerManagementSectionProps {
  currencySymbol?: string;
}

export const CustomerManagementSection: React.FC<CustomerManagementSectionProps> = ({
  currencySymbol = '₹',
}) => {
  const [customers, setCustomers] = useState<AdminCustomerSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const loadCustomers = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchAdminCustomers();
      setCustomers(list);
    } catch (err: any) {
      setError(err.message || 'Could not load customers.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q)
    );
  }, [customers, search]);

  return (
    <div className="bg-white rounded-3xl p-6 md:p-8 border border-[#e7e0d8] shadow-xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#e7e0d8] pb-4">
        <div>
          <h2 className="text-xl font-black text-[#1E293B] flex items-center gap-2">
            <Users className="w-5 h-5 text-[#C85A32]" />
            Customer Directory &amp; Order Lifetime Value ({customers.length})
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Registered accounts and guest checkout patrons aggregated with verified order totals.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, city..."
              className="pl-9 pr-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#e7e0d8] text-xs w-56 focus:outline-hidden focus:border-[#C85A32]"
            />
          </div>
          <button
            type="button"
            onClick={loadCustomers}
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

      {loading && customers.length === 0 ? (
        <p className="text-xs text-slate-500 py-8 text-center">Loading customer records...</p>
      ) : filtered.length === 0 ? (
        <p className="text-xs text-slate-500 py-8 text-center">No customer records found.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF9F6] text-slate-500 font-extrabold uppercase tracking-wider border-b border-[#e7e0d8]">
              <tr>
                <th className="py-3 px-4">Patron</th>
                <th className="py-3 px-4">Account Role</th>
                <th className="py-3 px-4">City / Destination</th>
                <th className="py-3 px-4">Orders</th>
                <th className="py-3 px-4">Lifetime Spend</th>
                <th className="py-3 px-4">Last Order</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e7e0d8]">
              {filtered.map((c) => (
                <tr key={c.id + c.email} className="hover:bg-[#FAF9F6]/70">
                  <td className="py-3 px-4">
                    <p className="font-bold text-[#1E293B]">{c.name}</p>
                    <p className="text-[11px] font-mono text-slate-500">{c.email}</p>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold uppercase text-[10px]">
                      {c.role}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-600">
                    {c.city ? (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#C85A32]" />
                        {c.city}
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="py-3 px-4 font-bold text-slate-800">
                    <span className="inline-flex items-center gap-1">
                      <ShoppingBag className="w-3.5 h-3.5 text-slate-400" />
                      {c.ordersCount}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-black text-[#C85A32] tabular-nums">
                    {currencySymbol}{Math.round(c.totalSpent).toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 px-4 text-slate-500">
                    {c.lastOrderAt
                      ? new Date(c.lastOrderAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })
                      : 'No orders yet'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
