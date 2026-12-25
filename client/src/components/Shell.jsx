import React, { useState } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AppContext';
import { initials } from '../lib/format';
import {
  IconDashboard, IconTour, IconBooking, IconCustomer, IconIncome, IconExpense, IconProfit,
  IconSupplier, IconStaff, IconReport, IconCalendar, IconSettings, IconLogout, IconMenu,
  IconClose, IconFile, IconBuilding,
} from './icons';

const NAV = [
  {
    group: 'Overview',
    items: [
      { to: '/', label: 'Dashboard', icon: IconDashboard, perm: 'dashboard', end: true },
      { to: '/profit-loss', label: 'Profit & Loss', icon: IconProfit, perm: 'profitloss' },
      { to: '/reports', label: 'Reports', icon: IconReport, perm: 'reports' },
      { to: '/calendar', label: 'Calendar', icon: IconCalendar, perm: 'calendar' },
    ],
  },
  {
    group: 'Operations',
    items: [
      { to: '/tours', label: 'Tours', icon: IconTour, perm: 'tours' },
      { to: '/bookings', label: 'Bookings', icon: IconBooking, perm: 'bookings' },
      { to: '/customers', label: 'Customers', icon: IconCustomer, perm: 'customers' },
      { to: '/documents', label: 'Documents', icon: IconFile, perm: 'documents' },
    ],
  },
  {
    group: 'Finance',
    items: [
      { to: '/income', label: 'Income', icon: IconIncome, perm: 'income' },
      { to: '/expenses', label: 'Expenses', icon: IconExpense, perm: 'expenses' },
      { to: '/suppliers', label: 'Suppliers', icon: IconSupplier, perm: 'suppliers' },
      { to: '/staff', label: 'Staff', icon: IconStaff, perm: 'staff' },
    ],
  },
  {
    group: 'Administration',
    items: [{ to: '/settings', label: 'Settings', icon: IconSettings, perm: 'settings' }],
  },
];

function SidebarContent({ onNavigate }) {
  const { has, user } = useAuth();
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-5 py-5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-800 text-sm font-extrabold text-white shadow-lg shadow-brand-900/30">
          AHN
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-extrabold leading-tight text-white">Adventure Hunt Nepal</p>
          <p className="truncate text-[11px] text-brand-200/80">Business Management Suite</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-4">
        {NAV.map((g) => {
          const items = g.items.filter((i) => has(i.perm));
          if (!items.length) return null;
          return (
            <div key={g.group} className="mb-4">
              <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-[.14em] text-brand-200/50">{g.group}</p>
              <ul className="space-y-1">
                {items.map(({ to, label, icon: Icon, end }) => (
                  <li key={to}>
                    <NavLink
                      to={to}
                      end={end}
                      onClick={onNavigate}
                      className={({ isActive }) =>
                        `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                          isActive
                            ? 'bg-white/15 text-white shadow-inner'
                            : 'text-brand-100/75 hover:bg-white/10 hover:text-white'
                        }`
                      }
                    >
                      <Icon size={17} className="shrink-0" />
                      <span className="truncate">{label}</span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-3 rounded-xl bg-white/5 px-3 py-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold-500 text-xs font-extrabold text-slate-900">
            {initials(user?.name)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-white">{user?.name}</p>
            <p className="truncate text-[10px] uppercase tracking-wide text-brand-200/70">{user?.role}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Shell({ children }) {
  const [open, setOpen] = useState(false);
  const { logout, user, has } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const doLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen bg-slate-100">
      {/* desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 bg-gradient-to-b from-brand-900 via-brand-900 to-slate-900 lg:block no-print">
        <SidebarContent />
      </aside>

      {/* mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-[80] lg:hidden no-print">
          <div className="absolute inset-0 bg-slate-900/60" onClick={() => setOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-72 bg-gradient-to-b from-brand-900 to-slate-900 shadow-2xl">
            <button onClick={() => setOpen(false)} className="absolute right-3 top-4 rounded-lg p-2 text-white/70 hover:bg-white/10">
              <IconClose size={18} />
            </button>
            <SidebarContent onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/85 px-4 backdrop-blur-md sm:px-6 no-print">
          <button onClick={() => setOpen(true)} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden">
            <IconMenu size={20} />
          </button>
          <div className="hidden items-center gap-2 text-sm font-semibold text-slate-500 sm:flex">
            <IconBuilding size={16} className="text-brand-600" />
            <span className="text-slate-400">/</span>
            <span className="text-slate-700 capitalize">{location.pathname === '/' ? 'Dashboard' : location.pathname.split('/')[1].replace('-', ' & ')}</span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {has('settings') && (
              <span className="hidden rounded-full bg-brand-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-brand-700 sm:inline">
                {user?.role}
              </span>
            )}
            <button onClick={doLogout} className="btn-ghost btn-sm" title="Log out">
              <IconLogout size={15} /> <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[1500px] animate-fadeUp">{children}</div>
        </main>

        <footer className="px-6 py-4 text-center text-[11px] text-slate-400 no-print">
          Adventure Hunt Nepal · Management & Accounting System · All amounts in NPR
        </footer>
      </div>
    </div>
  );
}
