import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiGet, apiPost, getToken, setToken } from '../api/client';
import { IconCheck, IconAlert, IconClose } from '../components/icons';

const AuthCtx = createContext(null);
const ToastCtx = createContext(null);
const ConfirmCtx = createContext(null);

export const useAuth = () => useContext(AuthCtx);
export const useToast = () => useContext(ToastCtx);
export const useConfirm = () => useContext(ConfirmCtx);

export function AppProviders({ children }) {
  return (
    <AuthProvider>
      <ToastProvider>
        <ConfirmProvider>{children}</ConfirmProvider>
      </ToastProvider>
    </AuthProvider>
  );
}

function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(!!getToken());

  const refresh = useCallback(async () => {
    if (!getToken()) {
      setUser(null);
      setBooting(false);
      return null;
    }
    try {
      const res = await apiGet('/auth/me');
      setUser(res.user);
      return res.user;
    } catch {
      setToken(null);
      setUser(null);
      return null;
    } finally {
      setBooting(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = useCallback(async (email, password) => {
    const res = await apiPost('/auth/login', { email, password });
    setToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  const has = useCallback(
    (perm) => {
      if (!user) return false;
      if (user.role === 'admin') return true;
      return (user.permissions || []).includes(perm);
    },
    [user]
  );

  const value = useMemo(() => ({ user, booting, login, logout, refresh, has }), [user, booting, login, logout, refresh, has]);
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const push = useCallback((message, type = 'success', ttl = 3800) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), ttl);
  }, []);

  const toast = useMemo(
    () => ({
      success: (m) => push(m, 'success'),
      error: (m) => push(m, 'error', 5200),
      info: (m) => push(m, 'info'),
    }),
    [push]
  );

  return (
    <ToastCtx.Provider value={toast}>
      {children}
      <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 w-[min(360px,calc(100vw-2rem))] no-print">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`animate-slideIn flex items-start gap-3 rounded-xl px-4 py-3 shadow-pop text-sm font-medium text-white ${
              t.type === 'error' ? 'bg-rose-600' : t.type === 'info' ? 'bg-slate-800' : 'bg-brand-700'
            }`}
          >
            <span className="mt-0.5 shrink-0">{t.type === 'error' ? <IconAlert size={16} /> : <IconCheck size={16} />}</span>
            <span className="flex-1">{t.message}</span>
            <button onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))} className="opacity-70 hover:opacity-100">
              <IconClose size={15} />
            </button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

function ConfirmProvider({ children }) {
  const [state, setState] = useState(null);

  const confirm = useCallback(
    (options) =>
      new Promise((resolve) => {
        setState({ ...options, resolve });
      }),
    []
  );

  const close = (result) => {
    state?.resolve(result);
    setState(null);
  };

  return (
    <ConfirmCtx.Provider value={confirm}>
      {children}
      {state && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 no-print">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => close(false)} />
          <div className="relative w-full max-w-md animate-fadeUp rounded-2xl bg-white shadow-pop p-6">
            <div
              className={`mb-4 flex h-11 w-11 items-center justify-center rounded-full ${
                state.danger ? 'bg-rose-100 text-rose-600' : 'bg-amber-100 text-amber-600'
              }`}
            >
              <IconAlert size={22} />
            </div>
            <h3 className="text-lg font-bold text-slate-900">{state.title || 'Are you sure?'}</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{state.message}</p>
            <div className="mt-6 flex justify-end gap-3">
              <button className="btn-ghost" onClick={() => close(false)}>
                Cancel
              </button>
              <button className={state.danger ? 'btn-danger' : 'btn-primary'} onClick={() => close(true)}>
                {state.confirmText || 'Yes, continue'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmCtx.Provider>
  );
}
