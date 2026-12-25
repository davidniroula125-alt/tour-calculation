export const npr = (n, withSymbol = true) => {
  const v = Number(n) || 0;
  const s = Math.abs(v).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  const sign = v < 0 ? '-' : '';
  return `${sign}${withSymbol ? 'NPR ' : ''}${s}`;
};

export const compact = (n) => {
  const v = Number(n) || 0;
  const a = Math.abs(v);
  if (a >= 10000000) return `${(v / 10000000).toFixed(2)} Cr`;
  if (a >= 100000) return `${(v / 100000).toFixed(2)} L`;
  if (a >= 1000) return `${(v / 1000).toFixed(1)} K`;
  return String(Math.round(v));
};

export const pct = (n) => `${(Number(n) || 0).toFixed(1)}%`;

export const fmtDate = (d) => {
  if (!d) return '-';
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const fmtDateTime = (d) => {
  if (!d) return '-';
  return new Date(d).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

export const fmtMonth = (key) => {
  const [y, m] = String(key).split('-');
  const d = new Date(Number(y), Number(m) - 1, 1);
  return d.toLocaleString('en-US', { month: 'short', year: '2-digit' });
};

export const todayISO = () => localISO(new Date());
export const localISO = (d = new Date()) => {
  const dt = new Date(d);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
};
export const dateKey = (d) => localISO(d);
export const monthStartISO = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0, 10);
};
export const yearStartISO = () => `${new Date().getFullYear()}-01-01`;

export const titleCase = (s = '') =>
  String(s)
    .replace(/[_-]/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

export const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
