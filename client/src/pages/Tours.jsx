import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiGet, apiPost, apiPut, apiDel } from '../api/client';
import { useToast, useConfirm } from '../context/AppContext';
import { useFetch } from '../lib/useFetch';
import {
  PageHeader, Card, Table, Badge, SearchInput, Select, Input, Textarea, Field, Modal,
  Button, AddButton, ErrorBox, Money, Tabs, EmptyState,
} from '../components/ui';
import { IconTour, IconEdit, IconTrash, IconProfit, IconIncome, IconExpense, IconBooking } from '../components/icons';
import { npr, fmtDate, pct } from '../lib/format';

export const TOUR_STATUSES = [
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'ongoing', label: 'Ongoing' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

const BLANK = {
  name: '', destination: '', startLocation: 'Kathmandu', endLocation: 'Kathmandu',
  departureDate: '', returnDate: '', days: 3, nights: 2, travellers: 2,
  guide: '', driver: '', vehicle: '', hotel: '', meals: '', description: '', notes: '',
  status: 'upcoming', color: '#0ea5e9',
};

export function TourForm({ open, onClose, initial, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(initial ? { ...initial } : BLANK);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  React.useEffect(() => {
    if (open) {
      setForm(initial ? { ...initial } : BLANK);
      setErrors({});
    }
  }, [open, initial]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const validate = () => {
    const e = {};
    if (!form.name?.trim()) e.name = 'Tour name is required';
    if (!form.destination?.trim()) e.destination = 'Destination is required';
    if (!form.departureDate) e.departureDate = 'Departure date is required';
    if (!form.returnDate) e.returnDate = 'Return date is required';
    if (form.departureDate && form.returnDate && new Date(form.returnDate) < new Date(form.departureDate)) {
      e.returnDate = 'Return date cannot be before departure date';
    }
    if (Number(form.days) < 1) e.days = 'Minimum 1 day';
    if (Number(form.travellers) < 0) e.travellers = 'Cannot be negative';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = {
        ...form,
        days: Number(form.days),
        nights: Number(form.nights),
        travellers: Number(form.travellers),
      };
      const res = initial?._id ? await apiPut(`/tours/${initial._id}`, payload) : await apiPost('/tours', payload);
      toast.success(initial ? 'Tour updated successfully' : 'Tour created successfully');
      onSaved?.(res.data);
      onClose();
    } catch (err) {
      setErrors({ _form: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={initial ? `Edit Tour · ${initial.name}` : 'Create New Tour'}
      subtitle="All fields feed directly into your financial reports"
      footer={
        <>
          <Button variant="ghost" type="button" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="tour-form" loading={saving}>{initial ? 'Save changes' : 'Create tour'}</Button>
        </>
      }
    >
      <form id="tour-form" onSubmit={submit} className="space-y-4">
        {errors._form && <ErrorBox message={errors._form} />}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Tour name" required error={errors.name} className="sm:col-span-2">
            <Input value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Pokhara Leisure Tour" />
          </Field>
          <Field label="Destination" required error={errors.destination}>
            <Input value={form.destination} onChange={(e) => set('destination', e.target.value)} placeholder="e.g. Pokhara" />
          </Field>
          <Field label="Status">
            <Select value={form.status} onChange={(e) => set('status', e.target.value)}>
              {TOUR_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </Select>
          </Field>
          <Field label="Starting location">
            <Input value={form.startLocation} onChange={(e) => set('startLocation', e.target.value)} />
          </Field>
          <Field label="Ending location">
            <Input value={form.endLocation} onChange={(e) => set('endLocation', e.target.value)} />
          </Field>
          <Field label="Departure date" required error={errors.departureDate}>
            <Input type="date" value={form.departureDate ? String(form.departureDate).slice(0, 10) : ''} onChange={(e) => set('departureDate', e.target.value)} />
          </Field>
          <Field label="Return date" required error={errors.returnDate}>
            <Input type="date" value={form.returnDate ? String(form.returnDate).slice(0, 10) : ''} onChange={(e) => set('returnDate', e.target.value)} />
          </Field>
          <Field label="Duration (days)" required error={errors.days}>
            <Input type="number" min="1" value={form.days} onChange={(e) => set('days', e.target.value)} />
          </Field>
          <Field label="Nights">
            <Input type="number" min="0" value={form.nights} onChange={(e) => set('nights', e.target.value)} />
          </Field>
          <Field label="Number of travellers" error={errors.travellers}>
            <Input type="number" min="0" value={form.travellers} onChange={(e) => set('travellers', e.target.value)} />
          </Field>
          <Field label="Calendar colour">
            <div className="flex items-center gap-2">
              <input type="color" value={form.color || '#0ea5e9'} onChange={(e) => set('color', e.target.value)} className="h-10 w-14 cursor-pointer rounded-lg border border-slate-300 bg-white p-1" />
              <Input value={form.color} onChange={(e) => set('color', e.target.value)} />
            </div>
          </Field>
          <Field label="Tour guide">
            <Input value={form.guide} onChange={(e) => set('guide', e.target.value)} placeholder="Guide name" />
          </Field>
          <Field label="Driver">
            <Input value={form.driver} onChange={(e) => set('driver', e.target.value)} placeholder="Driver name" />
          </Field>
          <Field label="Vehicle">
            <Input value={form.vehicle} onChange={(e) => set('vehicle', e.target.value)} placeholder="e.g. Toyota Coaster (Bus)" />
          </Field>
          <Field label="Hotel / accommodation">
            <Input value={form.hotel} onChange={(e) => set('hotel', e.target.value)} placeholder="Hotel name" />
          </Field>
          <Field label="Food & meal arrangement" className="sm:col-span-2">
            <Input value={form.meals} onChange={(e) => set('meals', e.target.value)} placeholder="e.g. Breakfast, Lunch & Dinner included" />
          </Field>
          <Field label="Description" className="sm:col-span-2">
            <Textarea value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="What does this tour include?" />
          </Field>
          <Field label="Internal notes" className="sm:col-span-2">
            <Textarea value={form.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Notes for your team" />
          </Field>
        </div>
      </form>
    </Modal>
  );
}

export default function Tours() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('-departureDate');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const toast = useToast();
  const confirm = useConfirm();
  const navigate = useNavigate();

  const query = `/tours?search=${encodeURIComponent(search)}&status=${status}&sort=${sort}`;
  const { data, loading, error, refetch, setData } = useFetch(query, [search, status, sort]);

  const rows = data || [];

  const totals = useMemo(() => {
    return rows.reduce(
      (a, r) => ({
        revenue: a.revenue + (r.financials?.revenue || 0),
        expense: a.expense + (r.financials?.expense || 0),
        profit: a.profit + (r.financials?.profit || 0),
      }),
      { revenue: 0, expense: 0, profit: 0 }
    );
  }, [rows]);

  const askDelete = async (row) => {
    const ok = await confirm({
      title: `Delete tour "${row.name}"?`,
      message: 'This will permanently remove the tour. Tours with bookings or transactions cannot be deleted — you would need to mark them as Cancelled instead.',
      confirmText: 'Delete tour',
      danger: true,
    });
    if (!ok) return;
    try {
      await apiDel(`/tours/${row._id}`);
      toast.success('Tour deleted');
      refetch();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const columns = [
    {
      label: 'Tour',
      render: (r) => (
        <div className="flex items-center gap-3">
          <span className="h-9 w-1.5 shrink-0 rounded-full" style={{ background: r.color || '#0ea5e9' }} />
          <div className="min-w-0">
            <p className="truncate font-semibold text-slate-800">{r.name}</p>
            <p className="truncate text-xs text-slate-400">{r.destination}</p>
          </div>
        </div>
      ),
    },
    { label: 'Departure', render: (r) => <span className="whitespace-nowrap text-slate-600">{fmtDate(r.departureDate)}</span> },
    { label: 'Days', align: 'right', render: (r) => `${r.days}D/${r.nights}N` },
    { label: 'Pax', align: 'right', render: (r) => r.travellers },
    { label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
    { label: 'Revenue', align: 'right', render: (r) => <Money value={r.financials?.revenue} /> },
    { label: 'Expenses', align: 'right', render: (r) => <Money value={r.financials?.expense} muted /> },
    {
      label: 'Profit',
      align: 'right',
      render: (r) => (
        <span className={`font-bold tabular-nums ${r.financials?.profit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
          {npr(r.financials?.profit)} <span className="text-[10px] font-medium opacity-60">({pct(r.financials?.margin)})</span>
        </span>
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
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Tour Management"
        subtitle="Create, track and financially analyse every tour"
        actions={
          <AddButton onClick={() => { setEditing(null); setModal(true); }}>New Tour</AddButton>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Tours', value: rows.length, tone: 'text-slate-800' },
          { label: 'Total Revenue', value: npr(totals.revenue), tone: 'text-brand-700' },
          { label: 'Total Expenses', value: npr(totals.expense), tone: 'text-rose-600' },
          { label: 'Net Profit', value: npr(totals.profit), tone: totals.profit >= 0 ? 'text-emerald-600' : 'text-rose-600' },
        ].map((s) => (
          <div key={s.label} className="card px-4 py-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{s.label}</p>
            <p className={`mt-1 truncate text-base font-extrabold tabular-nums ${s.tone}`}>{s.value}</p>
          </div>
        ))}
      </div>

      <Card pad={false}>
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 px-4 py-3">
          <SearchInput value={search} onChange={setSearch} placeholder="Search tours, destinations, guides…" className="w-full sm:w-72" />
          <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-40">
            <option value="">All statuses</option>
            {TOUR_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </Select>
          <Select value={sort} onChange={(e) => setSort(e.target.value)} className="w-52">
            <option value="-departureDate">Newest departure</option>
            <option value="departureDate">Oldest departure</option>
            <option value="name">Name A–Z</option>
            <option value="-financials.revenue">Highest revenue</option>
            <option value="-financials.profit">Highest profit</option>
          </Select>
          <span className="ml-auto text-xs font-semibold text-slate-400">{rows.length} tour(s)</span>
        </div>

        <ErrorBox message={error} onRetry={refetch} />
        <Table
          columns={columns}
          rows={rows}
          keyOf={(r) => r._id}
          loading={loading}
          empty="No tours found. Create your first tour to get started."
          onRowClick={(r) => navigate(`/tours/${r._id}`)}
        />
      </Card>

      <TourForm open={modal} onClose={() => setModal(false)} initial={editing} onSaved={refetch} />
    </div>
  );
}
