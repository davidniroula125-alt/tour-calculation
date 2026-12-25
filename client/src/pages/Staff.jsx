import React, { useState } from 'react';
import { useFetch } from '../lib/useFetch';
import { useToast, useConfirm } from '../context/AppContext';
import { apiDel } from '../api/client';
import { PageHeader, Card, Table, Badge, SearchInput, Select, Button, AddButton, ErrorBox, Money, StatCard, Modal } from '../components/ui';
import { StaffForm, ExpenseForm } from '../components/forms';
import { EXPENSE_CATEGORIES, labelOf } from '../lib/constants';
import { npr, fmtDate } from '../lib/format';
import { IconStaff, IconIncome, IconAlert, IconEdit, IconTrash, IconProfit } from '../components/icons';

export default function Staff() {
  const [search, setSearch] = useState('');
  const [active, setActive] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [detail, setDetail] = useState(null);
  const [payFor, setPayFor] = useState(null);
  const toast = useToast();
  const confirm = useConfirm();

  const { data, loading, error, refetch } = useFetch(`/staff?search=${encodeURIComponent(search)}&active=${active}`, [search, active]);
  const { data: detailData, loading: detailLoading } = useFetch(detail ? `/staff/${detail._id}` : '/staff?limit=0', [detail]);

  const rows = data || [];

  const askDelete = async (row) => {
    const ok = await confirm({
      title: `Delete ${row.name}?`,
      message: 'Staff with linked salary payments cannot be deleted to preserve financial history.',
      confirmText: 'Delete staff',
      danger: true,
    });
    if (!ok) return;
    try {
      await apiDel(`/staff/${row._id}`);
      toast.success('Staff member deleted');
      refetch();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Staff & Employees"
        subtitle="Team members, salaries and payment history"
        actions={<AddButton onClick={() => { setEditing(null); setModal(true); }}>Add Staff</AddButton>}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Team Members" value={rows.length} tone="indigo" icon={<IconStaff size={18} />} />
        <StatCard label="Monthly Salary Load" value={npr(rows.reduce((s, r) => s + (r.active ? r.salary || 0 : 0), 0))} tone="rose" icon={<IconProfit size={18} />} />
        <StatCard label="Total Paid" value={npr(rows.reduce((s, r) => s + (r.totalPaid || 0), 0))} tone="emerald" icon={<IconIncome size={18} />} />
        <StatCard label="Active Staff" value={rows.filter((r) => r.active).length} tone="sky" icon={<IconAlert size={18} />} />
      </div>

      <Card pad={false}>
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 px-4 py-3">
          <SearchInput value={search} onChange={setSearch} placeholder="Search name, position, phone…" className="w-full sm:w-72" />
          <Select value={active} onChange={setActive} className="w-40">
            <option value="">All staff</option>
            <option value="true">Active only</option>
            <option value="false">Inactive only</option>
          </Select>
          <span className="ml-auto text-xs font-semibold text-slate-400">{rows.length} member(s)</span>
        </div>
        <ErrorBox message={error} onRetry={refetch} />
        <Table
          columns={[
            {
              label: 'Employee',
              render: (r) => (
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-xs font-extrabold text-brand-700">
                    {r.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}
                  </div>
                  <div>
                    <p className="font-semibold text-slate-800">{r.name}</p>
                    <p className="text-xs text-slate-400">{r.email || '—'}</p>
                  </div>
                </div>
              ),
            },
            { label: 'Position', render: (r) => <span className="text-slate-600">{r.position}</span> },
            { label: 'Phone', render: (r) => <span className="tabular-nums text-slate-600">{r.phone}</span> },
            { label: 'Salary', align: 'right', render: (r) => <Money value={r.salary} muted /> },
            { label: 'Total Paid', align: 'right', render: (r) => <Money value={r.totalPaid} /> },
            { label: 'Payments', align: 'right', render: (r) => r.paymentCount },
            { label: 'Status', render: (r) => <Badge>{r.active ? 'Active' : 'Inactive'}</Badge> },
            {
              label: '',
              align: 'right',
              render: (r) => (
                <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                  <button className="rounded-lg px-2 py-1.5 text-[11px] font-bold text-brand-700 hover:bg-brand-50" onClick={() => setPayFor(r)}>
                    Pay salary
                  </button>
                  <button className="rounded-lg p-2 text-slate-400 hover:bg-brand-50 hover:text-brand-700" onClick={() => { setEditing(r); setModal(true); }}>
                    <IconEdit size={15} />
                  </button>
                  <button className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600" onClick={() => askDelete(r)}>
                    <IconTrash size={15} />
                  </button>
                </div>
              ),
            },
          ]}
          rows={rows}
          keyOf={(r) => r._id}
          loading={loading}
          empty="No staff members found."
          onRowClick={(r) => setDetail(r)}
        />
      </Card>

      <StaffForm open={modal} onClose={() => setModal(false)} initial={editing} onSaved={refetch} />

      <ExpenseForm
        open={!!payFor}
        onClose={() => setPayFor(null)}
        initial={
          payFor
            ? {
                title: `Salary - ${payFor.name} (${payFor.position})`,
                category: 'salary',
                amount: payFor.salary || '',
                paidAmount: payFor.salary || '',
                date: new Date().toISOString().slice(0, 10),
                paidTo: payFor.name,
                staff: payFor._id,
                method: 'bank',
                notes: 'Monthly salary payment',
              }
            : null
        }
        onSaved={refetch}
      />

      <Modal open={!!detail} onClose={() => setDetail(null)} size="lg" title={detail?.name} subtitle={`${detail?.position} · ${detail?.phone || ''}`}>
        {detailLoading ? (
          <p className="py-8 text-center text-sm text-slate-500">Loading…</p>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl bg-slate-50 p-3 text-center">
                <p className="text-[10px] font-bold uppercase text-slate-400">Salary</p>
                <p className="mt-1 font-extrabold text-slate-800">{npr(detailData?.summary?.salary)}</p>
              </div>
              <div className="rounded-xl bg-emerald-50 p-3 text-center">
                <p className="text-[10px] font-bold uppercase text-emerald-600">Total Paid</p>
                <p className="mt-1 font-extrabold text-emerald-700">{npr(detailData?.summary?.totalPaid)}</p>
              </div>
              <div className="rounded-xl bg-sky-50 p-3 text-center">
                <p className="text-[10px] font-bold uppercase text-sky-600">Payments</p>
                <p className="mt-1 font-extrabold text-sky-700">{detailData?.summary?.count}</p>
              </div>
            </div>
            <Table
              columns={[
                { label: 'Date', render: (r) => fmtDate(r.date) },
                { label: 'Payment', render: (r) => r.title },
                { label: 'Category', render: (r) => labelOf(EXPENSE_CATEGORIES, r.category) },
                { label: 'Tour', render: (r) => r.tour?.name || '—' },
                { label: 'Amount', align: 'right', render: (r) => <Money value={r.amount} /> },
                { label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
              ]}
              rows={detailData?.payments || []}
              keyOf={(r) => r._id}
              empty="No payments recorded yet."
            />
          </div>
        )}
      </Modal>
    </div>
  );
}
