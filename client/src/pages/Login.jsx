import React, { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth, useToast } from '../context/AppContext';
import { Button, Field, Input, ErrorBox } from '../components/ui';
import { IconTour, IconCheck } from '../components/icons';

export default function Login() {
  const { user, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('admin@adventurehunt.com');
  const [password, setPassword] = useState('admin123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (user) return <Navigate to={location.state?.from?.pathname || '/'} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }
    setLoading(true);
    try {
      const u = await login(email.trim(), password);
      toast.success(`Welcome back, ${u.name}!`);
      navigate(location.state?.from?.pathname || '/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen">
      {/* brand panel */}
      <div className="relative hidden flex-1 flex-col justify-between overflow-hidden bg-gradient-to-br from-brand-900 via-brand-800 to-slate-900 p-12 text-white lg:flex">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-gold-500/10 blur-3xl" />
        <div className="relative">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-lg font-extrabold backdrop-blur">
              AHN
            </div>
            <div>
              <p className="text-lg font-extrabold">Adventure Hunt Nepal</p>
              <p className="text-xs text-brand-200">Management & Accounting Suite</p>
            </div>
          </div>
        </div>

        <div className="relative max-w-lg">
          <h1 className="text-4xl font-extrabold leading-tight">
            Run tours, money and people from <span className="text-gold-400">one dashboard</span>.
          </h1>
          <ul className="mt-8 space-y-3 text-sm text-brand-100/90">
            {[
              'Live profit & loss for every tour',
              'Income, expenses, receivables and payables',
              'Bookings, customers and supplier accounts',
              'PDF, Excel and CSV financial reports',
            ].map((t) => (
              <li key={t} className="flex items-center gap-3">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-500/30">
                  <IconCheck size={13} />
                </span>
                {t}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-brand-200/60">© {new Date().getFullYear()} Adventure Hunt Nepal · Thamel, Kathmandu</p>
      </div>

      {/* form panel */}
      <div className="flex flex-1 items-center justify-center bg-slate-50 px-5 py-10">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-700 text-sm font-extrabold text-white">
              AHN
            </div>
            <div>
              <p className="text-base font-extrabold text-slate-900">Adventure Hunt Nepal</p>
              <p className="text-xs text-slate-500">Management & Accounting Suite</p>
            </div>
          </div>

          <div className="card p-7">
            <div className="mb-6 flex items-center gap-2 text-brand-700">
              <IconTour size={20} />
              <span className="text-xs font-bold uppercase tracking-widest">Secure sign in</span>
            </div>
            <h2 className="text-2xl font-extrabold text-slate-900">Welcome back</h2>
            <p className="mt-1 text-sm text-slate-500">Log in to your business workspace.</p>

            <ErrorBox message={error} />

            <form onSubmit={submit} className="mt-6 space-y-4">
              <Field label="Email address" required>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" autoComplete="username" />
              </Field>
              <Field label="Password" required>
                <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" autoComplete="current-password" />
              </Field>
              <Button type="submit" loading={loading} className="w-full !py-3">
                Sign in to dashboard
              </Button>
            </form>

            <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3 text-xs text-slate-500">
              <p className="mb-1 font-bold uppercase tracking-wide text-slate-600">Demo accounts</p>
              <p>
                Admin: <span className="font-semibold text-slate-700">admin@adventurehunt.com / admin123</span>
              </p>
              <p>
                Staff: <span className="font-semibold text-slate-700">staff@adventurehunt.com / staff123</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
