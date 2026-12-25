import React, { useEffect, useRef } from 'react';
import { IconClose, IconSearch, IconPlus, IconAlert, IconCheck } from './icons';
import { npr } from '../lib/format';

export const Spinner = ({ className = '' }) => (
  <span className={`inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent ${className}`} />
);

export function PageHeader({ title, subtitle, actions, children }) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between no-print">
      <div>
        <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {(actions || children) && <div className="flex flex-wrap items-center gap-2">{actions || children}</div>}
    </div>
  );
}

export function Modal({ open, onClose, title, subtitle, children, footer, size = 'md' }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;
  const sizes = { sm: 'max-w-lg', md: 'max-w-2xl', lg: 'max-w-4xl', xl: 'max-w-6xl' };

  return (
    <div className="fixed inset-0 z-[90] flex items-start justify-center overflow-y-auto p-4 pt-10 sm:pt-16 no-print">
      <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={onClose} />
      <div ref={ref} className={`relative w-full ${sizes[size]} animate-fadeUp rounded-2xl bg-white shadow-pop`}>
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">{title}</h3>
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <IconClose size={18} />
          </button>
        </div>
        <div className="max-h-[70vh] overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-3 border-t border-slate-200 bg-slate-50/70 px-6 py-4 rounded-b-2xl">{footer}</div>}
      </div>
    </div>
  );
}

export function Field({ label, required, hint, error, children, className = '' }) {
  return (
    <div className={className}>
      <label className="label">
        {label} {required && <span className="text-rose-500">*</span>}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
      {error && <p className="mt-1 text-xs font-medium text-rose-600">{error}</p>}
    </div>
  );
}

export function Input(props) {
  return <input {...props} className={`input ${props.className || ''}`} />;
}

export function Textarea(props) {
  return <textarea {...props} className={`input min-h-[84px] resize-y ${props.className || ''}`} />;
}

export function Select({ children, ...props }) {
  return (
    <select {...props} className={`input appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 fill=%22none%22 viewBox=%220 0 24 24%22 stroke=%22%2364748b%22 stroke-width=%222%22><path stroke-linecap=%22round%22 stroke-linejoin=%22round%22 d=%22m19 9-7 7-7-7%22/></svg>')] bg-[length:16px] bg-[right_0.7rem_center] bg-no-repeat pr-9 ${props.className || ''}`}>
      {children}
    </select>
  );
}

export function SearchInput({ value, onChange, placeholder = 'Search…', className = '' }) {
  return (
    <div className={`relative ${className}`}>
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
        <IconSearch size={16} />
      </span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="input pl-9"
      />
      {value && (
        <button onClick={() => onChange('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
          <IconClose size={14} />
        </button>
      )}
    </div>
  );
}

const BADGE = {
  upcoming: 'bg-sky-100 text-sky-700',
  ongoing: 'bg-amber-100 text-amber-700',
  completed: 'bg-emerald-100 text-emerald-700',
  cancelled: 'bg-rose-100 text-rose-700',
  paid: 'bg-emerald-100 text-emerald-700',
  partial: 'bg-amber-100 text-amber-700',
  pending: 'bg-slate-200 text-slate-600',
  confirmed: 'bg-emerald-100 text-emerald-700',
  active: 'bg-emerald-100 text-emerald-700',
  inactive: 'bg-slate-200 text-slate-500',
  admin: 'bg-brand-100 text-brand-800',
  staff: 'bg-indigo-100 text-indigo-700',
};

export function Badge({ children, tone }) {
  const t = tone || String(children || '').toLowerCase();
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${BADGE[t] || 'bg-slate-100 text-slate-600'}`}>
      {children}
    </span>
  );
}

export function StatCard({ label, value, sub, tone = 'slate', icon, trend }) {
  const tones = {
    slate: 'from-slate-50 to-slate-100 text-slate-700 border-slate-200',
    brand: 'from-brand-50 to-emerald-50 text-brand-800 border-brand-100',
    sky: 'from-sky-50 to-blue-50 text-sky-800 border-sky-100',
    amber: 'from-amber-50 to-orange-50 text-amber-800 border-amber-100',
    rose: 'from-rose-50 to-pink-50 text-rose-800 border-rose-100',
    indigo: 'from-indigo-50 to-violet-50 text-indigo-800 border-indigo-100',
    emerald: 'from-emerald-50 to-teal-50 text-emerald-800 border-emerald-100',
  };
  return (
    <div className={`card relative overflow-hidden border bg-gradient-to-br ${tones[tone] || tones.slate} p-4`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[11px] font-bold uppercase tracking-wider opacity-70">{label}</p>
          <p className="mt-1.5 truncate text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">{value}</p>
          {sub && <p className="mt-1 truncate text-xs font-medium opacity-70">{sub}</p>}
        </div>
        {icon && <div className="rounded-xl bg-white/70 p-2.5 shadow-sm">{icon}</div>}
      </div>
      {trend !== undefined && trend !== null && (
        <div className={`mt-2 text-[11px] font-bold ${trend >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
          {trend >= 0 ? '▲' : '▼'} {Math.abs(trend)}% vs last month
        </div>
      )}
    </div>
  );
}

