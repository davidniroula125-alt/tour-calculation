import React, { useState } from 'react';
import { useFetch } from '../lib/useFetch';
import { useToast } from '../context/AppContext';
import { downloadFile } from '../api/client';
import { PageHeader, Card, Button, Field, Input, Select, ErrorBox, Spinner, Table, StatCard } from '../components/ui';
import { IconDownload, IconPrint, IconReport } from '../components/icons';
import { fmtDate, todayISO, monthStartISO, yearStartISO } from '../lib/format';

const REPORTS = [
  { id: 'income', label: 'Income Report', desc: 'Daily, monthly or yearly income with full transaction detail', tone: 'emerald' },
  { id: 'expenses', label: 'Expense Report', desc: 'Spending by date, category, tour and payment method', tone: 'rose' },
  { id: 'profit-loss', label: 'Company Profit & Loss', desc: 'Gross income, expenses, net profit, margin and cash view', tone: 'brand' },
  { id: 'tour-profit', label: 'Tour-wise Profit', desc: 'Revenue, cost and profit for every tour', tone: 'sky' },
  { id: 'customer-payments', label: 'Customer Payments', desc: 'Package value, received amount and outstanding dues', tone: 'amber' },
  { id: 'supplier-payments', label: 'Supplier Payments', desc: 'Billed, paid and outstanding balances per supplier', tone: 'indigo' },
  { id: 'revenue-by-tour', label: 'Revenue by Tour / Destination', desc: 'Which tours earn the most revenue', tone: 'brand' },
];

const PRESETS = {
  today: () => [todayISO(), todayISO()],
  week: () => {
    const d = new Date();
    const day = d.getDay() === 0 ? 7 : d.getDay();
    d.setDate(d.getDate() - day + 1);
    return [d.toISOString().slice(0, 10), todayISO()];
  },
  month: () => [monthStartISO(), todayISO()],
  year: () => [yearStartISO(), todayISO()],
  all: () => ['', ''],
};

export default function Reports() {
  const [type, setType] = useState('profit-loss');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [groupBy, setGroupBy] = useState('');
  const [downloading, setDownloading] = useState('');
  const toast = useToast();

  const url = `/reports/${type}?from=${from}&to=${to}${groupBy ? `&groupBy=${groupBy}` : ''}`;
  const { data, loading, error, refetch, meta } = useFetch(url, [type, from, to, groupBy]);
  const report = data;

  const runDownload = async (format) => {
    setDownloading(format);
    try {
      await downloadFile(`${url}&format=${format}`);
      toast.success(`${format.toUpperCase()} report downloaded`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDownloading('');
    }
  };

  const grouped = type === 'income' || type === 'expenses';

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reports & Analytics"
        subtitle="Generate professional financial reports and export to PDF, Excel or CSV"
      />

      {/* report picker */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {REPORTS.map((r) => (
          <button
            key={r.id}
            onClick={() => setType(r.id)}
            className={`card p-4 text-left transition hover:-translate-y-0.5 ${
              type === r.id ? 'border-2 border-brand-600 ring-4 ring-brand-600/10' : 'hover:border-brand-300'
            }`}
          >
            <div className="flex items-start gap-3">
              <div className={`rounded-xl p-2.5 ${type === r.id ? 'bg-brand-700 text-white' : 'bg-slate-100 text-slate-500'}`}>
                <IconReport size={18} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-800">{r.label}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{r.desc}</p>
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* controls */}
      <Card>
        <div className="flex flex-wrap items-end gap-3">
          <Field label="From date"><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-44" /></Field>
          <Field label="To date"><Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-44" /></Field>
          <Field label="Quick range">
            <Select value="" onChange={(e) => { const [f, t] = PRESETS[e.target.value](); setFrom(f); setTo(t); }} className="w-44">
              <option value="">Select range…</option>
              <option value="today">Today</option>
              <option value="week">This week</option>
              <option value="month">This month</option>
              <option value="year">This year</option>
              <option value="all">All time</option>
            </Select>
          </Field>
          {grouped && (
            <Field label="Group by">
              <Select value={groupBy} onChange={(e) => setGroupBy(e.target.value)} className="w-40">
                <option value="">Transaction detail</option>
                <option value="day">Daily totals</option>
                <option value="month">Monthly totals</option>
                <option value="year">Yearly totals</option>
              </Select>
            </Field>
          )}
          <div className="ml-auto flex flex-wrap gap-2">
            <Button variant="ghost" loading={downloading === 'csv'} onClick={() => runDownload('csv')}>
              <IconDownload size={15} /> CSV
            </Button>
            <Button variant="ghost" loading={downloading === 'excel'} onClick={() => runDownload('excel')}>
              <IconDownload size={15} /> Excel
            </Button>
            <Button variant="ghost" onClick={() => window.print()}>
              <IconPrint size={15} /> Print
            </Button>
            <Button loading={downloading === 'pdf'} onClick={() => runDownload('pdf')}>
              <IconDownload size={15} /> Download PDF
            </Button>
          </div>
        </div>
      </Card>

      <ErrorBox message={error} onRetry={refetch} />

      {loading && !report ? (
        <div className="flex items-center justify-center gap-3 py-16 text-slate-500">
          <Spinner className="h-7 w-7 text-brand-600" /> Generating report…
        </div>
      ) : report ? (
        <div className="space-y-5">
          {/* printable header */}
          <div className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <p className="text-lg font-extrabold text-brand-800">{report.title}</p>
                <p className="mt-1 text-sm text-slate-500">{report.subtitle}</p>
              </div>
              <div className="text-right text-xs text-slate-400">
                <p className="font-bold uppercase tracking-wide text-slate-500">Adventure Hunt Nepal</p>
                <p>Generated {new Date().toLocaleString('en-GB')}</p>
                <p>by {meta?.generatedBy || '—'}</p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {(report.summary || []).map((s) => (
                <div key={s.label} className="rounded-xl bg-slate-50 px-3 py-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{s.label}</p>
                  <p className="mt-1 truncate text-sm font-extrabold text-slate-800">{s.value}</p>
                </div>
              ))}
            </div>
          </div>

          <Card title={`${report.title} · ${report.rows?.length || 0} row(s)`} pad={false}>
            <Table
              columns={(report.columns || []).map((c) => ({
                label: c.label,
                align: c.align,
                render: (row) => {
                  const v = row[c.key];
                  if (c.money && typeof v === 'number') {
                    return <span className="tabular-nums">{v.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>;
                  }
                  if (c.key === 'profit' && typeof v === 'number') {
                    return <span className={`font-bold tabular-nums ${v >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>{v.toLocaleString('en-IN')}</span>;
                  }
                  return v;
                },
              }))}
              rows={report.rows || []}
              keyOf={(r, i) => i}
              empty="No data for the selected filters."
            />
          </Card>
        </div>
      ) : null}
    </div>
  );
}
