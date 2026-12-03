'use client';

import { useCallback, useEffect, useState } from 'react';
import { Eye, EyeOff, Pencil, Trash2 } from 'lucide-react';
import { AdminShell } from '@/components/AdminShell';
import { ConfirmModal } from '@/components/ConfirmModal';
import { DataTable } from '@/components/DataTable';
import {
  ALL_ADMIN_MODULES,
  ROLE_DEFAULT_PERMISSIONS,
  type AdminModuleKey,
  type AdminRole,
} from '@/lib/rbac';

interface AdminUserRow {
  _id: string;
  username: string;
  name: string;
  role: AdminRole;
  permissions: AdminModuleKey[];
  isActive: boolean;
  createdAt?: string;
}

const ROLES: { value: AdminRole; label: string }[] = [
  { value: 'SUPER_ADMIN', label: 'Super Admin (Full Access)' },
  { value: 'CONTENT_ADMIN', label: 'Content Admin (All Content + Students)' },
  { value: 'EDITOR', label: 'Content Editor (Lessons, Vocab & Games)' },
  { value: 'VIEWER', label: 'Viewer (Overview & Students Only)' },
];

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [editId, setEditId] = useState<string | null>(null);
  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<AdminRole>('EDITOR');
  const [permissions, setPermissions] = useState<AdminModuleKey[]>(
    ROLE_DEFAULT_PERMISSIONS.EDITOR
  );
  const [isActive, setIsActive] = useState(true);

  const [pendingConfirm, setPendingConfirm] = useState<{
    type: 'TOGGLE' | 'DELETE';
    user: AdminUserRow;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/users');
      const data = await res.json();
      if (data.ok) setUsers(data.users);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const resetForm = () => {
    setEditId(null);
    setUsername('');
    setName('');
    setPassword('');
    setRole('EDITOR');
    setPermissions(ROLE_DEFAULT_PERMISSIONS.EDITOR);
    setIsActive(true);
  };

  const handleRoleChange = (nextRole: AdminRole) => {
    setRole(nextRole);
    setPermissions(ROLE_DEFAULT_PERMISSIONS[nextRole]);
  };

  const togglePermission = (key: AdminModuleKey) => {
    setPermissions((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editId || undefined,
          username,
          name,
          password: password || undefined,
          role,
          permissions,
          isActive,
        }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setStatusMsg(editId ? '✓ Admin user updated!' : '✓ Admin user created!');
        resetForm();
        await loadUsers();
      } else {
        setStatusMsg(`✕ ${data.error || 'Failed to save user'}`);
      }
    } finally {
      setSaving(false);
    }
  };

  const executeConfirmed = async () => {
    if (!pendingConfirm) return;
    setBusy(true);
    try {
      if (pendingConfirm.type === 'TOGGLE') {
        await fetch('/api/admin/users', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: pendingConfirm.user._id,
            isActive: !pendingConfirm.user.isActive,
          }),
        });
      } else {
        await fetch(`/api/admin/users?id=${encodeURIComponent(pendingConfirm.user._id)}`, {
          method: 'DELETE',
        });
      }
      setPendingConfirm(null);
      await loadUsers();
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminShell
      title="Admin Users & Role Management"
      subtitle="Super Admin RBAC: Create admin accounts and assign module-level permissions"
    >
      <div className="space-y-6">
        <DataTable
          rows={users}
          loading={loading}
          getRowKey={(u) => u._id}
          getSearchText={(u) => `${u.username} ${u.name} ${u.role}`}
          getIsPublished={(u) => u.isActive}
          searchPlaceholder="Search admin users..."
          emptyMessage="No additional admin users created yet."
          defaultSortKey="username"
          columns={[
            {
              key: 'username',
              label: 'Admin User',
              sortValue: (u) => u.username,
              render: (u) => (
                <div>
                  <div className="font-bold text-slate-900 dark:text-white text-sm">{u.name}</div>
                  <div className="text-xs text-sky-600 dark:text-sky-400 font-mono">@{u.username}</div>
                </div>
              ),
            },
            {
              key: 'role',
              label: 'Role',
              sortValue: (u) => u.role,
              render: (u) => (
                <span className="text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 dark:border-transparent dark:bg-indigo-950 dark:text-indigo-300 px-2.5 py-1 rounded-full">
                  {u.role}
                </span>
              ),
            },
            {
              key: 'permissions',
              label: 'Allowed Modules',
              render: (u) => (
                <div className="flex flex-wrap gap-1">
                  {u.permissions.map((p) => (
                    <span
                      key={p}
                      className="text-[10px] bg-slate-100 text-slate-700 border border-slate-200 dark:border-transparent dark:bg-slate-800 dark:text-slate-300 px-2 py-0.5 rounded-md"
                    >
                      {p}
                    </span>
                  ))}
                </div>
              ),
            },
            {
              key: 'status',
              label: 'Status',
              sortValue: (u) => (u.isActive ? 1 : 0),
              render: (u) => (
                <span
                  className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                    u.isActive
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950 dark:text-emerald-400 dark:border-emerald-500/30'
                      : 'bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950 dark:text-rose-400 dark:border-rose-500/30'
                  }`}
                >
                  {u.isActive ? 'Active' : 'Disabled'}
                </span>
              ),
            },
            {
              key: 'actions',
              label: 'Actions',
              align: 'right',
              render: (u) => (
                <div className="inline-flex items-center gap-1.5">
                  <button
                    onClick={() => setPendingConfirm({ type: 'TOGGLE', user: u })}
                    className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                      u.isActive
                        ? 'bg-amber-100 hover:bg-amber-200 text-amber-800 dark:bg-amber-950/70 dark:hover:bg-amber-900 dark:text-amber-300'
                        : 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800 dark:bg-emerald-950/70 dark:hover:bg-emerald-900 dark:text-emerald-300'
                    }`}
                  >
                    {u.isActive ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    <span>{u.isActive ? 'Disable' : 'Enable'}</span>
                  </button>
                  <button
                    onClick={() => {
                      setEditId(u._id);
                      setUsername(u.username);
                      setName(u.name);
                      setPassword('');
                      setRole(u.role);
                      setPermissions(u.permissions);
                      setIsActive(u.isActive);
                    }}
                    className="inline-flex items-center gap-1 text-xs bg-sky-100 hover:bg-sky-200 text-sky-800 dark:bg-sky-900/60 dark:hover:bg-sky-800 dark:text-sky-300 px-2.5 py-1 rounded-lg font-bold cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                  <button
                    onClick={() => setPendingConfirm({ type: 'DELETE', user: u })}
                    className="inline-flex items-center gap-1 text-xs bg-rose-100 hover:bg-rose-200 text-rose-800 dark:bg-rose-950/60 dark:hover:bg-rose-900 dark:text-rose-300 px-2.5 py-1 rounded-lg font-bold cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Delete</span>
                  </button>
                </div>
              ),
            },
          ]}
        />

        {/* Create / Edit Admin Form */}
        <form
          onSubmit={handleSave}
          className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5 shadow-xs"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              {editId ? 'Edit Admin User' : 'Create New Admin User'}
            </h3>
            {editId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white underline"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Username *</label>
              <input
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. teacher1"
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Display Name *</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Priya Sharma"
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Password {editId ? '(Leave blank to keep)' : '*'}
              </label>
              <input
                type="password"
                required={!editId}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 4 characters"
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Role Preset</label>
              <select
                value={role}
                onChange={(e) => handleRoleChange(e.target.value as AdminRole)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
              >
                {ROLES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
              Module Permissions (Admin can only access checked modules)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {ALL_ADMIN_MODULES.map((mod) => {
                const checked = permissions.includes(mod.key);
                return (
                  <label
                    key={mod.key}
                    className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer ${
                      checked
                        ? 'bg-sky-50 border-sky-300 text-slate-900 dark:bg-sky-950/40 dark:border-sky-500/50 dark:text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-600 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-400'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => togglePermission(mod.key)}
                      className="mt-0.5"
                    />
                    <div>
                      <div className="text-xs font-bold">{mod.label}</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">{mod.description}</div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
              />
              Account Active
            </label>
            <button
              type="submit"
              disabled={saving}
              className="bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs px-5 py-2.5 rounded-xl"
            >
              {saving ? 'Saving...' : editId ? 'Update Admin User' : 'Create Admin User'}
            </button>
          </div>

          {statusMsg && (
            <div className="text-xs font-bold text-sky-700 dark:text-sky-300 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2">
              {statusMsg}
            </div>
          )}
        </form>
      </div>

      <ConfirmModal
        open={Boolean(pendingConfirm)}
        busy={busy}
        title={
          pendingConfirm?.type === 'DELETE'
            ? 'Delete Admin User?'
            : pendingConfirm?.user.isActive
            ? 'Disable Admin User?'
            : 'Enable Admin User?'
        }
        message={
          pendingConfirm?.type === 'DELETE'
            ? `Permanently delete admin account "@${pendingConfirm.user.username}"?`
            : pendingConfirm?.user.isActive
            ? `Disable "@${pendingConfirm?.user.username}"? They will not be able to sign in.`
            : `Re-enable "@${pendingConfirm?.user.username}"?`
        }
        confirmLabel={
          pendingConfirm?.type === 'DELETE'
            ? 'Yes, Delete'
            : pendingConfirm?.user.isActive
            ? 'Yes, Disable'
            : 'Yes, Enable'
        }
        tone={
          pendingConfirm?.type === 'DELETE'
            ? 'danger'
            : pendingConfirm?.user.isActive
            ? 'warning'
            : 'success'
        }
        onCancel={() => setPendingConfirm(null)}
        onConfirm={executeConfirmed}
      />
    </AdminShell>
  );
}
