import React, { useMemo, useState } from 'react';
import {
  ShieldCheck,
  Search,
  Trash2,
  RefreshCw,
  AlertTriangle,
  X,
  Plus,
  Lock,
} from 'lucide-react';
import type { UserAccount, UserRole, UserStatus } from '../../types';
import { maskEmail } from '../../types';
import {
  ALL_ADMIN_PERMISSION_META,
  DEFAULT_ADMIN_PERMISSIONS_CLIENT,
} from '../../constants/cmsDefaults';
import { saveAdminPermissionsApi } from '../../services/adminApi';

interface AdminPermissionsSectionProps {
  usersList: UserAccount[];
  isMasterAdmin: boolean;
  onAddNewUserAccount: (
    email: string,
    name: string,
    role: UserRole,
    status?: UserStatus,
    school?: string
  ) => Promise<void>;
  onGrantUserStatus: (userId: string, newStatus: UserStatus) => Promise<void>;
  onPromoteUserRole: (userId: string, newRole: UserRole, newStatus?: UserStatus) => Promise<void>;
  onRemoveUserAccount: (userId: string) => Promise<void>;
  onRefreshUsers?: () => Promise<any>;
  showToast: (message: string, icon?: string) => void;
}

export const AdminPermissionsSection: React.FC<AdminPermissionsSectionProps> = ({
  usersList,
  isMasterAdmin,
  onAddNewUserAccount,
  onGrantUserStatus,
  onPromoteUserRole,
  onRemoveUserAccount,
  onRefreshUsers,
  showToast,
}) => {
  const [isAddingUser, setIsAddingUser] = useState(false);
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserName, setNewUserName] = useState('');
  const [newUserRole, setNewUserRole] = useState<'admin' | 'maker' | 'customer'>('maker');
  const [newUserStatus, setNewUserStatus] = useState<'approved' | 'pending'>('approved');
  const [newUserStudio, setNewUserStudio] = useState('');
  const [isAuthorizing, setIsAuthorizing] = useState(false);

  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'master_admin' | 'admin' | 'maker' | 'customer'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'approved' | 'pending' | 'rejected'>('all');
  const [roleDrafts, setRoleDrafts] = useState<Record<string, UserRole>>({});
  const [applyingRoleId, setApplyingRoleId] = useState<string | null>(null);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);
  const [refreshingUsers, setRefreshingUsers] = useState(false);

  // Co-Admin Granular Permissions Drawer
  const [permModalUser, setPermModalUser] = useState<UserAccount | null>(null);
  const [permDraft, setPermDraft] = useState<Record<string, boolean>>({});
  const [savingPerms, setSavingPerms] = useState(false);

  // User Deletion modal
  const [deletingUserModal, setDeletingUserModal] = useState<UserAccount | null>(null);
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);
  const [isDeletingUser, setIsDeletingUser] = useState(false);

  const filteredUsers = useMemo(() => {
    return usersList.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (statusFilter !== 'all' && (u.status || 'approved') !== statusFilter) return false;
      if (userSearch.trim()) {
        const q = userSearch.trim().toLowerCase();
        return (
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          (u.school || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [usersList, roleFilter, statusFilter, userSearch]);

  const handleAuthorizeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserEmail.trim()) return;
    setIsAuthorizing(true);
    try {
      await onAddNewUserAccount(
        newUserEmail.trim().toLowerCase(),
        newUserName.trim() || newUserEmail.split('@')[0],
        newUserRole,
        newUserStatus,
        newUserStudio.trim()
      );
      setNewUserEmail('');
      setNewUserName('');
      setNewUserStudio('');
      setIsAddingUser(false);
    } catch (err: any) {
      showToast(err.message || 'Authorization failed.', 'alert-circle');
    } finally {
      setIsAuthorizing(false);
    }
  };

  const openPermMatrix = (u: UserAccount) => {
    setPermModalUser(u);
    const merged: Record<string, boolean> = { ...DEFAULT_ADMIN_PERMISSIONS_CLIENT };
    if (u.adminPermissions) {
      for (const [k, v] of Object.entries(u.adminPermissions)) {
        merged[k] = Boolean(v);
      }
    }
    setPermDraft(merged);
  };

  const handleSavePermissions = async () => {
    if (!permModalUser) return;
    setSavingPerms(true);
    try {
      await saveAdminPermissionsApi({
        userId: permModalUser.id,
        email: permModalUser.email,
        permissions: permDraft,
      });
      await onRefreshUsers?.();
      showToast(`Saved granular Co-Admin permissions for ${permModalUser.name}!`, 'shield-check');
      setPermModalUser(null);
    } catch (err: any) {
      showToast(err.message || 'Failed to update permissions.', 'alert-circle');
    } finally {
      setSavingPerms(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-6 md:p-8 border border-[#e7e0d8] shadow-xs space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#e7e0d8]">
        <div>
          <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#C85A32]" />
            Admin Users, Role Authorization &amp; RBAC Matrix ({usersList.length})
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Authorize emails, persist user roles in Supabase, and configure granular section permissions for Co-Admins.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {onRefreshUsers && (
            <button
              type="button"
              disabled={refreshingUsers}
              onClick={async () => {
                setRefreshingUsers(true);
                try {
                  await onRefreshUsers();
                  showToast('User directory refreshed from database.', 'refresh-cw');
                } finally {
                  setRefreshingUsers(false);
                }
              }}
              className="p-2 rounded-xl border border-[#e7e0d8] hover:bg-[#FAF9F6] text-slate-600 cursor-pointer"
              title="Refresh users from Supabase"
            >
              <RefreshCw className={`w-4 h-4 ${refreshingUsers ? 'animate-spin' : ''}`} />
            </button>
          )}
          {isMasterAdmin && (
            <button
              type="button"
              onClick={() => setIsAddingUser((v) => !v)}
              className="px-4 py-2 rounded-xl bg-[#C85A32] hover:bg-[#b04a25] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{isAddingUser ? 'Close Form' : 'Authorize New Email'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Pre-Authorize New Email Drawer */}
      {isMasterAdmin && isAddingUser && (
        <form
          onSubmit={handleAuthorizeSubmit}
          className="p-5 rounded-2xl bg-[#FAF9F6] border border-[#C85A32]/40 space-y-3 text-xs"
        >
          <h3 className="font-black text-slate-900 text-sm">Authorize User Email Pre-Login</h3>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            <input
              type="email"
              required
              value={newUserEmail}
              onChange={(e) => setNewUserEmail(e.target.value)}
              placeholder="name@example.com"
              className="px-3 py-2 rounded-xl bg-white border border-slate-300"
            />
            <input
              type="text"
              value={newUserName}
              onChange={(e) => setNewUserName(e.target.value)}
              placeholder="Full Name"
              className="px-3 py-2 rounded-xl bg-white border border-slate-300"
            />
            <select
              value={newUserRole}
              onChange={(e) => setNewUserRole(e.target.value as any)}
              className="px-3 py-2 rounded-xl bg-white border border-slate-300 font-bold"
            >
              <option value="maker">Maker</option>
              <option value="admin">Co-Admin</option>
              <option value="customer">Customer</option>
            </select>
            <select
              value={newUserStatus}
              onChange={(e) => setNewUserStatus(e.target.value as any)}
              className="px-3 py-2 rounded-xl bg-white border border-slate-300 font-bold"
            >
              <option value="approved">Approved</option>
              <option value="pending">Pending</option>
            </select>
            <div className="flex gap-2">
              <input
                type="text"
                value={newUserStudio}
                onChange={(e) => setNewUserStudio(e.target.value)}
                placeholder="Studio (Optional)"
                className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-white border border-slate-300"
              />
              <button
                type="submit"
                disabled={isAuthorizing}
                className="bg-[#1E293B] text-white px-4 py-2 rounded-xl font-bold hover:bg-[#C85A32] cursor-pointer shrink-0"
              >
                {isAuthorizing ? '...' : 'Save'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Filters & Search */}
      <div className="flex flex-col lg:flex-row gap-3 items-center justify-between">
        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          <div className="flex flex-wrap items-center gap-1 bg-[#FAF9F6] border border-[#e7e0d8] p-1 rounded-2xl text-xs font-bold">
            <span className="text-[10px] text-slate-400 px-2 uppercase font-black">Role:</span>
            {(['all', 'master_admin', 'admin', 'maker', 'customer'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`px-3 py-1 rounded-xl transition cursor-pointer ${
                  roleFilter === r ? 'bg-[#C85A32] text-white shadow-xs' : 'text-slate-600'
                }`}
              >
                {r === 'master_admin' ? 'Master' : r === 'admin' ? 'Co-Admin' : r.charAt(0).toUpperCase() + r.slice(1)}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 bg-[#FAF9F6] border border-[#e7e0d8] p-1 rounded-2xl text-xs font-bold">
            <span className="text-[10px] text-slate-400 px-2 uppercase font-black">Status:</span>
            {(['all', 'approved', 'pending', 'rejected'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1 rounded-xl capitalize transition cursor-pointer ${
                  statusFilter === s ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={userSearch}
            onChange={(e) => setUserSearch(e.target.value)}
            placeholder="Search name, email, studio..."
            className="w-full pl-10 pr-4 py-2 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8] text-xs"
          />
        </div>
      </div>

      {/* User Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredUsers.map((u) => {
          const isPrimaryOwner = u.email.toLowerCase() === 'ssumollah@gmail.com';
          const isTargetMaster = isPrimaryOwner || u.role === 'master_admin';
          const isTargetAdmin = u.role === 'admin';
          const isTargetMaker = u.role === 'maker';
          const userStat = u.status || 'approved';
          const draftRole = roleDrafts[u.id] || u.role;
          const isRoleBusy = applyingRoleId === u.id;
          const isStatusBusy = updatingStatusId === u.id;
          const enabledPermCount = isTargetAdmin
            ? Object.values(u.adminPermissions || DEFAULT_ADMIN_PERMISSIONS_CLIENT).filter(Boolean).length
            : 0;

          return (
            <div
              key={u.id}
              className="p-5 rounded-2xl border border-[#e7e0d8] bg-[#FAF9F6] hover:bg-white transition space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="font-extrabold text-slate-900 text-sm">{u.name}</h4>
                    <span
                      className={`text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase ${
                        isTargetMaster
                          ? 'bg-amber-400 text-amber-950'
                          : isTargetAdmin
                          ? 'bg-slate-900 text-white'
                          : isTargetMaker
                          ? 'bg-[#C85A32] text-white'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {isTargetMaster ? 'Master Admin' : isTargetAdmin ? 'Co-Admin' : u.role}
                    </span>
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase ${
                        userStat === 'approved'
                          ? 'bg-emerald-100 text-emerald-800'
                          : userStat === 'pending'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {userStat}
                    </span>
                    {u.isActive === false && (
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-full uppercase bg-rose-100 text-rose-800">
                        Suspended
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-mono mt-1 text-slate-500">
                    {isPrimaryOwner ? 'Master Admin (Protected Email)' : maskEmail(u.email)}
                  </p>
                  {u.school && <p className="text-xs text-slate-600 mt-1">{u.school}</p>}
                  {isTargetAdmin && (
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Co-Admin Sections Enabled: <strong>{enabledPermCount} / {ALL_ADMIN_PERMISSION_META.length}</strong>
                    </p>
                  )}
                </div>

                {!isPrimaryOwner && isMasterAdmin && (
                  <button
                    type="button"
                    disabled={deletingUserId === u.id}
                    onClick={() => setDeletingUserModal(u)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                    title="Delete user account"
                  >
                    {deletingUserId === u.id ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                  </button>
                )}
              </div>

              {isPrimaryOwner ? (
                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold">
                  <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Primary Platform Owner · All 19 Sections Permanently Enabled</span>
                </div>
              ) : isMasterAdmin ? (
                <div className="pt-2 border-t border-[#e7e0d8] space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={draftRole}
                      disabled={isRoleBusy || isStatusBusy}
                      onChange={(e) =>
                        setRoleDrafts((prev) => ({ ...prev, [u.id]: e.target.value as UserRole }))
                      }
                      className="text-xs font-bold px-3 py-1.5 rounded-xl border border-slate-300 bg-white"
                    >
                      <option value="customer">Customer</option>
                      <option value="maker">Maker</option>
                      <option value="admin">Admin (Co-Admin)</option>
                      <option value="master_admin">Master Admin</option>
                    </select>
                    <button
                      type="button"
                      disabled={!roleDrafts[u.id] || roleDrafts[u.id] === u.role || isRoleBusy || isStatusBusy}
                      onClick={async () => {
                        const targetRole = roleDrafts[u.id];
                        if (!targetRole || targetRole === u.role) return;
                        setApplyingRoleId(u.id);
                        try {
                          const targetStatus: UserStatus = userStat === 'rejected' ? 'approved' : userStat;
                          await onPromoteUserRole(u.id, targetRole, targetStatus);
                          setRoleDrafts((prev) => {
                            const c = { ...prev };
                            delete c[u.id];
                            return c;
                          });
                        } catch {
                          // Toast handled by parent handler; keep draft selected so user sees error state
                        } finally {
                          setApplyingRoleId(null);
                        }
                      }}
                      className="px-3 py-1.5 rounded-xl bg-[#C85A32] hover:bg-[#b04a25] disabled:opacity-40 text-white font-bold cursor-pointer inline-flex items-center gap-1"
                    >
                      {isRoleBusy && <RefreshCw className="w-3 h-3 animate-spin" />}
                      <span>{isRoleBusy ? 'Saving...' : 'Apply Role'}</span>
                    </button>

                    <select
                      value={userStat}
                      disabled={isRoleBusy || isStatusBusy}
                      onChange={async (e) => {
                        const nextStat = e.target.value as UserStatus;
                        setUpdatingStatusId(u.id);
                        try {
                          await onGrantUserStatus(u.id, nextStat);
                        } catch {
                          // Error toast shown by onGrantUserStatus
                        } finally {
                          setUpdatingStatusId(null);
                        }
                      }}
                      className="text-xs font-bold px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white disabled:opacity-50"
                    >
                      <option value="approved">Approved</option>
                      <option value="pending">Pending</option>
                      <option value="rejected">Rejected / Suspended</option>
                    </select>

                    {isTargetAdmin && (
                      <button
                        type="button"
                        onClick={() => openPermMatrix(u)}
                        className="ml-auto px-3 py-1.5 rounded-xl bg-[#1E293B] hover:bg-[#C85A32] text-white font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Lock className="w-3 h-3" />
                        <span>Section Permissions</span>
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-[11px] text-slate-500 italic">
                  Role and Co-Admin permission changes require Master Admin sign-in.
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Co-Admin Granular Permissions Modal */}
      {permModalUser && (
        <div
          className="fixed inset-0 z-[90] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !savingPerms) setPermModalUser(null);
          }}
        >
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 space-y-5 shadow-2xl border border-[#e7e0d8] max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-[#e7e0d8] pb-3">
              <div>
                <span className="text-[10px] font-black uppercase text-[#C85A32]">Granular RBAC Access</span>
                <h3 className="text-lg font-black text-[#1E293B]">
                  Permissions for {permModalUser.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPermModalUser(null)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2.5 pr-1 text-xs">
              {ALL_ADMIN_PERMISSION_META.map((item) => {
                const checked = Boolean(permDraft[item.key]);
                return (
                  <label
                    key={item.key}
                    className={`p-3 rounded-xl border flex items-start gap-2.5 cursor-pointer ${
                      checked ? 'bg-orange-50/70 border-[#C85A32]/50' : 'bg-[#FAF9F6] border-[#e7e0d8]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => setPermDraft({ ...permDraft, [item.key]: e.target.checked })}
                      className="mt-0.5 accent-[#C85A32]"
                    />
                    <div>
                      <p className="font-bold text-[#1E293B]">{item.label}</p>
                      <p className="text-[11px] text-slate-500">{item.description}</p>
                    </div>
                  </label>
                );
              })}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#e7e0d8]">
              <button
                type="button"
                onClick={() => setPermModalUser(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingPerms}
                onClick={handleSavePermissions}
                className="px-5 py-2 rounded-xl bg-[#C85A32] hover:bg-[#b04a25] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {savingPerms ? 'Saving...' : 'Save Permissions'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* User Deletion Modal */}
      {deletingUserModal && (
        <div
          className="fixed inset-0 z-[90] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isDeletingUser) setDeletingUserModal(null);
          }}
        >
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-5 border border-red-200 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-black text-slate-900">Confirm User Deletion</h3>
              </div>
              <button
                type="button"
                onClick={() => setDeletingUserModal(null)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Permanently remove account <strong>{deletingUserModal.name}</strong> ({maskEmail(deletingUserModal.email)})? Financial order records will remain safely archived.
            </p>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingUserModal(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeletingUser}
                onClick={async () => {
                  setIsDeletingUser(true);
                  setDeletingUserId(deletingUserModal.id);
                  try {
                    await onRemoveUserAccount(deletingUserModal.id);
                  } catch (err: any) {
                    showToast(err.message || 'Failed to delete user.', 'alert-circle');
                  } finally {
                    setIsDeletingUser(false);
                    setDeletingUserId(null);
                    setDeletingUserModal(null);
                  }
                }}
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
              >
                {isDeletingUser ? 'Deleting...' : 'Permanently Delete User'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
