import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useFetch } from '../lib/useFetch';
import { useToast, useConfirm } from '../context/AppContext';
import { apiDel } from '../api/client';
import { PageHeader, Card, Badge, Table, Button, Tabs, ErrorBox, Spinner, Money, StatCard, Modal } from '../components/ui';
import { CustomerForm, BookingForm, IncomeForm } from '../components/forms';
import { npr, fmtDate } from '../lib/format';
import { mediaUrl } from '../lib/url';
import { INCOME_CATEGORIES, PAYMENT_METHODS, labelOf } from '../lib/constants';
import { IconEdit, IconTrash, IconIncome, IconAlert, IconBooking, IconCustomer } from '../components/icons';

export default function CustomerDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const confirm = useConfirm();
  const [tab, setTab] = useState('bookings');
  const [edit, setEdit] = useState(false);
  const [bookingModal, setBookingModal] = useState(false);
  const [incomeModal, setIncomeModal] = useState(false);
  const [preview, setPreview] = useState(null);

  const { data: c, loading, error, refetch } = useFetch(`/customers/${id}`);

  if (loading && !c) {
    return (
      <div className="flex items-center justify-center gap-3 py-24 text-slate-500">
        <Spinner className="h-7 w-7 text-brand-600" /> Loading customer…
      </div>
    );
  }
  if (error) return <ErrorBox message={error} onRetry={refetch} />;
  if (!c) return null;

  const s = c.summary || {};

  const askDelete = async () => {
    const ok = await confirm({
      title: `Delete ${c.name}?`,
      message: 'Customers with bookings or payments cannot be deleted to protect financial history.',
      confirmText: 'Delete customer',
      danger: true,
    });
    if (!ok) return;
    try {
      await apiDel(`/customers/${id}`);
      toast.success('Customer deleted');
      navigate('/customers');
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={c.name}
        subtitle={`${c.phone} · ${c.email || 'no email'} · ${c.address || 'no address'} · ${c.nationality || ''}`}
        actions={
          <>
            <Button variant="ghost" onClick={() => setEdit(true)}>
              <IconEdit size={15} /> Edit
            </Button>
            <Button onClick={() => setBookingModal(true)}>
              <IconBooking size={15} /> New Booking
            </Button>
            <Button variant="ghost" onClick={() => setIncomeModal(true)}>
              <IconIncome size={15} /> Record Payment
            </Button>
            <Button variant="ghost" className="!text-rose-600" onClick={askDelete}>
              <IconTrash size={15} />
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Bookings" value={s.bookingCount || 0} tone="sky" icon={<IconBooking size={18} />} />
        <StatCard label="Total Booked Value" value={npr(s.totalBooked)} tone="brand" icon={<IconCustomer size={18} />} />
        <StatCard label="Total Paid" value={npr(s.totalPaid)} tone="emerald" icon={<IconIncome size={18} />} />
        <StatCard label="Outstanding Balance" value={npr(s.outstanding)} tone="amber" icon={<IconAlert size={18} />} />
      </div>

      {c.notes && (
        <Card>
          <p className="label">Customer notes</p>
          <p className="text-sm text-slate-600">{c.notes}</p>
        </Card>
      )}

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'bookings', label: 'Booking History', count: c.bookings?.length },
          { id: 'payments', label: 'Payment History', count: c.incomes?.length },
        ]}
      />

      {tab === 'bookings' && (
        <Card pad={false}>
          <Table
            columns={[
              { label: 'Booking ID', render: (r) => <span className="font-bold text-brand-700">{r.bookingId}</span> },
              { label: 'Tour', render: (r) => r.tour?.name || r.destination },
              { label: 'Travel date', render: (r) => fmtDate(r.travelDate) },
              { label: 'Pax', align: 'right', render: (r) => r.people },
              { label: 'Package', align: 'right', render: (r) => <Money value={r.packagePrice} /> },
              { label: 'Paid', align: 'right', render: (r) => <Money value={r.paid} muted /> },
              { label: 'Due', align: 'right', render: (r) => (r.due > 0 ? <span className="font-bold text-amber-600">{npr(r.due)}</span> : <span className="text-emerald-600">—</span>) },
              { label: 'Payment', render: (r) => <Badge>{r.paymentStatus}</Badge> },
              { label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
              {
                label: '',
                render: (r) => (
                  <Link to={`/tours/${r.tour?._id}`} className="text-xs font-bold text-brand-700 hover:underline" onClick={(e) => e.stopPropagation()}>
                    View tour
                  </Link>
                ),
              },
            ]}
            rows={c.bookings}
            keyOf={(r) => r._id}
            empty="This customer has no bookings yet."
            onRowClick={(r) => r.tour?._id && navigate(`/tours/${r.tour._id}`)}
          />
        </Card>
      )}

      {tab === 'payments' && (
        <Card pad={false}>
          <Table
            columns={[
              { label: 'Date', render: (r) => fmtDate(r.date) },
              { label: 'Title', render: (r) => <span className="font-semibold text-slate-800">{r.title}</span> },
              { label: 'Type', render: (r) => labelOf(INCOME_CATEGORIES, r.category) },
              { label: 'Tour', render: (r) => r.tour?.name || '—' },
              { label: 'Method', render: (r) => labelOf(PAYMENT_METHODS, r.method) },
              { label: 'Reference', render: (r) => <span className="text-xs text-slate-500">{r.reference || '—'}</span> },
              { label: 'Amount', align: 'right', render: (r) => <Money value={r.amount} /> },
              { label: 'Received', align: 'right', render: (r) => <Money value={r.receivedAmount} muted /> },
              { label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
              {
                label: '',
                render: (r) =>
                  r.receiptPath ? (
                    <button className="text-xs font-bold text-brand-700 hover:underline" onClick={() => setPreview(r)}>
                      Receipt
                    </button>
                  ) : null,
              },
            ]}
            rows={c.incomes}
            keyOf={(r) => r._id}
            empty="No payments recorded yet."
          />
        </Card>
      )}

      <CustomerForm open={edit} onClose={() => setEdit(false)} initial={c} onSaved={refetch} />
      <BookingForm open={bookingModal} onClose={() => setBookingModal(false)} onSaved={refetch} />
      <IncomeForm open={incomeModal} onClose={() => setIncomeModal(false)} defaults={{ customer: id, category: 'full_payment' }} onSaved={refetch} />

      <Modal open={!!preview} onClose={() => setPreview(null)} title="Payment receipt" size="sm">
        {preview?.receiptPath?.match(/\.(png|jpe?g|gif|webp)$/i) ? (
          <img src={mediaUrl(preview.receiptPath)} alt="receipt" className="w-full rounded-xl" />
        ) : (
          <a href={mediaUrl(preview?.receiptPath)} target="_blank" rel="noreferrer" className="btn-primary">
            Open receipt document
          </a>
        )}
      </Modal>

      <div className="pt-2 text-center text-xs text-slate-400">
        <Link to="/customers" className="font-semibold text-brand-700 hover:underline">
          ← Back to all customers
        </Link>
      </div>
    </div>
  );
}
