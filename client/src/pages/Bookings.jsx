import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFetch } from '../lib/useFetch';
import { useToast, useConfirm } from '../context/AppContext';
import { apiDel, apiPut } from '../api/client';
import { PageHeader, Card, Table, Badge, SearchInput, Select, Button, AddButton, ErrorBox, Money, StatCard, Tabs } from '../components/ui';
import { BookingForm } from '../components/forms';
import { fmtDate, npr } from '../lib/format';
import { IconBooking, IconIncome, IconAlert, IconEdit, IconTrash } from '../components/icons';

export default function Bookings() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const toast = useToast();
  const confirm = useConfirm();
  const navigate = useNavigate();

  const url = `/bookings?search=${encodeURIComponent(search)}&status=${status}&paymentStatus=${paymentStatus}`;
  const { data, loading, error, refetch } = useFetch(url, [search, status, paymentStatus]);
  const rows = data || [];
  const summary = rows.reduce(
    (a, r) => ({ packageTotal: a.packageTotal + r.packagePrice, paid: a.paid + r.paid, due: a.due + r.due }),
    { packageTotal: 0, paid: 0, due: 0 }
  );

  const askDelete = async (row) => {
    const ok = await confirm({
      title: `Delete booking ${row.bookingId}?`,
      message: 'Bookings with manually recorded payments cannot be deleted — delete those income records first.',
      confirmText: 'Delete booking',
      danger: true,
    });
    if (!ok) return;
    try {
      await apiDel(`/bookings/${row._id}`);
      toast.success('Booking deleted');
      refetch();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const markPaid = async (row) => {
    const ok = await confirm({
      title: `Record full payment for ${row.bookingId}?`,
      message: `This will add an income record of NPR ${row.due.toLocaleString('en-IN')} and mark the booking as fully paid.`,
      confirmText: 'Record payment',
    });
    if (!ok) return;
    try {
      await apiPostSafe(row);
      toast.success('Payment recorded — customer balance updated');
      refetch();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const apiPostSafe = async (row) => {
    const { apiPost } = await import('../api/client');
    await apiPost('/income', {
      title: `Full payment - ${row.bookingId}`,
      category: 'full_payment',
      customer: row.customer?._id || row.customer,
      tour: row.tour?._id || row.tour,
      booking: row._id,
      amount: row.due,
      receivedAmount: row.due,
      date: new Date().toISOString().slice(0, 10),
      method: 'cash',
      description: `Full settlement of ${row.bookingId}`,
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Booking Management"
        subtitle="Custom-priced bookings with automatic advance & balance tracking"
        actions={<AddButton onClick={() => { setEditing(null); setModal(true); }}>New Booking</AddButton>}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Bookings" value={rows.length} tone="sky" icon={<IconBooking size={18} />} />
        <StatCard label="Package Value" value={npr(summary.packageTotal)} tone="brand" icon={<IconIncome size={18} />} />
        <StatCard label="Collected" value={npr(summary.paid)} tone="emerald" icon={<IconIncome size={18} />} />
        <StatCard label="Outstanding" value={npr(summary.due)} tone="amber" icon={<IconAlert size={18} />} />
      </div>

      <Card pad={false}>
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 px-4 py-3">
          <SearchInput value={search} onChange={setSearch} placeholder="Search booking ID, notes…" className="w-full sm:w-64" />
          <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-40">
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </Select>
          <Select value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)} className="w-44">
            <option value="">All payments</option>
            <option value="paid">Fully paid</option>
            <option value="partial">Partially paid</option>
            <option value="pending">Not paid</option>
          </Select>
          <span className="ml-auto text-xs font-semibold text-slate-400">{rows.length} booking(s)</span>
        </div>

        <ErrorBox message={error} onRetry={refetch} />
        <Table
          columns={[
            { label: 'Booking ID', render: (r) => <span className="font-bold text-brand-700">{r.bookingId}</span> },
            {
              label: 'Customer',
              render: (r) => (
                <div>
                  <p className="font-semibold text-slate-800">{r.customer?.name}</p>
                  <p className="text-xs text-slate-400">{r.customer?.phone}</p>
                </div>
              ),
            },
            { label: 'Tour', render: (r) => <span className="text-slate-600">{r.tour?.name || r.destination}</span> },
            { label: 'Travel date', render: (r) => fmtDate(r.travelDate) },
            { label: 'Pax', align: 'right', render: (r) => r.people },
            { label: 'Package', align: 'right', render: (r) => <Money value={r.packagePrice} /> },
            { label: 'Paid', align: 'right', render: (r) => <Money value={r.paid} muted /> },
            {
              label: 'Due',
              align: 'right',
              render: (r) =>
                r.due > 0 ? (
                  <span className="font-bold text-amber-600">{npr(r.due)}</span>
                ) : (
                  <span className="font-semibold text-emerald-600">—</span>
                ),
            },
            { label: 'Payment', render: (r) => <Badge>{r.paymentStatus}</Badge> },
            { label: 'Booking', render: (r) => <Badge>{r.status}</Badge> },
            {
              label: '',
              align: 'right',
              render: (r) => (
                <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                  {r.due > 0 && r.status !== 'cancelled' && (
                    <button
                      className="rounded-lg bg-emerald-50 px-2 py-1.5 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
                      onClick={() => markPaid(r)}
                    >
                      Receive
                    </button>
                  )}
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
          empty="No bookings found."
          onRowClick={(r) => r.customer?._id && navigate(`/customers/${r.customer._id}`)}
        />
      </Card>

      <BookingForm open={modal} onClose={() => setModal(false)} initial={editing} onSaved={refetch} />
    </div>
  );
}
