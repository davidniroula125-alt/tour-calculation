import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFetch } from '../lib/useFetch';
import { useToast, useConfirm } from '../context/AppContext';
import { apiDel } from '../api/client';
import { PageHeader, Card, Table, SearchInput, Button, AddButton, ErrorBox, Money, StatCard, Input } from '../components/ui';
import { CustomerForm } from '../components/forms';
import { npr } from '../lib/format';
import { IconCustomer, IconIncome, IconAlert, IconEdit, IconTrash, IconBooking } from '../components/icons';

export default function Customers() {
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const toast = useToast();
  const confirm = useConfirm();
  const navigate = useNavigate();

  const { data, loading, error, refetch } = useFetch(`/customers?search=${encodeURIComponent(search)}`, [search]);
  const rows = data || [];

  const totals = rows.reduce(
    (a, r) => ({ paid: a.paid + (r.totalPaid || 0), due: a.due + (r.outstanding || 0) }),
    { paid: 0, due: 0 }
  );

  const askDelete = async (row) => {
    const ok = await confirm({
      title: `Delete ${row.name}?`,
      message: 'Customers with bookings or payment history cannot be deleted — financial records must be preserved.',
      confirmText: 'Delete customer',
      danger: true,
    });
    if (!ok) return;
    try {
      await apiDel(`/customers/${row._id}`);
      toast.success('Customer deleted');
      refetch();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Customer Relationship Management"
        subtitle="Every customer's bookings, payments and outstanding balance"
        actions={<AddButton onClick={() => { setEditing(null); setModal(true); }}>Add Customer</AddButton>}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Total Customers" value={rows.length} tone="indigo" icon={<IconCustomer size={18} />} />
        <StatCard label="Total Collected" value={npr(totals.paid)} tone="emerald" icon={<IconIncome size={18} />} />
        <StatCard label="Outstanding" value={npr(totals.due)} tone="amber" icon={<IconAlert size={18} />} />
        <StatCard label="Avg. Value / Customer" value={npr(rows.length ? totals.paid / rows.length : 0)} tone="brand" icon={<IconBooking size={18} />} />
      </div>

      <Card pad={false}>
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 px-4 py-3">
          <SearchInput value={search} onChange={setSearch} placeholder="Search name, phone, email, city…" className="w-full sm:w-80" />
          <span className="ml-auto text-xs font-semibold text-slate-400">{rows.length} customer(s)</span>
        </div>
        <ErrorBox message={error} onRetry={refetch} />
        <Table
          columns={[
            {
              label: 'Customer',
              render: (r) => (
                <div>
                  <p className="font-semibold text-slate-800">{r.name}</p>
                  <p className="text-xs text-slate-400">{r.email || '—'}</p>
                </div>
              ),
            },
            { label: 'Phone', render: (r) => <span className="tabular-nums text-slate-600">{r.phone}</span> },
            { label: 'Address', render: (r) => <span className="text-slate-500">{r.address || '—'}</span> },
            { label: 'Bookings', align: 'right', render: (r) => r.bookingCount },
            { label: 'Total Paid', align: 'right', render: (r) => <Money value={r.totalPaid} muted /> },
            {
              label: 'Outstanding',
              align: 'right',
              render: (r) =>
                r.outstanding > 0 ? (
                  <span className="font-bold text-amber-600">{npr(r.outstanding)}</span>
                ) : (
                  <span className="text-slate-300">—</span>
                ),
            },
            {
              label: '',
              align: 'right',
              render: (r) => (
                <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                  <button className="rounded-lg p-2 text-slate-400 hover:bg-brand-50 hover:text-brand-700" title="Edit" onClick={() => { setEditing(r); setModal(true); }}>
                    <IconEdit size={15} />
                  </button>
                  <button className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600" title="Delete" onClick={() => askDelete(r)}>
                    <IconTrash size={15} />
                  </button>
                </div>
              ),
            },
          ]}
          rows={rows}
          keyOf={(r) => r._id}
          loading={loading}
          empty="No customers found. Add your first customer to start tracking bookings."
          onRowClick={(r) => navigate(`/customers/${r._id}`)}
        />
      </Card>

      <CustomerForm open={modal} onClose={() => setModal(false)} initial={editing} onSaved={refetch} />
    </div>
  );
}
