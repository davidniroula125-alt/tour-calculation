import React, { useState } from 'react';
import { useFetch } from '../lib/useFetch';
import { useAuth, useToast, useConfirm } from '../context/AppContext';
import { apiGet, apiPost, apiPut, apiDel, downloadFile } from '../api/client';
import {
  PageHeader, Card, Button, Field, Input, Textarea, Select, ErrorBox, Table, Badge,
  Tabs, Modal, Spinner, StatCard,
} from '../components/ui';
import { fmtDateTime, fmtDate, npr } from '../lib/format';
import { IconSettings, IconCheck, IconAlert, IconDownload, IconEdit, IconTrash, IconRefresh, IconStaff } from '../components/icons';

const ALL_PERMS = [
  'dashboard', 'tours', 'bookings', 'customers', 'income', 'expenses', 'profitloss',
  'suppliers', 'staff', 'reports', 'calendar', 'documents', 'settings',
];

export default function Settings() {
  const [tab, setTab] = useState('company');
  return (
    <div className="space-y-5">
      <PageHeader title="Settings" subtitle="Company profile, users, security and database backup" />
      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'company', label: 'Company' },
          { id: 'users', label: 'Users & Roles' },
          { id: 'security', label: 'Security' },
          { id: 'backup', label: 'Backup & Activity' },
        ]}
      />
      {tab === 'company' && <CompanyTab />}
      {tab === 'users' && <UsersTab />}
      {tab === 'security' && <SecurityTab />}
      {tab === 'backup' && <BackupTab />}
    </div>
  );
}

/* ------------------------------------------------------------------ company */
function CompanyTab() {
  const toast = useToast();
  const { data, refetch, loading } = useFetch('/settings/company');
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  React.useEffect(() => {
    if (data && !form) setForm({ ...data });
  }, [data, form]);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await apiPut('/settings/company', form);
      toast.success('Company settings saved');
      refetch();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading && !data) return <div className="flex items-center justify-center gap-2 py-16 text-slate-500"><Spinner className="text-brand-600" /> Loading…</div>;
  if (!form) return null;

  return (
    <Card title="Company Profile" subtitle="Shown on reports, invoices and exports">
      <ErrorBox message={error} />
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Company name" required><Input value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} /></Field>
          <Field label="Tagline"><Input value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} /></Field>
          <Field label="Phone"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
          <Field label="Email"><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
          <Field label="PAN / Registration no."><Input value={form.pan} onChange={(e) => setForm({ ...form, pan: e.target.value })} /></Field>
          <Field label="Logo text"><Input value={form.logoText} maxLength={4} onChange={(e) => setForm({ ...form, logoText: e.target.value })} /></Field>
          <Field label="Address" className="sm:col-span-2"><Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field>
          <Field label="Currency"><Input value={form.currency} disabled /></Field>
          <Field label="Fiscal year starts in month">
            <Select value={form.fiscalYearStartMonth} onChange={(e) => setForm({ ...form, fiscalYearStartMonth: Number(e.target.value) })}>
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i + 1} value={i + 1}>
                  {new Date(2024, i, 1).toLocaleString('en-US', { month: 'long' })}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Invoice / report footer" className="sm:col-span-2">
            <Textarea value={form.invoiceFooter} onChange={(e) => setForm({ ...form, invoiceFooter: e.target.value })} />
          </Field>
        </div>
        <div className="flex justify-end">
          <Button type="submit" loading={saving}>Save company settings</Button>
        </div>
      </form>
    </Card>
  );
}

