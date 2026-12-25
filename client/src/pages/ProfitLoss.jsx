import React, { useState } from 'react';
import { useFetch } from '../lib/useFetch';
import { PageHeader, Card, Table, Badge, Button, StatCard, Tabs, ErrorBox, Spinner, Field, Input, Money } from '../components/ui';
import { ProfitLossChart, PerformanceChart, ExpensePie, IncomeExpenseChart } from '../components/charts';
import { downloadFile } from '../api/client';
import { useToast } from '../context/AppContext';
import { npr, fmtDate, pct, todayISO, monthStartISO, yearStartISO } from '../lib/format';
import { IconIncome, IconExpense, IconProfit, IconAlert, IconDownload, IconPrint } from '../components/icons';

export default function ProfitLoss() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [tab, setTab] = useState('summary');
  const toast = useToast();

  const url = `/reports/profit-loss?from=${from}&to=${to}`;
  const { data, loading, error, refetch } = useFetch(url, [from, to]);
  const [downloading, setDownloading] = useState('');

  const totals = data?.extra?.totals;
  const series = data?.extra?.series || [];
  const breakdown = data?.extra?.breakdown || [];
  const tours = data?.extra?.tours || [];

  const setPreset = (p) => {
    if (p === 'month') { setFrom(monthStartISO()); setTo(todayISO()); }
    else if (p === 'year') { setFrom(yearStartISO()); setTo(todayISO()); }
    else if (p === 'all') { setFrom(''); setTo(''); }
  };

  const exportAs = async (format) => {
    setDownloading(format);
    try {
      await downloadFile(`/reports/profit-loss?format=${format}&from=${from}&to=${to}`);
      toast.success(`${format.toUpperCase()} report downloaded`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDownloading('');
    }
  };

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center gap-3 py-24 text-slate-500">
        <Spinner className="h-7 w-7 text-brand-600" /> Calculating profit & loss…
      </div>
    );
  }
  if (error) return <ErrorBox message={error} onRetry={refetch} />;
  if (!totals) return null;

  const totalIncome = series.reduce((s, r) => s + r.income, 0);
  const totalExpense = series.reduce((s, r) => s + r.expense, 0);
  const totalProfit = totalIncome - totalExpense;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Profit & Loss"
        subtitle="Automatic calculation from your actual recorded transactions — nothing hardcoded"
        actions={
          <>
            <Button variant="ghost" onClick={() => window.print()} className="!text-slate-600">
              <IconPrint size={15} /> Print
            </Button>
            <Button variant="ghost" loading={downloading === 'csv'} onClick={() => exportAs('csv')}>
              <IconDownload size={15} /> CSV
            </Button>
            <Button variant="ghost" loading={downloading === 'excel'} onClick={() => exportAs('excel')}>
              <IconDownload size={15} /> Excel
            </Button>
            <Button loading={downloading === 'pdf'} onClick={() => exportAs('pdf')}>
              <IconDownload size={15} /> PDF
            </Button>
          </>
        }
      />

      {/* period selector */}
      <Card>
        <div className="flex flex-wrap items-end gap-3">
          <Field label="From"><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-44" /></Field>
          <Field label="To"><Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-44" /></Field>
          <div className="flex gap-2 pb-0.5">
            <button className="btn-ghost btn-sm" onClick={() => setPreset('month')}>This month</button>
            <button className="btn-ghost btn-sm" onClick={() => setPreset('year')}>This year</button>
            <button className="btn-ghost btn-sm" onClick={() => setPreset('all')}>All time</button>
          </div>
          <span className="ml-auto text-xs font-semibold text-slate-400">
            {from || to ? `${fmtDate(from) || 'Inception'} – ${fmtDate(to) || 'Today'}` : 'All recorded history'}
          </span>
        </div>
      </Card>

      {/* headline */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Gross Income" value={npr(totals.grossIncome)} sub={`${totals.incomeCount} records · Received ${npr(totals.received)}`} tone="brand" icon={<IconIncome size={18} />} />
        <StatCard label="Total Expenses" value={npr(totals.totalExpense)} sub={`${totals.expenseCount} records · Paid ${npr(totals.paid)}`} tone="rose" icon={<IconExpense size={18} />} />
        <StatCard
          label={totals.isProfit ? 'Net Profit' : 'Net Loss'}
          value={npr(Math.abs(totals.netProfit))}
          sub={`Profit margin ${pct(totals.profitMargin)}`}
          tone={totals.isProfit ? 'emerald' : 'rose'}
          icon={<IconProfit size={18} />}
        />
        <StatCard label="Cash Position" value={npr(totals.cashBalance)} sub={`In ${npr(totals.received)} · Out ${npr(totals.paid)}`} tone="indigo" icon={<IconAlert size={18} />} />
      </div>

      {/* money distinction */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Money Received', value: totals.received, tone: 'text-emerald-600', note: 'In your account' },
          { label: 'Money Receivable', value: totals.receivable, tone: 'text-amber-600', note: 'Customers still owe' },
          { label: 'Money Paid', value: totals.paid, tone: 'text-slate-700', note: 'Settled to suppliers' },
          { label: 'Money Payable', value: totals.payable, tone: 'text-rose-600', note: 'Bills still due' },
        ].map((c) => (
          <div key={c.label} className="card border-l-4 border-l-slate-300 p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{c.label}</p>
            <p className={`mt-1 text-lg font-extrabold tabular-nums ${c.tone}`}>{npr(c.value)}</p>
            <p className="text-[11px] text-slate-400">{c.note}</p>
          </div>
        ))}
      </div>

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'summary', label: 'Monthly P&L' },
          { id: 'tours', label: 'Tour-wise Profit', count: tours.length },
          { id: 'categories', label: 'Expense Breakdown' },
          { id: 'trend', label: 'Performance Trend' },
        ]}
      />

      {tab === 'summary' && (
        <>
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <Card title="Monthly Profit & Loss" subtitle="Green bars = profit, red bars = loss">
              <ProfitLossChart data={series} />
            </Card>
            <Card title="Income vs Expenses" subtitle="Recorded amounts per month">
              <IncomeExpenseChart data={series} />
            </Card>
          </div>
          <Card title="Monthly Statement" subtitle="Every figure derived from recorded transactions" pad={false}>
            <Table
              columns={[
                { label: 'Month', render: (r) => <span className="font-semibold text-slate-700">{r.period}</span> },
                { label: 'Income', align: 'right', render: (r) => <Money value={r.income} /> },
                { label: 'Expenses', align: 'right', render: (r) => <Money value={r.expense} /> },
                {
                  label: 'Profit / (Loss)',
                  align: 'right',
                  render: (r) => (
                    <span className={`font-bold tabular-nums ${r.profit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {npr(r.profit)}
                    </span>
                  ),
                },
                { label: 'Margin', align: 'right', render: (r) => (r.income > 0 ? pct((r.profit / r.income) * 100) : '—') },
              ]}
              rows={series}
              keyOf={(r) => r.key}
              empty="No data in this period."
            />
            <div className="flex flex-wrap justify-end gap-8 border-t border-slate-200 bg-slate-50 px-5 py-4 text-sm">
              <span className="text-slate-500">Income <b className="ml-2 text-slate-800">{npr(totalIncome)}</b></span>
              <span className="text-slate-500">Expenses <b className="ml-2 text-slate-800">{npr(totalExpense)}</b></span>
              <span className="text-slate-500">
                {totalProfit >= 0 ? 'Net Profit' : 'Net Loss'}{' '}
                <b className={`ml-2 ${totalProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>{npr(Math.abs(totalProfit))}</b>
              </span>
            </div>
          </Card>
        </>
      )}

      {tab === 'tours' && (
        <Card title="Tour-wise Profit Report" subtitle="Revenue minus actual tour expenses" pad={false}>
          <Table
            columns={[
              { label: 'Tour', render: (r) => <span className="font-semibold text-slate-800">{r.name}</span> },
              { label: 'Destination', render: (r) => r.destination },
              { label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
              { label: 'Departure', render: (r) => fmtDate(r.departureDate) },
              { label: 'Revenue', align: 'right', render: (r) => <Money value={r.financials.revenue} /> },
              { label: 'Expenses', align: 'right', render: (r) => <Money value={r.financials.expense} muted /> },
              { label: 'Received', align: 'right', render: (r) => <Money value={r.financials.received} muted /> },
              {
                label: 'Profit / (Loss)',
                align: 'right',
                render: (r) => (
                  <span className={`font-bold tabular-nums ${r.financials.profit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {npr(r.financials.profit)}
                  </span>
                ),
              },
              { label: 'Margin', align: 'right', render: (r) => pct(r.financials.margin) },
            ]}
            rows={tours}
            keyOf={(r) => r._id}
            empty="No tours recorded."
          />
        </Card>
      )}

      {tab === 'categories' && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <Card title="Expense Category Breakdown" subtitle="Where the money goes">
            <ExpensePie data={breakdown} />
          </Card>
          <Card title="Category Detail" pad={false}>
            <Table
              columns={[
                { label: 'Category', render: (r) => <span className="capitalize">{String(r.category).replace(/_/g, ' ')}</span> },
                { label: 'Records', align: 'right', render: (r) => r.count },
                { label: 'Amount', align: 'right', render: (r) => <Money value={r.amount} /> },
                { label: 'Paid', align: 'right', render: (r) => <Money value={r.paid} muted /> },
                {
                  label: 'Share',
                  align: 'right',
                  render: (r) => pct(totals.totalExpense ? (r.amount / totals.totalExpense) * 100 : 0),
                },
              ]}
              rows={breakdown}
              keyOf={(r) => r.category}
              empty="No expenses in this period."
            />
          </Card>
        </div>
      )}

      {tab === 'trend' && (
        <Card title="Monthly Business Performance" subtitle="Income, expenses and profit over the last 12 months">
          <PerformanceChart data={series} />
        </Card>
      )}
    </div>
  );
}
