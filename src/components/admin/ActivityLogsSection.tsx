import React, { useEffect, useMemo, useState } from 'react';
import { History, Search, RefreshCw, AlertCircle, Clock } from 'lucide-react';
import type { AdminActivityLogItem } from '../../types';
import { fetchAdminActivityLogs } from '../../services/adminApi';

export const ActivityLogsSection: React.FC = () => {
  const [logs, setLogs] = useState<AdminActivityLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const loadLogs = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchAdminActivityLogs();
      setLogs(list);
    } catch (err: any) {
      setError(err.message || 'Could not load activity audit logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter(
      (l) =>
        l.summary.toLowerCase().includes(q) ||
        l.action.toLowerCase().includes(q) ||
        l.actorEmail.toLowerCase().includes(q) ||
        l.entityType.toLowerCase().includes(q) ||
        (l.targetUserId || '').toLowerCase().includes(q) ||
        (l.operationType || '').toLowerCase().includes(q)
    );
  }, [logs, search]);

  const formatDiffVal = (val: unknown) => {
    if (val === undefined || val === null) return '—';
    if (typeof val === 'string') return val;
    try {
      return JSON.stringify(val);
    } catch {
      return String(val);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-6 md:p-8 border border-[#e7e0d8] shadow-xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#e7e0d8] pb-4">
        <div>
          <h2 className="text-xl font-black text-[#1E293B] flex items-center gap-2">
            <History className="w-5 h-5 text-[#C85A32]" />
            Immutable Admin Activity Logs ({logs.length})
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Every role change, maker application decision, permission grant, catalog edit, and settings update recorded with actor &amp; state diff.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search action, actor, summary..."
              className="pl-9 pr-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#e7e0d8] text-xs w-56"
            />
          </div>
          <button
            type="button"
            onClick={loadLogs}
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

      {loading && logs.length === 0 ? (
        <p className="text-xs text-slate-500 py-8 text-center">Loading audit trail...</p>
      ) : filtered.length === 0 ? (
        <p className="text-xs text-slate-500 py-8 text-center">No activity logs recorded yet.</p>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((log) => (
            <div
              key={log.id}
              className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8] flex flex-col sm:flex-row sm:items-start justify-between gap-2 text-xs"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold text-[10px] px-2 py-0.5 rounded bg-[#1E293B] text-white">
                    {log.action}
                  </span>
                  {log.operationType && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#C85A32]/10 text-[#C85A32]">
                      {log.operationType}
                    </span>
                  )}
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
                    {log.entityType}
                  </span>
                  {log.targetUserId && (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                      Target: {log.targetUserId.slice(0, 18)}
                    </span>
                  )}
                </div>
                <p className="font-bold text-[#1E293B]">{log.summary}</p>
                {(log.previousValue !== undefined || log.newValue !== undefined) && (
                  <p className="text-[11px] font-mono text-slate-600 bg-white px-2.5 py-1 rounded-lg border border-slate-200 inline-block max-w-full overflow-x-auto">
                    {formatDiffVal(log.previousValue)} &rarr; {formatDiffVal(log.newValue)}
                  </p>
                )}
                <p className="text-[11px] text-slate-500">
                  Actor: <span className="font-mono">{log.actorEmail}</span> ({log.actorRole})
                </p>
              </div>
              <span className="text-[11px] text-slate-400 shrink-0 inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {new Date(log.createdAt).toLocaleString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
