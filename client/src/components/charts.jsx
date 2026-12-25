import React from 'react';
import {
  ResponsiveContainer, BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, AreaChart, Area, LabelList,
} from 'recharts';
import { npr, compact } from '../lib/format';

export const PALETTE = ['#0f766e', '#14b8a6', '#f59e0b', '#6366f1', '#f43f5e', '#0ea5e9', '#8b5cf6', '#84cc16', '#ec4899', '#64748b'];

const tooltipStyle = {
  contentStyle: {
    borderRadius: 12,
    border: '1px solid #e2e8f0',
    boxShadow: '0 10px 30px -12px rgba(15,23,42,.25)',
    fontSize: 12,
    padding: '8px 12px',
  },
  labelStyle: { fontWeight: 700, color: '#0f172a' },
  itemStyle: { padding: '2px 0' },
};

const MoneyTick = ({ x, y, value }) => (
  <text x={x} y={y} dy={4} textAnchor="end" fontSize={11} fill="#94a3b8">
    {compact(value)}
  </text>
);

export function IncomeExpenseChart({ data = [] }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }} barGap={4}>
        <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" vertical={false} />
        <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
        <YAxis tick={<MoneyTick />} axisLine={false} tickLine={false} width={48} />
        <Tooltip
          {...tooltipStyle}
          formatter={(v, n) => [npr(v), n === 'income' ? 'Income' : 'Expenses']}
        />
        <Legend iconType="circle" wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
        <Bar dataKey="income" name="Income" fill="#0f766e" radius={[6, 6, 0, 0]} maxBarSize={26} />
        <Bar dataKey="expense" name="Expenses" fill="#f43f5e" radius={[6, 6, 0, 0]} maxBarSize={26} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function ProfitLossChart({ data = [] }) {
  const colored = data.map((d) => ({ ...d, fill: d.profit >= 0 ? '#10b981' : '#f43f5e' }));
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={colored} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" vertical={false} />
        <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
        <YAxis tick={<MoneyTick />} axisLine={false} tickLine={false} width={48} />
        <Tooltip {...tooltipStyle} formatter={(v) => npr(v)} />
        <Bar dataKey="profit" radius={[6, 6, 0, 0]} maxBarSize={30}>
          {colored.map((entry, i) => (
            <Cell key={i} fill={entry.profit >= 0 ? '#10b981' : '#f43f5e'} />
          ))}
          <LabelList dataKey="profit" position="top" formatter={(v) => (Math.abs(v) >= 1000 ? compact(v) : '')} style={{ fontSize: 10, fill: '#64748b' }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function PerformanceChart({ data = [] }) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
        <defs>
          <linearGradient id="gInc" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0f766e" stopOpacity={0.28} />
            <stop offset="100%" stopColor="#0f766e" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="gExp" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f43f5e" stopOpacity={0.22} />
            <stop offset="100%" stopColor="#f43f5e" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" vertical={false} />
        <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
        <YAxis tick={<MoneyTick />} axisLine={false} tickLine={false} width={48} />
        <Tooltip {...tooltipStyle} formatter={(v, n) => [npr(v), n === 'income' ? 'Income' : n === 'expense' ? 'Expenses' : 'Profit']} />
        <Legend iconType="circle" wrapperStyle={{ fontSize: 12, paddingTop: 6 }} />
        <Area type="monotone" dataKey="income" stroke="#0f766e" strokeWidth={2.4} fill="url(#gInc)" />
        <Area type="monotone" dataKey="expense" stroke="#f43f5e" strokeWidth={2} fill="url(#gExp)" />
        <Line type="monotone" dataKey="profit" stroke="#f59e0b" strokeWidth={2} dot={{ r: 2.5 }} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function RevenueByTourChart({ data = [] }) {
  const rows = [...data].reverse();
  return (
    <ResponsiveContainer width="100%" height={Math.max(220, rows.length * 38)}>
      <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 16, left: 4, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" horizontal={false} />
        <XAxis type="number" tick={<MoneyTick />} axisLine={false} tickLine={false} />
        <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} width={130} />
        <Tooltip {...tooltipStyle} formatter={(v) => npr(v)} />
        <Bar dataKey="revenue" fill="#0f766e" radius={[0, 6, 6, 0]} maxBarSize={22} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function ExpensePie({ data = [] }) {
  const rows = data.filter((d) => d.amount > 0);
  const total = rows.reduce((s, r) => s + r.amount, 0);
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <ResponsiveContainer width="100%" height={230} className="max-w-[240px]!">
        <PieChart>
          <Pie data={rows} dataKey="amount" nameKey="category" innerRadius={55} outerRadius={90} paddingAngle={2} stroke="none">
            {rows.map((_, i) => (
              <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
            ))}
          </Pie>
          <Tooltip {...tooltipStyle} formatter={(v, n) => [npr(v), n]} />
        </PieChart>
      </ResponsiveContainer>
      <div className="max-h-[230px] w-full flex-1 space-y-1.5 overflow-y-auto pr-1">
        {rows.map((r, i) => (
          <div key={r.category} className="flex items-center gap-2 text-xs">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: PALETTE[i % PALETTE.length] }} />
            <span className="flex-1 truncate capitalize text-slate-600">{String(r.category).replace(/_/g, ' ')}</span>
            <span className="font-semibold tabular-nums text-slate-800">{npr(r.amount)}</span>
            <span className="w-10 text-right font-medium text-slate-400">{total ? ((r.amount / total) * 100).toFixed(0) : 0}%</span>
          </div>
        ))}
        {!rows.length && <p className="text-xs text-slate-400">No expenses recorded yet.</p>}
      </div>
    </div>
  );
}

export function BookingDonut({ stats }) {
  const COLORS = { confirmed: '#0f766e', pending: '#f59e0b', completed: '#0ea5e9', cancelled: '#f43f5e' };
  const data = (stats?.byStatus || []).map((s) => ({ name: s.status, value: s.count }));
  if (!data.length) {
    return <p className="py-10 text-center text-sm text-slate-400">No bookings yet.</p>;
  }
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <ResponsiveContainer width="100%" height={210} className="max-w-[210px]!">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={52} outerRadius={82} paddingAngle={3} stroke="none">
            {data.map((d, i) => (
              <Cell key={i} fill={COLORS[d.name] || PALETTE[i % PALETTE.length]} />
            ))}
          </Pie>
          <Tooltip {...tooltipStyle} />
        </PieChart>
      </ResponsiveContainer>
      <div className="w-full flex-1 space-y-2">
        {data.map((d, i) => (
          <div key={d.name} className="flex items-center gap-2 text-xs">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: COLORS[d.name] || PALETTE[i % PALETTE.length] }} />
            <span className="flex-1 capitalize text-slate-600">{d.name}</span>
            <span className="font-bold tabular-nums text-slate-800">{d.value}</span>
          </div>
        ))}
        <div className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-500">
          Total bookings: <span className="font-bold text-slate-800">{stats?.total || 0}</span>
        </div>
      </div>
    </div>
  );
}
