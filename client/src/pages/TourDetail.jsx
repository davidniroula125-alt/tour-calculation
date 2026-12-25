import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useFetch } from '../lib/useFetch';
import { useToast, useConfirm } from '../context/AppContext';
import { apiDel } from '../api/client';
import { PageHeader, Card, Badge, Table, Button, Tabs, ErrorBox, Spinner, Money, Modal } from '../components/ui';
import { TourForm } from './Tours';
import { ExpenseForm, IncomeForm, BookingForm } from '../components/forms';
import { npr, fmtDate, pct } from '../lib/format';
import { mediaUrl } from '../lib/url';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, PAYMENT_METHODS, labelOf } from '../lib/constants';
import { IconEdit, IconTrash, IconIncome, IconExpense, IconProfit, IconBooking, IconClock } from '../components/icons';

function Donut({ value, max, color }) {
  const pctVal = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
      <div className="h-full rounded-full" style={{ width: `${pctVal}%`, background: color }} />
    </div>
  );
}

export default function TourDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const confirm = useConfirm();
  const [tab, setTab] = useState('overview');
  const [editTour, setEditTour] = useState(false);
  const [expenseModal, setExpenseModal] = useState(false);
  const [incomeModal, setIncomeModal] = useState(false);
  const [bookingModal, setBookingModal] = useState(false);
  const [preview, setPreview] = useState(null);

  const { data: tour, loading, error, refetch } = useFetch(`/tours/${id}`);

  if (loading && !tour) {
    return (
      <div className="flex items-center justify-center gap-3 py-24 text-slate-500">
        <Spinner className="h-7 w-7 text-brand-600" /> Loading tour…
      </div>
    );
  }
  if (error) return <ErrorBox message={error} onRetry={refetch} />;
  if (!tour) return null;

  const f = tour.financials || {};
  const expenseRows = Object.entries(f.expenseByCategory || {})
    .map(([cat, amt]) => ({ cat, amt }))
    .sort((a, b) => b.amt - a.amt);

  const askDelete = async () => {
    const ok = await confirm({
      title: `Delete "${tour.name}"?`,
      message: 'Tours with bookings or transactions cannot be deleted. Consider marking the tour as Cancelled instead.',
      confirmText: 'Delete tour',
      danger: true,
    });
    if (!ok) return;
    try {
      await apiDel(`/tours/${id}`);
      toast.success('Tour deleted');
      navigate('/tours');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const financialCards = [
    { label: 'Tour Revenue', value: npr(f.revenue), tone: 'text-brand-700', icon: <IconIncome size={16} />, sub: `${f.bookingsCount || 0} booking(s)` },
    { label: 'Money Received', value: npr(f.received), tone: 'text-emerald-600', icon: <IconIncome size={16} />, sub: `Receivable ${npr(f.receivable)}` },
    { label: 'Total Expenses', value: npr(f.expense), tone: 'text-rose-600', icon: <IconExpense size={16} />, sub: `${f.expenseCount || 0} record(s)` },
    { label: 'Money Paid', value: npr(f.paid), tone: 'text-slate-700', icon: <IconExpense size={16} />, sub: `Payable ${npr(f.payable)}` },
    { label: f.profit >= 0 ? 'Net Profit' : 'Net Loss', value: npr(Math.abs(f.profit || 0)), tone: f.profit >= 0 ? 'text-emerald-600' : 'text-rose-600', icon: <IconProfit size={16} />, sub: `Margin ${pct(f.margin)}` },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={tour.name}
        subtitle={`${tour.destination} · ${fmtDate(tour.departureDate)} – ${fmtDate(tour.returnDate)} · ${tour.days}D/${tour.nights}N · ${tour.travellers} travellers`}
        actions={
          <>
            <Badge>{tour.status}</Badge>
            <Button variant="ghost" onClick={() => setEditTour(true)}>
              <IconEdit size={15} /> Edit
            </Button>
            <Button variant="ghost" onClick={() => setIncomeModal(true)}>
              <IconIncome size={15} /> Add Income
            </Button>
            <Button variant="ghost" onClick={() => setExpenseModal(true)}>
              <IconExpense size={15} /> Add Expense
            </Button>
            <Button onClick={() => setBookingModal(true)}>
              <IconBooking size={15} /> New Booking
            </Button>
            <Button variant="ghost" className="!text-rose-600" onClick={askDelete}>
              <IconTrash size={15} />
            </Button>
          </>
        }
      />

      {/* financial headline */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {financialCards.map((c) => (
          <div key={c.label} className="card p-4">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{c.label}</p>
              <span className="text-slate-300">{c.icon}</span>
            </div>
            <p className={`mt-1.5 text-lg font-extrabold tabular-nums ${c.tone}`}>{c.value}</p>
            <p className="mt-0.5 text-[11px] text-slate-400">{c.sub}</p>
          </div>
        ))}
      </div>

      {/* profit bar */}
      <Card>
        <div className="flex flex-wrap items-center gap-4">
          <div className="min-w-[220px] flex-1">
            <div className="mb-1.5 flex justify-between text-xs font-semibold">
              <span className="text-slate-500">Revenue {npr(f.revenue)}</span>
              <span className="text-slate-500">Expenses {npr(f.expense)}</span>
            </div>
            <div className="flex h-4 w-full overflow-hidden rounded-full bg-slate-100">
              <div className="bg-brand-600" style={{ width: `${f.revenue > 0 ? 100 : 0}%` }} />
            </div>
            <div className="mt-1 flex h-4 w-full overflow-hidden rounded-full bg-slate-100">
              <div className="bg-rose-500" style={{ width: `${f.revenue > 0 ? Math.min(100, (f.expense / f.revenue) * 100) : 0}%` }} />
            </div>
          </div>
          <div className={`rounded-xl px-5 py-3 text-center ${f.profit >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
            <p className="text-[10px] font-bold uppercase tracking-wider opacity-70">{f.profit >= 0 ? 'Tour Profit' : 'Tour Loss'}</p>
            <p className="text-2xl font-extrabold tabular-nums">{npr(Math.abs(f.profit || 0))}</p>
            <p className="text-xs font-semibold opacity-70">{pct(f.margin)} margin</p>
          </div>
        </div>
      </Card>

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'overview', label: 'Overview' },
          { id: 'bookings', label: 'Bookings', count: tour.bookings?.length },
          { id: 'income', label: 'Income', count: tour.incomes?.length },
          { id: 'expenses', label: 'Expenses', count: tour.expenses?.length },
        ]}
      />

      {tab === 'overview' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <Card title="Tour Details" className="lg:col-span-2">
            <dl className="grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
              {[
                ['Destination', tour.destination],
                ['Start / End', `${tour.startLocation || '-'} → ${tour.endLocation || '-'}`],
                ['Departure', fmtDate(tour.departureDate)],
                ['Return', fmtDate(tour.returnDate)],
                ['Duration', `${tour.days} days / ${tour.nights} nights`],
                ['Travellers', tour.travellers],
                ['Tour guide', tour.guide || '-'],
                ['Driver', tour.driver || '-'],
                ['Vehicle', tour.vehicle || '-'],
                ['Hotel', tour.hotel || '-'],
                ['Meals', tour.meals || '-'],
                ['Bookings', `${f.bookingsCount || 0} (${f.bookedPeople || 0} pax booked)`],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 border-b border-dashed border-slate-100 py-1.5">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">{k}</dt>
                  <dd className="text-right text-sm font-medium text-slate-700">{v}</dd>
                </div>
              ))}
            </dl>
            {(tour.description || tour.notes) && (
              <div className="mt-4 space-y-3">
                {tour.description && (
                  <div>
                    <p className="label">Description</p>
                    <p className="text-sm leading-relaxed text-slate-600">{tour.description}</p>
                  </div>
                )}
                {tour.notes && (
                  <div>
                    <p className="label">Notes</p>
                    <p className="text-sm leading-relaxed text-slate-600">{tour.notes}</p>
                  </div>
                )}
              </div>
            )}
          </Card>

          <Card title="Expense Breakdown by Category">
            {expenseRows.length ? (
              <div className="space-y-3">
                {expenseRows.map((r) => (
                  <div key={r.cat}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="font-medium text-slate-600">{labelOf(EXPENSE_CATEGORIES, r.cat)}</span>
                      <span className="font-bold tabular-nums text-slate-800">{npr(r.amt)}</span>
                    </div>
                    <Donut value={r.amt} max={expenseRows[0].amt} color="#f43f5e" />
                  </div>
                ))}
                <div className="flex justify-between border-t border-slate-200 pt-3 text-sm font-bold">
                  <span>Total</span>
                  <span className="tabular-nums text-rose-600">{npr(f.expense)}</span>
                </div>
              </div>
            ) : (
              <p className="py-6 text-center text-sm text-slate-400">No expenses recorded for this tour yet.</p>
            )}
          </Card>
        </div>
      )}

      {tab === 'bookings' && (
        <Card pad={false}>
          <Table
            columns={[
              { label: 'Booking ID', render: (r) => <span className="font-bold text-brand-700">{r.bookingId}</span> },
              { label: 'Customer', render: (r) => r.customer?.name || '-' },
              { label: 'Travel date', render: (r) => fmtDate(r.travelDate) },
              { label: 'Pax', align: 'right', render: (r) => r.people },
              { label: 'Package', align: 'right', render: (r) => <Money value={r.packagePrice} /> },
              { label: 'Paid', align: 'right', render: (r) => <Money value={r.paid} muted /> },
              { label: 'Due', align: 'right', render: (r) => (r.due > 0 ? <span className="font-bold text-amber-600">{npr(r.due)}</span> : <span className="text-emerald-600">Settled</span>) },
              { label: 'Payment', render: (r) => <Badge>{r.paymentStatus}</Badge> },
              { label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
            ]}
            rows={tour.bookings}
            keyOf={(r) => r._id}
            empty="No bookings on this tour yet."
          />
        </Card>
      )}

      {tab === 'income' && (
        <Card pad={false}>
          <Table
            columns={[
              { label: 'Date', render: (r) => fmtDate(r.date) },
              { label: 'Title', render: (r) => <span className="font-semibold text-slate-800">{r.title}</span> },
              { label: 'Type', render: (r) => labelOf(INCOME_CATEGORIES, r.category) },
              { label: 'Customer', render: (r) => r.customer?.name || '-' },
              { label: 'Method', render: (r) => labelOf(PAYMENT_METHODS, r.method) },
              { label: 'Amount', align: 'right', render: (r) => <Money value={r.amount} /> },
              { label: 'Received', align: 'right', render: (r) => <Money value={r.receivedAmount} muted /> },
              { label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
            ]}
            rows={tour.incomes}
            keyOf={(r) => r._id}
            empty="No income recorded for this tour."
          />
        </Card>
      )}

      {tab === 'expenses' && (
        <Card pad={false}>
          <Table
            columns={[
              { label: 'Date', render: (r) => fmtDate(r.date) },
              { label: 'Title', render: (r) => <span className="font-semibold text-slate-800">{r.title}</span> },
              { label: 'Category', render: (r) => labelOf(EXPENSE_CATEGORIES, r.category) },
              { label: 'Paid to', render: (r) => r.paidTo || '-' },
              { label: 'Method', render: (r) => labelOf(PAYMENT_METHODS, r.method) },
              { label: 'Amount', align: 'right', render: (r) => <Money value={r.amount} /> },
              { label: 'Paid', align: 'right', render: (r) => <Money value={r.paidAmount} muted /> },
              { label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
              {
                label: '',
                align: 'right',
                render: (r) => (
                  <button className="text-xs font-semibold text-brand-700 hover:underline" onClick={() => setPreview(r)}>
                    Bill
                  </button>
                ),
              },
            ]}
            rows={tour.expenses}
            keyOf={(r) => r._id}
            empty="No expenses recorded for this tour."
          />
        </Card>
      )}

      <TourForm open={editTour} onClose={() => setEditTour(false)} initial={tour} onSaved={refetch} />
      <ExpenseForm open={expenseModal} onClose={() => setExpenseModal(false)} defaults={{ tour: id }} onSaved={refetch} />
      <IncomeForm open={incomeModal} onClose={() => setIncomeModal(false)} defaults={{ tour: id }} onSaved={refetch} />
      <BookingForm open={bookingModal} onClose={() => setBookingModal(false)} onSaved={refetch} />

      <Modal open={!!preview} onClose={() => setPreview(null)} title="Attached bill / receipt" size="sm">
        {preview?.billPath ? (
          preview.billPath.match(/\.(png|jpe?g|gif|webp)$/i) ? (
            <img src={mediaUrl(preview.billPath)} alt="bill" className="w-full rounded-xl" />
          ) : (
            <a href={mediaUrl(preview.billPath)} target="_blank" rel="noreferrer" className="btn-primary">
              Open document
            </a>
          )
        ) : (
          <p className="text-sm text-slate-500">No bill uploaded for this expense.</p>
        )}
      </Modal>

      <div className="pt-2 text-center text-xs text-slate-400">
        <Link to="/tours" className="font-semibold text-brand-700 hover:underline">
          ← Back to all tours
        </Link>
      </div>
    </div>
  );
}
