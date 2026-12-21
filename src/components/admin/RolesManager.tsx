import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { KeyRound, Plus, ShieldCheck, Trash2, UserPlus, Users } from 'lucide-react';
import type { AdminPermission, AdminRole, AdminUser } from '../../types/smb';
import { PasswordInput } from './PasswordInput';

const ALL_PERMISSIONS: { id: AdminPermission; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'inquiries', label: 'Inquiries / RFQs' },
  { id: 'comingSoon', label: 'Coming Soon' },
  { id: 'settings', label: 'Settings & Hero' },
  { id: 'seo', label: 'SEO Manager' },
  { id: 'about', label: 'About Page' },
  { id: 'services', label: 'Services' },
  { id: 'manpower', label: 'Manpower Trades' },
  { id: 'certifications', label: 'Documents & ISO' },
  { id: 'clients', label: 'Our Clients' },
  { id: 'team', label: 'Key Contacts' },
  { id: 'sections', label: 'Page Content' },
  { id: 'roles', label: 'Users & Roles' },
  { id: 'security', label: 'Security' },
];

interface Props {
  currentUsername: string | null;
  apiCall: <T = unknown>(url: string, init?: RequestInit) => Promise<T>;
  onSaved: (msg: string) => void;
  onError: (msg: string) => void;
}

const inputCls =
  'w-full px-3 py-2 text-sm border border-[#E2E7F0] rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#1B3E7A]';
const labelCls = 'block text-xs font-semibold text-[#121B33] mb-1';

