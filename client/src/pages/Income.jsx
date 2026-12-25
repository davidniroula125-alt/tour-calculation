import React, { useState } from 'react';
import { useFetch } from '../lib/useFetch';
import { useToast, useConfirm } from '../context/AppContext';
import { apiDel, apiPost } from '../api/client';
import {
  PageHeader, Card, Table, Badge, SearchInput, Select, Input, Button, AddButton,
  ErrorBox, Money, StatCard, Field, FileButton, Modal,
} from '../components/ui';
import { IncomeForm } from '../components/forms';
import { INCOME_CATEGORIES, PAYMENT_METHODS, labelOf } from '../lib/constants';
import { npr, fmtDate, todayISO, monthStartISO, yearStartISO } from '../lib/format';
import { mediaUrl } from '../lib/url';
import { IconIncome, IconAlert, IconEdit, IconTrash, IconUpload, IconDownload, IconFile } from '../components/icons';

export default function Income() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [method, setMethod] = useState('');
  const [status, setStatus] = useState('');
  const [tour, setTour] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [preset, setPreset] = useState('all');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [uploadFor, setUploadFor] = useState(null);
  const [uploading, setUploading] = useState(false);

  const toast = useToast();
  const confirm = useConfirm();

  const { data: tours } = useFetch('/tours?sort=-departureDate');
  const url = `/income?search=${encodeURIComponent(search)}&category=${category}&method=${method}&status=${status}&tour=${tour}&from=${from}&to=${to}`;
  const { data, loading, error, refetch } = useFetch(url, [search, category, method, status, tour, from, to]);
  const rows = data || [];

  const summary = rows.reduce(
    (a, r) => ({ amount: a.amount + r.amount, received: a.received + r.receivedAmount }),
    { amount: 0, received: 0 }
  );

  const applyPreset = (p) => {
    setPreset(p);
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
      title: 'Delete this income record?',
      message: `"${row.title}" — NPR ${row.amount.toLocaleString('en-IN')} will be removed and all totals will be recalculated.`,
      confirmText: 'Delete record',
      danger: true,
    });
    if (!ok) return;
    try {
      await apiDel(`/income/${row._id}`);
      toast.success('Income deleted — totals updated');
      refetch();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const uploadReceipt = async (file) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('type', 'receipt');
      fd.append('income', uploadFor._id);
      if (uploadFor?.customer) fd.append('customer', uploadFor.customer._id || uploadFor.customer);
      if (uploadFor?.tour) fd.append('tour', uploadFor.tour._id || uploadFor.tour);
      await apiPost('/documents/upload', fd);
      toast.success('Receipt uploaded');
      setUploadFor(null);
      refetch();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  };

  const exportCSV = () => {
    const header = ['Date', 'Title', 'Category', 'Customer', 'Tour', 'Method', 'Reference', 'Amount', 'Received', 'Status'];
    const esc = (s) => `"${String(s ?? '').replace(/"/g, '""')}"`;
    const body = rows.map((r) =>
      [fmtDate(r.date), r.title, labelOf(INCOME_CATEGORIES, r.category), r.customer?.name || '', r.tour?.name || '',
        labelOf(PAYMENT_METHODS, r.method), r.reference || '', r.amount, r.receivedAmount, r.status].map(esc).join(',')
    );
    const csv = '\uFEFF' + [header.map(esc).join(','), ...body].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `income-${Date.now()}.csv`;
    a.click();
    toast.success('CSV exported');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Income Management"
        subtitle="Every rupee received — advances, full payments and business income"
        actions={
          <>
            <Button variant="ghost" onClick={exportCSV}>
              <IconDownload size={15} /> CSV
            </Button>
            <AddButton onClick={() => { setEditing(null); setModal(true); }}>Record Income</AddButton>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Records Shown" value={rows.length} tone="sky" icon={<IconFile size={18} />} />
        <StatCard label="Billed Income" value={npr(summary.amount)} tone="brand" icon={<IconIncome size={18} />} />
        <StatCard label="Money Received" value={npr(summary.received)} tone="emerald" icon={<IconIncome size={18} />} />
        <StatCard label="Still Receivable" value={npr(summary.amount - summary.received)} tone="amber" icon={<IconAlert size={18} />} />
      </div>

      <Card pad={false}>
        <div className="space-y-3 border-b border-slate-200 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            {[
              ['all', 'All time'], ['today', 'Today'], ['week', 'This week'], ['month', 'This month'], ['year', 'This year'],
            ].map(([id, label]) => (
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
            <SearchInput value={search} onChange={setSearch} placeholder="Search title, reference…" className="w-full sm:w-56" />
            <Field label="From"><Input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPreset('custom'); }} className="w-40" /></Field>
            <Field label="To"><Input type="date" value={to} onChange={(e) => { setTo(e.target.value); setPreset('custom'); }} className="w-40" /></Field>
            <Field label="Category">
              <Select value={category} onChange={(e) => setCategory(e.target.value)} className="w-52">
                <option value="">All categories</option>
                {INCOME_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </Select>
            </Field>
            <Field label="Payment method">
              <Select value={method} onChange={(e) => setMethod(e.target.value)} className="w-40">
                <option value="">All methods</option>
                {PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
              </Select>
            </Field>
            <Field label="Status">
              <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-36">
                <option value="">All</option>
                <option value="paid">Paid</option>
                <option value="partial">Partial</option>
                <option value="pending">Pending</option>
              </Select>
            </Field>
            <Field label="Tour">
              <Select value={tour} onChange={(e) => setTour(e.target.value)} className="w-52">
                <option value="">All tours</option>
                {(tours || []).map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
              </Select>
            </Field>
            {(search || category || method || status || tour || from || to) && (
              <button
                className="btn-ghost btn-sm mb-1"
                onClick={() => { setSearch(''); setCategory(''); setMethod(''); setStatus(''); setTour(''); setFrom(''); setTo(''); setPreset('all'); }}
              >
                Clear filters
              </button>
            )}
          </div>
        </div>

        <ErrorBox message={error} onRetry={refetch} />
        <Table
          columns={[
            { label: 'Date', render: (r) => <span className="whitespace-nowrap text-slate-600">{fmtDate(r.date)}</span> },
            {
              label: 'Income',
              render: (r) => (
                <div>
                  <p className="font-semibold text-slate-800">{r.title}</p>
                  {r.reference && <p className="text-xs text-slate-400">Ref: {r.reference}</p>}
                </div>
              ),
            },
            { label: 'Type', render: (r) => <span className="text-slate-600">{labelOf(INCOME_CATEGORIES, r.category)}</span> },
            { label: 'Customer', render: (r) => r.customer?.name || <span className="text-slate-300">—</span> },
            { label: 'Tour', render: (r) => <span className="text-slate-500">{r.tour?.name || '—'}</span> },
            { label: 'Method', render: (r) => labelOf(PAYMENT_METHODS, r.method) },
            { label: 'Amount', align: 'right', render: (r) => <Money value={r.amount} /> },
            { label: 'Received', align: 'right', render: (r) => <Money value={r.receivedAmount} muted /> },
            { label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
            {
              label: '',
              align: 'right',
              render: (r) => (
                <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                  <button className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" title="Upload receipt" onClick={() => setUploadFor(r)}>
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
          empty="No income records match your filters."
        />
      </Card>

      <IncomeForm open={modal} onClose={() => setModal(false)} initial={editing} onSaved={refetch} />

      <Modal open={!!uploadFor} onClose={() => setUploadFor(null)} title="Upload payment receipt" size="sm" subtitle={uploadFor?.title}>
        <div className="space-y-3">
          {uploadFor?.receiptPath && (
            <a href={mediaUrl(uploadFor.receiptPath)} target="_blank" rel="noreferrer" className="block text-sm font-semibold text-brand-700 underline">
              View current receipt
            </a>
          )}
          <FileButton onFile={uploadReceipt} className="w-full">
            {uploading ? 'Uploading…' : 'Choose receipt file (image or PDF)'}
          </FileButton>
          <p className="text-xs text-slate-400">The receipt is linked to this income record and stored in Documents.</p>
        </div>
      </Modal>
    </div>
  );
}