export function Card({ title, subtitle, actions, children, className = '', pad = true }) {
  return (
    <div className={`card ${className}`}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            {title && <h3 className="text-sm font-bold text-slate-900">{title}</h3>}
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
          </div>
          {actions}
        </div>
      )}
      <div className={pad ? 'p-5' : ''}>{children}</div>
    </div>
  );
}

export function Table({ columns, rows, keyOf, empty = 'No records found', onRowClick, loading, className = '' }) {
  if (loading) {
    return (
      <div className="flex items-center justify-center gap-3 py-14 text-sm text-slate-500">
        <Spinner className="text-brand-600" /> Loading…
      </div>
    );
  }
  if (!rows?.length) {
    return <EmptyState message={empty} />;
  }
  return (
    <div className={`overflow-x-auto ${className}`}>
      <table className="w-full min-w-[640px] border-collapse">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50/80">
            {columns.map((c, i) => (
              <th key={i} className={`th ${c.align === 'right' ? 'text-right' : ''}`} style={c.width ? { width: c.width } : undefined}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row, ri) => (
            <tr
              key={keyOf ? keyOf(row, ri) : ri}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={`transition ${onRowClick ? 'cursor-pointer hover:bg-brand-50/60' : 'hover:bg-slate-50'}`}
            >
              {columns.map((c, ci) => (
                <td key={ci} className={`td ${c.align === 'right' ? 'text-right tabular-nums' : ''} ${c.className || ''}`}>
                  {c.render ? c.render(row, ri) : row[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function EmptyState({ message, action, icon }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-14 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">{icon || <IconAlert size={24} />}</div>
      <p className="text-sm font-medium text-slate-500">{message}</p>
      {action}
    </div>
  );
}

export function ErrorBox({ message, onRetry }) {
  if (!message) return null;
  return (
    <div className="mb-4 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
      <IconAlert size={17} className="mt-0.5 shrink-0" />
      <div className="flex-1">{message}</div>
      {onRetry && (
        <button onClick={onRetry} className="font-semibold underline">
          Retry
        </button>
      )}
    </div>
  );
}

export function SuccessBox({ message }) {
  if (!message) return null;
  return (
    <div className="mb-4 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
      <IconCheck size={17} /> {message}
    </div>
  );
}

export function Button({ variant = 'primary', size, loading, children, className = '', ...rest }) {
  const base = variant === 'primary' ? 'btn-primary' : variant === 'danger' ? 'btn-danger' : variant === 'ghost' ? 'btn-ghost' : `btn ${variant}`;
  return (
    <button {...rest} disabled={loading || rest.disabled} className={`${base} ${size === 'sm' ? 'btn-sm' : ''} ${className}`}>
      {loading && <Spinner />}
      {children}
    </button>
  );
}

export function Money({ value, className = '', muted }) {
  const v = Number(value) || 0;
  return (
    <span className={`tabular-nums font-semibold ${v < 0 ? 'text-rose-600' : muted ? 'text-slate-500' : 'text-slate-800'} ${className}`}>
      {npr(v)}
    </span>
  );
}

export function Tabs({ tabs, active, onChange }) {
  return (
    <div className="flex gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1 no-print">
      {tabs.map((t) => (
        <button
          key={t.id}
          onClick={() => onChange(t.id)}
          className={`whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-bold transition ${
            active === t.id ? 'bg-white text-brand-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          {t.label}
          {t.count !== undefined && <span className="ml-1.5 text-[10px] opacity-60">({t.count})</span>}
        </button>
      ))}
    </div>
  );
}

export function FileButton({ onFile, children, accept = 'image/*,application/pdf,.doc,.docx,.xls,.xlsx', className = '' }) {
  const ref = useRef(null);
  return (
    <>
      <input
        ref={ref}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
          e.target.value = '';
        }}
      />
      <button type="button" className={`btn-ghost ${className}`} onClick={() => ref.current?.click()}>
        {children}
      </button>
    </>
  );
}

export function AddButton({ children, ...rest }) {
  return (
    <button {...rest} className="btn-primary">
      <IconPlus size={16} /> {children}
    </button>
  );
}
