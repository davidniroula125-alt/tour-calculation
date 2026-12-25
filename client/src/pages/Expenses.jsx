import React, { useState } from 'react';
import { useFetch } from '../lib/useFetch';
import { useToast, useConfirm } from '../context/AppContext';
import { apiDel, apiPost } from '../api/client';
import {
  PageHeader, Card, Table, Badge, SearchInput, Select, Input, Button, AddButton,
  ErrorBox, Money, StatCard, Field, FileButton, Modal,
} from '../components/ui';
import { ExpenseForm } from '../components/forms';
import { EXPENSE_CATEGORIES, PAYMENT_METHODS, labelOf } from '../lib/constants';
import { npr, fmtDate, todayISO, monthStartISO, yearStartISO } from '../lib/format';
import { mediaUrl } from '../lib/url';
import { IconExpense, IconAlert, IconEdit, IconTrash, IconUpload, IconDownload, IconFile, IconProfit } from '../components/icons';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const YEARS = Array.from({ length: 6 }, (_, i) => new Date().getFullYear() - i);

export default function Expenses() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [method, setMethod] = useState('');
  const [tour, setTour] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');
  const [preset, setPreset] = useState('all');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [uploadFor, setUploadFor] = useState(null);
  const [uploading, setUploading] = useState(false);

  const toast = useToast();
  const confirm = useConfirm();

  const { data: tours } = useFetch('/tours?sort=-departureDate');
  const url = `/expenses?search=${encodeURIComponent(search)}&category=${category}&method=${method}&tour=${tour}&from=${from}&to=${to}&month=${month}&year=${year}`;
  const { data, loading, error, refetch } = useFetch(url, [search, category, method, tour, from, to, month, year]);
  const rows = data || [];

  const summary = rows.reduce(
    (a, r) => ({ amount: a.amount + r.amount, paid: a.paid + r.paidAmount }),
    { amount: 0, paid: 0 }
  );

  const applyPreset = (p) => {
    setPreset(p);
    setMonth('');
    setYear('');
    if (p === 'all') { setFrom(''); setTo(''); }
    if (p === 'today') { setFrom(todayISO()); setTo(todayISO()); }
    if (p === 'week') {
      const d = new Date();
      const day = d.getDay() === 0 ? 7 : d.getDay();
      d.setDate(d.getDate() - day + 1);
      setFrom(d.toISOString().slice(0, 10));
      setTo(todayISO());
    }
    if (p === 'month') { setFrom(monthStartISO()); setTo(todayISO()); }
    if (p === 'year') { setFrom(yearStartISO()); setTo(todayISO()); }
  };

  const askDelete = async (row) => {
    const ok = await confirm({
      title: 'Delete this expense?',
      message: `"${row.title}" — NPR ${row.amount.toLocaleString('en-IN')} will be removed and all profit calculations will be updated.`,
      confirmText: 'Delete expense',
      danger: true,
    });
    if (!ok) return;
    try {
      await apiDel(`/expenses/${row._id}`);
      toast.success('Expense deleted — totals updated');
      refetch();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const uploadBill = async (file) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('type', 'other');
      fd.append('expense', uploadFor._id);
      if (uploadFor?.tour) fd.append('tour', uploadFor.tour._id || uploadFor.tour);
      if (uploadFor?.supplier) fd.append('supplier', uploadFor.supplier._id || uploadFor.supplier);
      await apiPost('/documents/upload', fd);
      toast.success('Bill uploaded');
      setUploadFor(null);
      refetch();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  };

  const exportCSV = () => {
    const header = ['Date', 'Title', 'Category', 'Tour', 'Paid To', 'Method', 'Amount', 'Paid', 'Payable', 'Status'];
    const esc = (s) => `"${String(s ?? '').replace(/"/g, '""')}"`;
    const body = rows.map((r) =>
      [fmtDate(r.date), r.title, labelOf(EXPENSE_CATEGORIES, r.category), r.tour?.name || '', r.paidTo || '',
        labelOf(PAYMENT_METHODS, r.method), r.amount, r.paidAmount, r.amount - r.paidAmount, r.status].map(esc).join(',')
    );
    const blob = new Blob(['\uFEFF' + [header.map(esc).join(','), ...body].join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `expenses-${Date.now()}.csv`;
    a.click();
    toast.success('CSV exported');
  };

  const clearFilters = () => {
    setSearch(''); setCategory(''); setMethod(''); setTour('');
    setFrom(''); setTo(''); setMonth(''); setYear(''); setPreset('all');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Expense Management"
        subtitle="Every business cost — vehicles, hotels, salaries, marketing and more"
        actions={
          <>
            <Button variant="ghost" onClick={exportCSV}>
              <IconDownload size={15} /> CSV
            </Button>
            <AddButton onClick={() => { setEditing(null); setModal(true); }}>Record Expense</AddButton>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Expenses Shown" value={rows.length} tone="sky" icon={<IconFile size={18} />} />
        <StatCard label="Total Expenses" value={npr(summary.amount)} tone="rose" icon={<IconExpense size={18} />} />
        <StatCard label="Money Paid" value={npr(summary.paid)} tone="emerald" icon={<IconExpense size={18} />} />
        <StatCard label="Still Payable" value={npr(summary.amount - summary.paid)} tone="amber" icon={<IconAlert size={18} />} />
      </div>

      <Card pad={false}>
        <div className="space-y-3 border-b border-slate-200 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            {[['all', 'All time'], ['today', 'Today'], ['week', 'This week'], ['month', 'This month'], ['year', 'This year']].map(([id, label]) => (
              <button
                key={id}
                onClick={() => applyPreset(id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${preset === id ? 'bg-brand-700 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <SearchInput value={search} onChange={setSearch} placeholder="Search expense, paid to…" className="w-full sm:w-56" />
            <Field label="From"><Input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setMonth(''); setYear(''); setPreset('custom'); }} className="w-40" /></Field>
            <Field label="To"><Input type="date" value={to} onChange={(e) => { setTo(e.target.value); setMonth(''); setYear(''); setPreset('custom'); }} className="w-40" /></Field>
            <Field label="Month">
              <Select value={month} onChange={(e) => { setMonth(e.target.value); setFrom(''); setTo(''); setPreset('custom'); }} className="w-36">
                <option value="">Month</option>
                {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
              </Select>
            </Field>
            <Field label="Year">
              <Select value={year} onChange={(e) => { setYear(e.target.value); setFrom(''); setTo(''); setPreset('custom'); }} className="w-28">
                <option value="">Year</option>
                {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
              </Select>
            </Field>
            <Field label="Category">
              <Select value={category} onChange={(e) => setCategory(e.target.value)} className="w-52">
                <option value="">All categories</option>
                {EXPENSE_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </Select>
            </Field>
            <Field label="Payment method">
              <Select value={method} onChange={(e) => setMethod(e.target.value)} className="w-40">
                <option value="">All methods</option>
                {PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
              </Select>
            </Field>
            <Field label="Tour">
              <Select value={tour} onChange={(e) => setTour(e.target.value)} className="w-52">
                <option value="">All tours</option>
                {(tours || []).map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
              </Select>
            </Field>
            {(search || category || method || tour || from || to || month || year) && (
              <button className="btn-ghost btn-sm mb-1" onClick={clearFilters}>Clear filters</button>
            )}
          </div>
        </div>

        <ErrorBox message={error} onRetry={refetch} />
        <Table
          columns={[
            { label: 'Date', render: (r) => <span className="whitespace-nowrap text-slate-600">{fmtDate(r.date)}</span> },
            {
              label: 'Expense',
              render: (r) => (
                <div>
                  <p className="font-semibold text-slate-800">{r.title}</p>
                  {r.notes && <p className="max-w-[240px] truncate text-xs text-slate-400">{r.notes}</p>}
                </div>
              ),
            },
            { label: 'Category', render: (r) => <span className="whitespace-nowrap text-slate-600">{labelOf(EXPENSE_CATEGORIES, r.category)}</span> },
            { label: 'Tour', render: (r) => <span className="text-slate-500">{r.tour?.name || '—'}</span> },
            { label: 'Paid to', render: (r) => <span className="text-slate-600">{r.paidTo || r.supplier?.name || '—'}</span> },
            { label: 'Method', render: (r) => labelOf(PAYMENT_METHODS, r.method) },
            { label: 'Amount', align: 'right', render: (r) => <Money value={r.amount} /> },
            { label: 'Paid', align: 'right', render: (r) => <Money value={r.paidAmount} muted /> },
            { label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
            {
              label: '',
              align: 'right',
              render: (r) => (
                <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                  <button className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" title="Upload bill" onClick={() => setUploadFor(r)}>
                    <IconUpload size={15} />
                  </button>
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
          empty="No expenses match your filters."
        />
      </Card>

      <ExpenseForm open={modal} onClose={() => setModal(false)} initial={editing} onSaved={refetch} />

      <Modal open={!!uploadFor} onClose={() => setUploadFor(null)} title="Upload bill / receipt" size="sm" subtitle={uploadFor?.title}>
        <div className="space-y-3">
          {uploadFor?.billPath && (
            <a href={mediaUrl(uploadFor.billPath)} target="_blank" rel="noreferrer" className="block text-sm font-semibold text-brand-700 underline">
              View current bill
            </a>
          )}
          <FileButton onFile={uploadBill} className="w-full">
            {uploading ? 'Uploading…' : 'Choose bill file (image or PDF)'}
          </FileButton>
          <p className="text-xs text-slate-400">Stored in Documents and linked to this expense.</p>
        </div>
      </Modal>
    </div>
  );
}
