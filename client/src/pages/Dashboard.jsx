import React from 'react';
import { Link } from 'react-router-dom';
import { useFetch } from '../lib/useFetch';
import { useAuth } from '../context/AppContext';
import { PageHeader, StatCard, Card, Badge, Table, ErrorBox, Spinner, Button } from '../components/ui';
import {
  IncomeExpenseChart, ProfitLossChart, PerformanceChart, RevenueByTourChart, ExpensePie, BookingDonut,
} from '../components/charts';
import { npr, fmtDate, pct } from '../lib/format';
import {
  IconIncome, IconExpense, IconProfit, IconBooking, IconTour, IconCustomer, IconClock, IconTrend, IconUsers, IconAlert,
} from '../components/icons';

function Grid({ children, cols = 'sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' }) {
  return <div className={`grid grid-cols-1 gap-4 ${cols}`}>{children}</div>;
}

export default function Dashboard() {
  const { has } = useAuth();
  const { data, loading, error, refetch } = useFetch('/dashboard');

  if (loading && !data) {
    return (
      <div className="space-y-5">
        <div className="h-8 w-64 animate-pulse rounded-lg bg-slate-200" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-white shadow-card" />
          ))}
        </div>
        <div className="flex items-center justify-center gap-3 py-10 text-sm text-slate-500">
          <Spinner className="text-brand-600" /> Loading dashboard…
        </div>
      </div>
    );
  }

  if (error) return <ErrorBox message={error} onRetry={refetch} />;
  if (!data) return null;

  const t = data.totals;
  const m = data.month;
  const c = data.counts;
  const profitTone = t.isProfit ? 'emerald' : 'rose';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Business Dashboard"
        subtitle={`Live financial overview · ${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`}
        actions={
          <>
            <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-emerald-700">
              ● Live data
            </span>
            <Button variant="ghost" onClick={refetch} loading={loading}>
              Refresh
            </Button>
          </>
        }
      />

      {/* ---- headline money ---- */}
      <Grid cols="sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <StatCard label="Total Company Income" value={npr(t.grossIncome)} sub={`${t.incomeCount} income records · ${npr(t.received)} received`} tone="brand" icon={<IconIncome size={18} />} />
        <StatCard label="Total Company Expenses" value={npr(t.totalExpense)} sub={`${t.expenseCount} expense records · ${npr(t.paid)} paid`} tone="rose" icon={<IconExpense size={18} />} />
        <StatCard
          label={t.isProfit ? 'Net Profit' : 'Net Loss'}
          value={npr(Math.abs(t.netProfit))}
          sub={`Margin ${pct(t.profitMargin)} · Cash ${npr(t.cashBalance)}`}
          tone={profitTone}
          icon={<IconProfit size={18} />}
        />
        <StatCard label="Pending Customer Payments" value={npr(data.receivables.total)} sub={`${data.receivables.bookingsWithDue} bookings awaiting payment`} tone="amber" icon={<IconAlert size={18} />} />
        <StatCard label="Outstanding Supplier Payments" value={npr(data.payables.total)} sub="Bills still to settle" tone="indigo" icon={<IconClock size={18} />} />
      </Grid>

      {/* ---- operations + monthly ---- */}
      <Grid cols="sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-7">
        <StatCard label="Total Tour Bookings" value={c.bookings} sub="All time" tone="sky" icon={<IconBooking size={18} />} />
        <StatCard label="Upcoming Tours" value={c.upcoming + c.ongoing} sub={`${c.upcoming} upcoming · ${c.ongoing} ongoing`} tone="sky" icon={<IconTour size={18} />} />
        <StatCard label="Completed Tours" value={c.completed} sub={`${c.cancelled} cancelled`} tone="emerald" icon={<IconTour size={18} />} />
        <StatCard label="Total Customers" value={c.customers} sub={`${c.tours} tours in system`} tone="indigo" icon={<IconUsers size={18} />} />
        <StatCard label="Monthly Revenue" value={npr(m.grossIncome)} sub={`Received ${npr(m.received)}`} tone="brand" icon={<IconTrend size={18} />} />
        <StatCard label="Monthly Expenses" value={npr(m.totalExpense)} sub={`Paid ${npr(m.paid)}`} tone="rose" icon={<IconExpense size={18} />} />
        <StatCard
          label="Monthly Profit"
          value={npr(Math.abs(m.netProfit))}
          sub={m.isProfit ? `Margin ${pct(m.profitMargin)}` : 'Loss this month'}
          tone={m.isProfit ? 'emerald' : 'rose'}
          icon={<IconProfit size={18} />}
        />
      </Grid>

      {/* ---- charts row 1 ---- */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <Card title="Income vs Expenses" subtitle="Last 12 months (recorded amounts)" className="xl:col-span-2">
          <IncomeExpenseChart data={data.series} />
        </Card>
        <Card title="Booking Statistics" subtitle="Bookings by status">
          <BookingDonut stats={data.bookingStats} />
        </Card>
      </div>

      {/* ---- charts row 2 ---- */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <Card title="Monthly Profit & Loss" subtitle="Green = profit, red = loss">
          <ProfitLossChart data={data.series} />
        </Card>
        <Card title="Revenue by Tour" subtitle="Highest earning tours">
          <RevenueByTourChart data={data.revenueByTour} />
        </Card>
      </div>

      {/* ---- charts row 3 ---- */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <Card title="Expense Category Breakdown" subtitle="All-time spending by category">
          <ExpensePie data={data.expenseBreakdown} />
        </Card>
        <Card title="Monthly Business Performance" subtitle="Income, expenses & profit trend">
          <PerformanceChart data={data.series} />
        </Card>
      </div>

      {/* ---- bottom lists ---- */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <Card
          title="Upcoming & Ongoing Tours"
          subtitle="Next departures"
          actions={has('tours') ? <Link to="/tours" className="text-xs font-bold text-brand-700 hover:underline">View all →</Link> : null}
          pad={false}
        >
          <Table
            columns={[
              { label: 'Tour', render: (r) => <span className="font-semibold text-slate-800">{r.name}</span> },
              { label: 'Destination', render: (r) => r.destination },
              { label: 'Departs', render: (r) => fmtDate(r.departureDate) },
              { label: 'Pax', align: 'right', render: (r) => r.travellers },
              { label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
            ]}
            rows={data.upcomingTours}
            keyOf={(r) => r._id}
            empty="No upcoming tours scheduled."
            onRowClick={(r) => (window.location.href = `/tours/${r._id}`)}
          />
        </Card>

        <Card title="Tour Profitability" subtitle="Best and worst performing tours">
          {data.topTours?.length ? (
            <div className="space-y-3">
              {[...data.topTours.slice(0, 5)].map((t2) => (
                <div key={t2.id} className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-slate-800">{t2.name}</p>
                      <span className={`shrink-0 text-sm font-bold tabular-nums ${t2.profit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {npr(t2.profit)}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${t2.profit >= 0 ? 'bg-brand-600' : 'bg-rose-500'}`}
                        style={{
                          width: `${Math.max(4, Math.min(100, (Math.abs(t2.profit) / Math.max(1, Math.max(...data.topTours.map((x) => Math.abs(x.profit))))) * 100))}%`,
                        }}
                      />
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">
                      {t2.destination} · Revenue {npr(t2.revenue)} · Margin {pct(t2.margin)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-slate-400">Record tours and income to see profitability.</p>
          )}
          {data.worstTours?.length > 0 && (
            <div className="mt-4 rounded-xl border border-rose-100 bg-rose-50 p-3">
              <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-rose-600">⚠ Tours running at a loss</p>
              {data.worstTours.map((w) => (
                <p key={w.id} className="text-xs text-rose-700">
                  {w.name} — <span className="font-bold">{npr(w.profit)}</span>
                </p>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