export function RolesManager({ currentUsername, apiCall, onSaved, onError }: Props) {
  const [roles, setRoles] = useState<AdminRole[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);

  // Add User form
  const [newUsername, setNewUsername] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserRoleId, setNewUserRoleId] = useState('editor');
  const [creatingUser, setCreatingUser] = useState(false);

  // Reset Password inline state
  const [resetUserId, setResetUserId] = useState<number | null>(null);
  const [resetPassword, setResetPassword] = useState('');

  // Create/Edit Role form
  const [editingRoleId, setEditingRoleId] = useState<string | null>(null);
  const [showRoleForm, setShowRoleForm] = useState(false);
  const [roleName, setRoleName] = useState('');
  const [roleDesc, setRoleDesc] = useState('');
  const [rolePerms, setRolePerms] = useState<AdminPermission[]>(['overview', 'inquiries']);
  const [savingRole, setSavingRole] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [r, u] = await Promise.all([
        apiCall<AdminRole[]>('/api/admin/roles'),
        apiCall<AdminUser[]>('/api/admin/users'),
      ]);
      setRoles(r);
      setUsers(u);
      if (r.length > 0 && !r.some((x) => x.id === newUserRoleId)) {
        setNewUserRoleId(r[0].id);
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to load users and roles.');
    } finally {
      setLoading(false);
    }
  }, [apiCall, newUserRoleId, onError]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleAddUser = async (e: FormEvent) => {
    e.preventDefault();
    setCreatingUser(true);
    try {
      const created = await apiCall<AdminUser>('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify({
          username: newUsername.trim(),
          password: newUserPassword,
          roleId: newUserRoleId,
        }),
      });
      setUsers((prev) => [...prev, created]);
      setNewUsername('');
      setNewUserPassword('');
      onSaved(`Admin user "${created.username}" added.`);
      loadAll();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to add admin user.');
    } finally {
      setCreatingUser(false);
    }
  };

  const handleChangeUserRole = async (userId: number, roleId: string) => {
    try {
      const updated = await apiCall<AdminUser>(`/api/admin/users/${userId}`, {
        method: 'PUT',
        body: JSON.stringify({ roleId }),
      });
      setUsers((prev) => prev.map((u) => (u.id === userId ? updated : u)));
      onSaved('User role updated.');
      loadAll();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to update user role.');
    }
  };

  const handleResetUserPassword = async (userId: number) => {
    if (resetPassword.length < 8) {
      onError('New password must be at least 8 characters long.');
      return;
    }
    try {
      await apiCall(`/api/admin/users/${userId}`, {
        method: 'PUT',
        body: JSON.stringify({ password: resetPassword }),
      });
      setResetUserId(null);
      setResetPassword('');
      onSaved('User password updated.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to reset password.');
    }
  };

  const handleDeleteUser = async (user: AdminUser) => {
    try {
      await apiCall(`/api/admin/users/${user.id}`, { method: 'DELETE' });
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
      onSaved(`Admin user "${user.username}" removed.`);
      loadAll();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to delete user.');
    }
  };

  const startNewRole = () => {
    setEditingRoleId(null);
    setRoleName('');
    setRoleDesc('');
    setRolePerms(['overview', 'inquiries']);
    setShowRoleForm(true);
  };

  const startEditRole = (role: AdminRole) => {
    setEditingRoleId(role.id);
    setRoleName(role.name);
    setRoleDesc(role.description);
    setRolePerms(role.permissions);
    setShowRoleForm(true);
  };

  const togglePerm = (perm: AdminPermission) => {
    setRolePerms((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm],
    );
  };

  const handleSaveRole = async (e: FormEvent) => {
    e.preventDefault();
    if (!roleName.trim()) {
      onError('Role name is required.');
      return;
    }
    setSavingRole(true);
    try {
      if (editingRoleId) {
        await apiCall<AdminRole>(`/api/admin/roles/${editingRoleId}`, {
          method: 'PUT',
          body: JSON.stringify({
            name: roleName.trim(),
            description: roleDesc.trim(),
            permissions: rolePerms,
          }),
        });
        onSaved('Role updated.');
      } else {
        await apiCall<AdminRole>('/api/admin/roles', {
          method: 'POST',
          body: JSON.stringify({
            name: roleName.trim(),
            description: roleDesc.trim(),
            permissions: rolePerms,
          }),
        });
        onSaved('New role created.');
      }
      setShowRoleForm(false);
      setEditingRoleId(null);
      loadAll();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to save role.');
    } finally {
      setSavingRole(false);
    }
  };

  const handleDeleteRole = async (role: AdminRole) => {
    try {
      await apiCall(`/api/admin/roles/${role.id}`, { method: 'DELETE' });
      onSaved(`Role "${role.name}" deleted.`);
      loadAll();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to delete role.');
    }
  };

  if (loading) {
    return <p className="text-sm text-[#4B5973]">Loading users and roles...</p>;
  }

  return (
    <div className="space-y-8 max-w-5xl">
      <div>
        <h2 className="text-xl font-bold text-[#0B112B]">Admin Users &amp; Roles</h2>
        <p className="text-xs text-[#4B5973] mt-1">
          Create custom roles with specific permissions and assign them to admin users.
        </p>
      </div>

      {/* SECTION 1: Admin Users */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-[#1B3E7A]" />
          <h3 className="text-base font-bold text-[#0B112B]">Admin Users</h3>
        </div>

        {/* Add User Form */}
        <form
          onSubmit={handleAddUser}
          className="bg-white border border-[#E2E7F0] rounded-lg p-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
        >
          <div className="md:col-span-3">
            <label className={labelCls}>Username</label>
            <input
              type="text"
              required
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
              placeholder="e.g. editor-ali"
              className={inputCls}
            />
          </div>
          <div className="md:col-span-4">
            <label className={labelCls}>Password (min 8 chars)</label>
            <PasswordInput
              required
              minLength={8}
              value={newUserPassword}
              onChange={(e) => setNewUserPassword(e.target.value)}
              placeholder="Enter strong password"
              className={inputCls}
            />
          </div>
          <div className="md:col-span-3">
            <label className={labelCls}>Role</label>
            <select
              value={newUserRoleId}
              onChange={(e) => setNewUserRoleId(e.target.value)}
              className={inputCls}
            >
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            disabled={creatingUser}
            className="md:col-span-2 inline-flex items-center justify-center gap-1.5 py-2 px-3 text-sm font-semibold text-[#0B112B] bg-[#EAB308] hover:bg-[#D49F06] disabled:opacity-60 rounded-md"
          >
            <UserPlus className="w-4 h-4" />
            <span>{creatingUser ? 'Adding...' : 'Add User'}</span>
          </button>
        </form>

        {/* Users List */}
        <div className="bg-white border border-[#E2E7F0] rounded-lg divide-y divide-[#E2E7F0] overflow-hidden">
          {users.map((u) => {
            const isSelf = u.username === currentUsername;
            return (
              <div key={u.id} className="p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#0B112B] flex items-center gap-2">
                      <span>{u.username}</span>
                      {isSelf && (
                        <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          You
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-[#4B5973] mt-0.5">
                      Role: <span className="font-semibold text-[#1B3E7A]">{u.roleName}</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <select
                      value={u.roleId}
                      onChange={(e) => handleChangeUserRole(u.id, e.target.value)}
                      className="px-2.5 py-1.5 text-xs font-medium border border-[#E2E7F0] rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#1B3E7A]"
                    >
                      {roles.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => {
                        setResetUserId(resetUserId === u.id ? null : u.id);
                        setResetPassword('');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#1B3E7A] border border-[#E2E7F0] hover:border-[#1B3E7A] rounded-md"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>Reset Password</span>
                    </button>

                    {!isSelf && (
                      <button
                        type="button"
                        onClick={() => handleDeleteUser(u)}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded-md"
                        aria-label={`Delete ${u.username}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {resetUserId === u.id && (
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E2E7F0]">
                    <PasswordInput
                      value={resetPassword}
                      onChange={(e) => setResetPassword(e.target.value)}
                      placeholder="New password (min 8 chars)"
                      wrapperClassName="w-64"
                      className="w-full px-3 py-1.5 text-xs border border-[#E2E7F0] rounded-md"
                    />
                    <button
                      type="button"
                      onClick={() => handleResetUserPassword(u.id)}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-[#1B3E7A] hover:bg-[#0B112B] rounded-md"
                    >
                      Save Password
                    </button>
                    <button
                      type="button"
                      onClick={() => setResetUserId(null)}
                      className="px-2 py-1.5 text-xs text-[#4B5973]"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION 2: Roles & Permissions */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#1B3E7A]" />
            <h3 className="text-base font-bold text-[#0B112B]">Roles &amp; Permissions</h3>
          </div>
          <button
            type="button"
            onClick={startNewRole}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1B3E7A] hover:bg-[#0B112B] rounded-md"
          >
            <Plus className="w-4 h-4" />
            <span>Create Role</span>
          </button>
        </div>

        {showRoleForm && (
          <form
            onSubmit={handleSaveRole}
            className="bg-white border border-[#1B3E7A]/40 rounded-lg p-5 space-y-4"
          >
            <h4 className="text-sm font-bold text-[#0B112B]">
              {editingRoleId ? 'Edit Role' : 'New Custom Role'}
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Role Name</label>
                <input
                  type="text"
                  required
                  value={roleName}
                  onChange={(e) => setRoleName(e.target.value)}
                  placeholder="e.g. HR Manager"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Description</label>
                <input
                  type="text"
                  value={roleDesc}
                  onChange={(e) => setRoleDesc(e.target.value)}
                  placeholder="Short description of this role's access"
                  className={inputCls}
                />
              </div>
            </div>

            <div>
              <label className={labelCls}>Permissions</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 pt-1">
                {ALL_PERMISSIONS.map((perm) => (
                  <label
                    key={perm.id}
                    className="flex items-center gap-2 text-xs font-medium text-[#121B33] cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={rolePerms.includes(perm.id)}
                      disabled={editingRoleId === 'super_admin'}
                      onChange={() => togglePerm(perm.id)}
                      className="w-4 h-4 accent-[#1B3E7A]"
                    />
                    <span>{perm.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowRoleForm(false)}
                className="px-4 py-2 text-xs text-[#4B5973] hover:text-[#0B112B]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingRole}
                className="px-5 py-2 text-xs font-semibold text-white bg-[#1B3E7A] hover:bg-[#0B112B] disabled:opacity-60 rounded-md"
              >
                {savingRole ? 'Saving...' : 'Save Role'}
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {roles.map((r) => (
            <div
              key={r.id}
              className="bg-white border border-[#E2E7F0] rounded-lg p-4 space-y-3 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[#0B112B] flex items-center gap-2">
                      <span>{r.name}</span>
                      {r.isSystem && (
                        <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                          System
                        </span>
                      )}
                    </p>
                    {r.description && (
                      <p className="text-xs text-[#4B5973] mt-0.5">{r.description}</p>
                    )}
                  </div>
                  <span className="text-xs font-mono-num text-[#4B5973] shrink-0">
                    {r.userCount ?? 0} user{(r.userCount ?? 0) === 1 ? '' : 's'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {r.permissions.map((p) => (
                    <span
                      key={p}
                      className="text-[10px] font-medium px-2 py-0.5 rounded bg-[#F5F7FA] border border-[#E2E7F0] text-[#1B3E7A]"
                    >
                      {ALL_PERMISSIONS.find((x) => x.id === p)?.label ?? p}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E2E7F0]">
                <button
                  type="button"
                  onClick={() => startEditRole(r)}
                  className="px-3 py-1 text-xs font-semibold text-[#1B3E7A] border border-[#E2E7F0] hover:border-[#1B3E7A] rounded-md"
                >
                  Edit
                </button>
                {!r.isSystem && (
                  <button
                    type="button"
                    onClick={() => handleDeleteRole(r)}
                    className="p-1 text-red-600 hover:bg-red-50 rounded-md"
                    aria-label={`Delete role ${r.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
