import React, { useState } from 'react';
import { useFetch } from '../lib/useFetch';
import { useToast, useConfirm } from '../context/AppContext';
import { apiDel } from '../api/client';
import { PageHeader, Card, Table, Badge, SearchInput, Select, Button, AddButton, ErrorBox, Money, StatCard, Modal } from '../components/ui';
import { SupplierForm, ExpenseForm } from '../components/forms';
import { SUPPLIER_TYPES, EXPENSE_CATEGORIES, PAYMENT_METHODS, labelOf } from '../lib/constants';
import { npr, fmtDate } from '../lib/format';
import { IconSupplier, IconExpense, IconAlert, IconEdit, IconTrash } from '../components/icons';

export default function Suppliers() {
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [detail, setDetail] = useState(null);
  const [payFor, setPayFor] = useState(null);
  const toast = useToast();
  const confirm = useConfirm();

  const { data, loading, error, refetch } = useFetch(`/suppliers?search=${encodeURIComponent(search)}&type=${type}`, [search, type]);
  const { data: detailData, loading: detailLoading, refetch: refetchDetail } = useFetch(detail ? `/suppliers/${detail._id}` : '/suppliers?limit=0', [detail]);

  const rows = data || [];
  const summary = rows.reduce(
    (a, r) => ({ billed: a.billed + r.totalBilled, paid: a.paid + r.totalPaid, outstanding: a.outstanding + r.outstanding }),
    { billed: 0, paid: 0, outstanding: 0 }
  );

  const askDelete = async (row) => {
    const ok = await confirm({
      title: `Delete supplier "${row.name}"?`,
      message: 'Suppliers with linked expense records cannot be deleted to preserve financial history.',
      confirmText: 'Delete supplier',
      danger: true,
    });
    if (!ok) return;
    try {
      await apiDel(`/suppliers/${row._id}`);
      toast.success('Supplier deleted');
      refetch();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Suppliers & Vendors"
        subtitle="Hotels, vehicle companies, restaurants and service providers — with outstanding balances"
        actions={<AddButton onClick={() => { setEditing(null); setModal(true); }}>Add Supplier</AddButton>}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Suppliers" value={rows.length} tone="indigo" icon={<IconSupplier size={18} />} />
        <StatCard label="Total Billed" value={npr(summary.billed)} tone="sky" icon={<IconExpense size={18} />} />
        <StatCard label="Total Paid" value={npr(summary.paid)} tone="emerald" icon={<IconExpense size={18} />} />
        <StatCard label="Outstanding Payables" value={npr(summary.outstanding)} tone="amber" icon={<IconAlert size={18} />} />
      </div>

      <Card pad={false}>
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 px-4 py-3">
          <SearchInput value={search} onChange={setSearch} placeholder="Search suppliers…" className="w-full sm:w-72" />
          <Select value={type} onChange={(e) => setType(e.target.value)} className="w-56">
            <option value="">All types</option>
            {SUPPLIER_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </Select>
          <span className="ml-auto text-xs font-semibold text-slate-400">{rows.length} supplier(s)</span>
        </div>
        <ErrorBox message={error} onRetry={refetch} />
        <Table
          columns={[
            {
              label: 'Supplier',
              render: (r) => (
                <div>
                  <p className="font-semibold text-slate-800">{r.name}</p>
                  <p className="text-xs text-slate-400">{r.contactPerson || '—'}</p>
                </div>
              ),
            },
            { label: 'Type', render: (r) => <Badge>{SUPPLIER_TYPES.find((t) => t.value === r.type)?.label || r.type}</Badge> },
            { label: 'Phone', render: (r) => <span className="tabular-nums text-slate-600">{r.phone}</span> },
            { label: 'Bills', align: 'right', render: (r) => r.expenseCount },
            { label: 'Billed', align: 'right', render: (r) => <Money value={r.totalBilled} muted /> },
            { label: 'Paid', align: 'right', render: (r) => <Money value={r.totalPaid} muted /> },
            {
              label: 'Outstanding',
              align: 'right',
              render: (r) =>
                r.outstanding > 0 ? <span className="font-bold text-amber-600">{npr(r.outstanding)}</span> : <span className="text-slate-300">—</span>,
            },
            {
              label: '',
              align: 'right',
              render: (r) => (
                <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                  <button className="rounded-lg px-2 py-1.5 text-[11px] font-bold text-brand-700 hover:bg-brand-50" onClick={() => setPayFor(r)}>
                    Pay bill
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
          empty="No suppliers found."
          onRowClick={(r) => setDetail(r)}
        />
      </Card>

      <SupplierForm open={modal} onClose={() => setModal(false)} initial={editing} onSaved={refetch} />
      <ExpenseForm open={!!payFor} onClose={() => setPayFor(null)} defaults={{ tour: '' }} onSaved={refetch} initial={
        payFor
          ? {
              title: `Payment to ${payFor.name}`,
              category: payFor.type === 'hotel' ? 'hotel' : payFor.type === 'vehicle' ? 'vehicle_rental' : payFor.type === 'restaurant' ? 'food' : 'misc',
              amount: payFor.outstanding || '',
              paidAmount: payFor.outstanding || '',
              date: new Date().toISOString().slice(0, 10),
              paidTo: payFor.name,
              supplier: payFor._id,
              method: 'bank',
              notes: `Outstanding settlement for ${payFor.name}`,
            }
          : null
      } />

      <Modal open={!!detail} onClose={() => setDetail(null)} size="lg" title={detail?.name} subtitle={`${SUPPLIER_TYPES.find((t) => t.value === detail?.type)?.label || ''} · ${detail?.phone || ''}`}>
        {detailLoading ? (
          <p className="py-8 text-center text-sm text-slate-500">Loading…</p>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl bg-slate-50 p-3 text-center">
                <p className="text-[10px] font-bold uppercase text-slate-400">Billed</p>
                <p className="mt-1 font-extrabold text-slate-800">{npr(detailData?.summary?.total)}</p>
              </div>
              <div className="rounded-xl bg-emerald-50 p-3 text-center">
                <p className="text-[10px] font-bold uppercase text-emerald-600">Paid</p>
                <p className="mt-1 font-extrabold text-emerald-700">{npr(detailData?.summary?.paid)}</p>
              </div>
              <div className="rounded-xl bg-amber-50 p-3 text-center">
                <p className="text-[10px] font-bold uppercase text-amber-600">Outstanding</p>
                <p className="mt-1 font-extrabold text-amber-700">{npr(detailData?.summary?.outstanding)}</p>
              </div>
            </div>
            <Table
              columns={[
                { label: 'Date', render: (r) => fmtDate(r.date) },
                { label: 'Expense', render: (r) => r.title },
                { label: 'Category', render: (r) => labelOf(EXPENSE_CATEGORIES, r.category) },
                { label: 'Tour', render: (r) => r.tour?.name || '—' },
                { label: 'Amount', align: 'right', render: (r) => <Money value={r.amount} /> },
                { label: 'Paid', align: 'right', render: (r) => <Money value={r.paidAmount} muted /> },
                { label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
              ]}
              rows={detailData?.expenses || []}
              keyOf={(r) => r._id}
              empty="No transactions with this supplier yet."
            />
          </div>
        )}
      </Modal>
    </div>
  );
}
