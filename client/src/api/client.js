import { apiUrl } from '../lib/url';

const TOKEN_KEY = 'ahn_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY));

async function request(method, url, body, opts = {}) {
  const headers = { ...(body instanceof FormData ? {} : { 'Content-Type': 'application/json' }), ...(opts.headers || {}) };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(apiUrl(url), {
      method,
      headers,
      body: body instanceof FormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Cannot reach the server. Make sure the backend is running.');
  }

  let json = null;
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) json = await res.json();

  if (!res.ok) {
    const msg = json?.message || `Request failed (${res.status})`;
    const err = new Error(msg);
    err.status = res.status;
    err.data = json;
    throw err;
  }
  return json;
}

export async function apiGet(url) {
  return request('GET', url);
}

export async function apiPost(url, body) {
  return request('POST', url, body);
}

export async function apiPut(url, body) {
  return request('PUT', url, body);
}

export async function apiDel(url, body) {
  return request('DELETE', url, body);
}

export const api = { get: apiGet, post: apiPost, put: apiPut, del: apiDel };

/** Download a file (report export) with auth and trigger browser save. */
export async function downloadFile(url, fileName) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(apiUrl(url), { headers });
  if (!res.ok) {
    let msg = `Download failed (${res.status})`;
    try {
      const j = await res.json();
      msg = j.message || msg;
    } catch {
      /* ignore */
    }
    throw new Error(msg);
  }
  const blob = await res.blob();
  const cd = res.headers.get('content-disposition') || '';
  const match = cd.match(/filename="?([^";]+)"?/i);
  const name = fileName || match?.[1] || 'download';
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  return name;
}

/** Fetch a protected file as an object URL (for image/PDF previews). */
export async function fetchFileUrl(docId) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(apiUrl(`/documents/${docId}/file`), { headers });
  if (!res.ok) return null;
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}