/* -------------------------------------------------------------------- users */
function UsersTab() {
  const toast = useToast();
  const confirm = useConfirm();
  const { user: me } = useAuth();
  const { data, loading, error, refetch } = useFetch('/users');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'staff', permissions: ['dashboard', 'tours', 'bookings', 'customers'] });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const open = (u) => {
    setEditing(u);
    setFormError('');
    setForm(
      u
        ? { name: u.name, email: u.email, password: '', role: u.role, permissions: u.permissions || [] }
        : { name: '', email: '', password: '', role: 'staff', permissions: ['dashboard', 'tours', 'bookings', 'customers'] }
    );
    setModal(true);
  };

  const submit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.name.trim() || !form.email.trim()) return setFormError('Name and email are required');
    if (!editing && form.password.length < 6) return setFormError('Password must be at least 6 characters');
    setSaving(true);
    try {
      if (editing) {
        const payload = { name: form.name, email: form.email, role: form.role, permissions: form.permissions };
        if (form.password) payload.password = form.password;
        await apiPut(`/users/${editing._id}`, payload);
        toast.success('User updated');
      } else {
        await apiPost('/users', form);
        toast.success('User created');
      }
      setModal(false);
      refetch();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const togglePerm = (p) =>
    setForm((f) => ({ ...f, permissions: f.permissions.includes(p) ? f.permissions.filter((x) => x !== p) : [...f.permissions, p] }));

  const remove = async (u) => {
    const ok = await confirm({ title: `Delete user ${u.email}?`, message: 'This cannot be undone.', confirmText: 'Delete user', danger: true });
    if (!ok) return;
    try {
      await apiDel(`/users/${u._id}`);
      toast.success('User deleted');
      refetch();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <Card
      title="Users & Role-based Access"
      subtitle="Admins see everything; staff only see the modules you allow"
      actions={<Button onClick={() => open(null)}>+ Add user</Button>}
      pad={false}
    >
      <ErrorBox message={error} />
      <Table
        columns={[
          {
            label: 'User',
            render: (r) => (
              <div>
                <p className="font-semibold text-slate-800">{r.name}</p>
                <p className="text-xs text-slate-400">{r.email}</p>
              </div>
            ),
          },
          { label: 'Role', render: (r) => <Badge>{r.role}</Badge> },
          {
            label: 'Permissions',
            render: (r) => (
              <div className="flex flex-wrap gap-1">
                {(r.role === 'admin' ? ALL_PERMS : r.permissions || []).slice(0, 6).map((p) => (
                  <span key={p} className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold capitalize text-slate-500">{p}</span>
                ))}
                {r.role === 'admin' && <span className="rounded bg-brand-100 px-1.5 py-0.5 text-[10px] font-bold text-brand-700">ALL</span>}
              </div>
            ),
          },
          { label: 'Last login', render: (r) => <span className="text-xs text-slate-500">{r.lastLoginAt ? fmtDateTime(r.lastLoginAt) : '—'}</span> },
          { label: 'Status', render: (r) => <Badge>{r.active ? 'Active' : 'Inactive'}</Badge> },
          {
            label: '',
            align: 'right',
            render: (r) => (
              <div className="flex justify-end gap-1">
                <button className="rounded-lg p-2 text-slate-400 hover:bg-brand-50 hover:text-brand-700" onClick={() => open(r)}>
                  <IconEdit size={15} />
                </button>
                {r._id !== me?.id && (
                  <button className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600" onClick={() => remove(r)}>
                    <IconTrash size={15} />
                  </button>
                )}
              </div>
            ),
          },
        ]}
        rows={data || []}
        keyOf={(r) => r._id}
        loading={loading}
        empty="No users."
      />

      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title={editing ? `Edit ${editing.name}` : 'Create user account'}
        footer={
          <>
            <Button variant="ghost" onClick={() => setModal(false)}>Cancel</Button>
            <Button form="user-form" type="submit" loading={saving}>{editing ? 'Save' : 'Create user'}</Button>
          </>
        }
      >
        <form id="user-form" onSubmit={submit} className="space-y-4">
          <ErrorBox message={formError} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Full name" required><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Email" required><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
            <Field label={editing ? 'New password (optional)' : 'Password'} required={!editing} hint={editing ? 'Leave blank to keep current password' : 'Minimum 6 characters'}>
              <Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </Field>
            <Field label="Role">
              <Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                <option value="admin">Admin — full access</option>
                <option value="staff">Staff — restricted access</option>
              </Select>
            </Field>
          </div>
          {form.role === 'staff' && (
            <div>
              <p className="label">Module permissions</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {ALL_PERMS.map((p) => (
                  <label key={p} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold capitalize transition ${
                    form.permissions.includes(p) ? 'border-brand-500 bg-brand-50 text-brand-800' : 'border-slate-200 text-slate-500 hover:border-slate-300'
                  }`}>
                    <input type="checkbox" checked={form.permissions.includes(p)} onChange={() => togglePerm(p)} className="accent-brand-700" />
                    {p}
                  </label>
                ))}
              </div>
            </div>
          )}
        </form>
      </Modal>
    </Card>
  );
}

/* ----------------------------------------------------------------- security */
function SecurityTab() {
  const toast = useToast();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.newPassword.length < 6) return setError('New password must be at least 6 characters');
    if (form.newPassword !== form.confirm) return setError('Passwords do not match');
    setSaving(true);
    try {
      await apiPost('/auth/change-password', { currentPassword: form.currentPassword, newPassword: form.newPassword });
      toast.success('Password changed successfully');
      setForm({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <Card title="Change your password">
        <ErrorBox message={error} />
        <form onSubmit={submit} className="space-y-4">
          <Field label="Current password" required>
            <Input type="password" value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} />
          </Field>
          <Field label="New password" required hint="Minimum 6 characters">
            <Input type="password" value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} />
          </Field>
          <Field label="Confirm new password" required>
            <Input type="password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} />
          </Field>
          <Button type="submit" loading={saving}>Update password</Button>
        </form>
      </Card>

      <Card title="Security overview">
        <ul className="space-y-3 text-sm text-slate-600">
          {[
            'Passwords are stored with bcrypt hashing (never in plain text)',
            'All API routes require a signed JWT session token',
            'Financial modules are protected by role-based permissions',
            'Every create, update and delete is written to an audit trail',
            'Deleting financial records is blocked when linked data exists',
            'Duplicate transaction reference numbers are rejected',
          ].map((t) => (
            <li key={t} className="flex items-start gap-3">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <IconCheck size={12} />
              </span>
              {t}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

/* ------------------------------------------------------- backup & activity */
function BackupTab() {
  const toast = useToast();
  const confirm = useConfirm();
  const { has } = useAuth();
  const [busy, setBusy] = useState('');
  const backups = useFetch('/settings/backups');
  const audit = useFetch('/settings/audit?limit=80');
  const [restoreFile, setRestoreFile] = useState(null);

  if (!has('settings')) {
    return <Card><p className="text-sm text-slate-500">Only administrators can access backup and activity settings.</p></Card>;
  }

  const createBackup = async () => {
    setBusy('backup');
    try {
      const res = await apiPost('/settings/backup');
      toast.success(`Backup created: ${res.data.name}`);
      backups.refetch();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy('');
    }
  };

  const doRestore = async () => {
    if (!restoreFile) return;
    const ok = await confirm({
      title: 'Restore database from backup?',
      message: 'Current data will be replaced with the contents of this backup file. This cannot be undone.',
      confirmText: 'Restore now',
      danger: true,
    });
    if (!ok) return;
    setBusy('restore');
    try {
      const fd = new FormData();
      fd.append('file', restoreFile);
      const res = await apiPost('/settings/restore', fd);
      toast.success(`Restored: ${Object.entries(res.data).map(([k, v]) => `${k}(${v})`).join(', ')}`);
      setRestoreFile(null);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card title="Database backup" subtitle="Full JSON snapshot of every collection">
          <div className="flex flex-wrap gap-2">
            <Button loading={busy === 'backup'} onClick={createBackup}>
              <IconRefresh size={15} /> Create backup now
            </Button>
            <label className="btn-ghost cursor-pointer">
              <IconAlert size={15} /> Select restore file
              <input
                type="file"
                accept="application/json"
                className="hidden"
                onChange={(e) => setRestoreFile(e.target.files?.[0] || null)}
              />
            </label>
            {restoreFile && (
              <Button variant="danger" loading={busy === 'restore'} onClick={doRestore}>
                Restore {restoreFile.name}
              </Button>
            )}
          </div>

          <div className="mt-4">
            <p className="label">Available backups</p>
            <Table
              columns={[
                { label: 'File', render: (r) => <span className="font-mono text-xs">{r.name}</span> },
                { label: 'Size', align: 'right', render: (r) => `${(r.size / 1024).toFixed(0)} KB` },
                { label: 'Created', render: (r) => fmtDateTime(r.createdAt) },
                {
                  label: '',
                  align: 'right',
                  render: (r) => (
                    <button
                      className="rounded-lg p-2 text-slate-400 hover:bg-brand-50 hover:text-brand-700"
                      onClick={async () => {
                        try {
                          await downloadFile(`/settings/backups/${r.name}`, r.name);
                        } catch (err) {
                          toast.error(err.message);
                        }
                      }}
                    >
                      <IconDownload size={15} />
                    </button>
                  ),
                },
              ]}
              rows={backups.data || []}
              keyOf={(r) => r.name}
              loading={backups.loading}
              empty="No backups yet. Create one to protect your data."
            />
          </div>
        </Card>

        <Card title="Audit trail" subtitle="History of important financial changes" pad={false}>
          <div className="max-h-[520px] overflow-y-auto">
            <Table
              columns={[
                { label: 'When', render: (r) => <span className="whitespace-nowrap text-xs text-slate-500">{fmtDateTime(r.createdAt)}</span> },
                { label: 'User', render: (r) => <span className="text-xs font-semibold text-slate-700">{r.userName}</span> },
                { label: 'Action', render: (r) => <Badge>{r.action}</Badge> },
                { label: 'Details', render: (r) => <span className="text-xs text-slate-600">{r.summary}</span> },
              ]}
              rows={audit.data || []}
              keyOf={(r) => r._id}
              loading={audit.loading}
              empty="No activity recorded yet."
            />
          </div>
        </Card>
      </div>
    </div>
  );
}
