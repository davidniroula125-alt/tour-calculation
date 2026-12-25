import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFetch } from '../lib/useFetch';
import { PageHeader, Card, Button, Spinner, ErrorBox, Badge, Modal } from '../components/ui';
import { IconChevron, IconCalendar } from '../components/icons';
import { npr, fmtDate, localISO, dateKey } from '../lib/format';

const TYPE_META = {
  departure: { label: 'Departure', color: '#0ea5e9' },
  return: { label: 'Return', color: '#8b5cf6' },
  booking: { label: 'Booking', color: '#6366f1' },
  income: { label: 'Income', color: '#10b981' },
  expense: { label: 'Expense', color: '#f43f5e' },
};

function monthRange(d) {
  const start = new Date(d.getFullYear(), d.getMonth(), 1);
  const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
  return { from: localISO(start), to: localISO(end) };
}

export default function CalendarPage() {
  const [cursor, setCursor] = useState(new Date());
  const [selected, setSelected] = useState(null);
  const navigate = useNavigate();
  const { from, to } = useMemo(() => monthRange(cursor), [cursor]);
  const { data, loading, error, refetch } = useFetch(`/calendar?from=${from}&to=${to}`, [from, to]);

  const events = data || [];
  const byDate = useMemo(() => {
    const m = {};
    for (const e of events) {
      const key = dateKey(e.date);
      (m[key] = m[key] || []).push(e);
    }
    return m;
  }, [events]);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstDay = new Date(year, month, 1);
  const startOffset = (firstDay.getDay() + 6) % 7; // Monday-first
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));

  const todayKey = localISO();
  const monthLabel = cursor.toLocaleString('en-US', { month: 'long', year: 'numeric' });

  const openEvent = (e) => {
    if (e.type === 'departure' || e.type === 'return') navigate(`/tours/${e.meta.id}`);
    else if (e.type === 'booking') navigate('/bookings');
    else if (e.type === 'income') navigate('/income');
    else if (e.type === 'expense') navigate('/expenses');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Tour Schedule & Calendar"
        subtitle="Departures, returns, bookings, payment dates and deadlines in one view"
        actions={
          <div className="flex items-center gap-2">
            <Button variant="ghost" onClick={() => setCursor(new Date(year, month - 1, 1))}>
              <IconChevron size={16} className="rotate-180" />
            </Button>
            <span className="min-w-[150px] text-center text-sm font-bold text-slate-700">{monthLabel}</span>
            <Button variant="ghost" onClick={() => setCursor(new Date(year, month + 1, 1))}>
              <IconChevron size={16} />
            </Button>
            <Button variant="ghost" onClick={() => setCursor(new Date())}>Today</Button>
          </div>
        }
      />

      <div className="flex flex-wrap gap-4 text-xs font-semibold text-slate-500">
        {Object.entries(TYPE_META).map(([k, v]) => (
          <span key={k} className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: v.color }} /> {v.label}
          </span>
        ))}
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-sky-500" /> Upcoming
          <span className="ml-3 h-2.5 w-2.5 rounded-full bg-amber-500" /> Ongoing
          <span className="ml-3 h-2.5 w-2.5 rounded-full bg-emerald-500" /> Completed
          <span className="ml-3 h-2.5 w-2.5 rounded-full bg-rose-500" /> Cancelled
        </span>
      </div>

      <ErrorBox message={error} onRetry={refetch} />

      <Card pad={false} className="overflow-hidden">
        <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
            <div key={d} className="px-2 py-3 text-center text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7">
          {cells.map((date, i) => {
            const key = date ? dateKey(date) : `x${i}`;
            const dayEvents = date ? byDate[key] || [] : [];
            const isToday = key === todayKey;
            return (
              <div
                key={key}
                className={`min-h-[110px] border-b border-r border-slate-100 p-1.5 transition sm:min-h-[130px] ${
                  date ? 'bg-white hover:bg-slate-50' : 'bg-slate-50/60'
                } ${isToday ? 'ring-2 ring-inset ring-brand-500' : ''}`}
              >
                {date && (
                  <div className="mb-1 flex items-center justify-between">
                    <span
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${
                        isToday ? 'bg-brand-700 text-white' : 'text-slate-600'
                      }`}
                    >
                      {date.getDate()}
                    </span>
                    {dayEvents.length > 0 && <span className="text-[10px] font-bold text-slate-400">{dayEvents.length}</span>}
                  </div>
                )}
                <div className="space-y-1">
                  {dayEvents.slice(0, 3).map((e, idx) => {
                    const meta = TYPE_META[e.type] || { color: '#64748b' };
                    const tourStatusColor =
                      e.type === 'departure' || e.type === 'return'
                        ? { upcoming: '#0ea5e9', ongoing: '#f59e0b', completed: '#10b981', cancelled: '#ef4444' }[e.status] || meta.color
                        : meta.color;
                    return (
                      <button
                        key={idx}
                        onClick={() => setSelected(e)}
                        className="block w-full truncate rounded-md px-1.5 py-1 text-left text-[10px] font-semibold leading-tight text-white transition hover:brightness-95"
                        style={{ background: tourStatusColor }}
                        title={e.title}
                      >
                        {e.title}
                      </button>
                    );
                  })}
                  {dayEvents.length > 3 && (
                    <p className="px-1 text-[10px] font-bold text-slate-400">+{dayEvents.length - 3} more</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {loading && (
          <div className="flex items-center justify-center gap-2 py-4 text-xs text-slate-500">
            <Spinner className="text-brand-600" /> Loading schedule…
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card title="Upcoming departures" pad={false}>
          <ul className="divide-y divide-slate-100">
            {(events || [])
              .filter((e) => e.type === 'departure' && new Date(e.date) >= new Date(todayKey))
              .slice(0, 6)
              .map((e, i) => (
                <li key={i} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800">{e.title}</p>
                    <p className="text-xs text-slate-400">{fmtDate(e.date)} · {e.meta?.destination}</p>
                  </div>
                  <Badge>{e.status}</Badge>
                </li>
              ))}
            {events?.filter((e) => e.type === 'departure' && new Date(e.date) >= new Date(todayKey)).length === 0 && (
              <li className="px-5 py-6 text-center text-sm text-slate-400">No upcoming departures this month.</li>
            )}
          </ul>
        </Card>

        <Card title="This month's cash movements" pad={false}>
          <ul className="divide-y divide-slate-100">
            {events
              .filter((e) => e.type === 'income' || e.type === 'expense')
              .slice(0, 8)
              .map((e, i) => (
                <li key={i} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800">{e.title}</p>
                    <p className="text-xs text-slate-400">{fmtDate(e.date)}</p>
                  </div>
                  <span className={`text-sm font-bold tabular-nums ${e.type === 'income' ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {e.type === 'income' ? '+' : '−'} {npr(e.meta?.amount)}
                  </span>
                </li>
              ))}
            {events?.filter((e) => e.type === 'income' || e.type === 'expense').length === 0 && (
              <li className="px-5 py-6 text-center text-sm text-slate-400">No transactions this month.</li>
            )}
          </ul>
        </Card>
      </div>

      <Modal open={!!selected} onClose={() => setSelected(null)} size="sm" title={selected?.title} subtitle={selected ? fmtDate(selected.date) : ''}>
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm">
            <span className="h-3 w-3 rounded-full" style={{ background: (TYPE_META[selected?.type] || {}).color }} />
            <span className="font-semibold capitalize">{TYPE_META[selected?.type]?.label} event</span>
            {selected?.status && <Badge>{selected.status}</Badge>}
          </div>
          {selected?.meta && (
            <dl className="space-y-2 text-sm">
              {selected.meta.destination && (
                <div className="flex justify-between border-b border-dashed border-slate-100 pb-1.5">
                  <dt className="text-slate-400">Destination</dt>
                  <dd className="font-medium text-slate-700">{selected.meta.destination}</dd>
                </div>
              )}
              {selected.meta.amount !== undefined && (
                <div className="flex justify-between border-b border-dashed border-slate-100 pb-1.5">
                  <dt className="text-slate-400">Amount</dt>
                  <dd className="font-bold text-slate-800">{npr(selected.meta.amount)}</dd>
                </div>
              )}
              {selected.meta.people && (
                <div className="flex justify-between border-b border-dashed border-slate-100 pb-1.5">
                  <dt className="text-slate-400">Travellers</dt>
                  <dd className="font-medium text-slate-700">{selected.meta.people}</dd>
                </div>
              )}
            </dl>
          )}
          <Button className="w-full" onClick={() => { const s = selected; setSelected(null); openEvent(s); }}>
            Open related record
          </Button>
        </div>
      </Modal>
    </div>
  );
}
