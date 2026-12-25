const raw = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

/** Absolute API origin ("" in local dev, where the Vite proxy handles /api). */
export const API_BASE = raw;

/** Build an API endpoint URL. */
export const apiUrl = (path) => {
  const p = path.startsWith('/api') ? path : `/api${path}`;
  return `${API_BASE}${p}`;
};

/** Build a URL for a file stored by the API (e.g. /uploads/xyz.pdf). */
export const mediaUrl = (path) => {
  if (!path || /^https?:\/\//i.test(path)) return path;
  return `${API_BASE}${path}`;
};
