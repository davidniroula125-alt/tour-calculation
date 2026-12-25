import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppProviders, useAuth } from './context/AppContext';
import Shell from './components/Shell';
import { Spinner, EmptyState, Button } from './components/ui';

import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Tours from './pages/Tours';
import TourDetail from './pages/TourDetail';
import Bookings from './pages/Bookings';
import Customers from './pages/Customers';
import CustomerDetail from './pages/CustomerDetail';
import Income from './pages/Income';
import Expenses from './pages/Expenses';
import ProfitLoss from './pages/ProfitLoss';
import Suppliers from './pages/Suppliers';
import Staff from './pages/Staff';
import Reports from './pages/Reports';
import CalendarPage from './pages/CalendarPage';
import Documents from './pages/Documents';
import Settings from './pages/Settings';

function Guard({ perm, children }) {
  const { user, booting, has } = useAuth();
  const location = useLocation();

  if (booting) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 text-brand-700">
        <Spinner className="h-8 w-8" />
        <p className="text-sm font-semibold text-slate-500">Loading your workspace…</p>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (perm && !has(perm)) {
    return (
      <Shell>
        <EmptyState
          icon={<span className="text-2xl">🔒</span>}
          message="You don't have permission to view this section. Contact the administrator to request access."
          action={
            <Button variant="ghost" onClick={() => window.history.back()}>
              Go back
            </Button>
          }
        />
      </Shell>
    );
  }
  return <Shell>{children}</Shell>;
}

function NotFound() {
  return (
    <Shell>
      <EmptyState icon={<span className="text-2xl">🧭</span>} message="Page not found" action={<Button onClick={() => (window.location.href = '/')}>Back to Dashboard</Button>} />
    </Shell>
  );
}

export default function App() {
  return (
    <AppProviders>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<Guard perm="dashboard"><Dashboard /></Guard>} />
          <Route path="/tours" element={<Guard perm="tours"><Tours /></Guard>} />
          <Route path="/tours/:id" element={<Guard perm="tours"><TourDetail /></Guard>} />
          <Route path="/bookings" element={<Guard perm="bookings"><Bookings /></Guard>} />
          <Route path="/customers" element={<Guard perm="customers"><Customers /></Guard>} />
          <Route path="/customers/:id" element={<Guard perm="customers"><CustomerDetail /></Guard>} />
          <Route path="/income" element={<Guard perm="income"><Income /></Guard>} />
          <Route path="/expenses" element={<Guard perm="expenses"><Expenses /></Guard>} />
          <Route path="/profit-loss" element={<Guard perm="profitloss"><ProfitLoss /></Guard>} />
          <Route path="/suppliers" element={<Guard perm="suppliers"><Suppliers /></Guard>} />
          <Route path="/staff" element={<Guard perm="staff"><Staff /></Guard>} />
          <Route path="/reports" element={<Guard perm="reports"><Reports /></Guard>} />
          <Route path="/calendar" element={<Guard perm="calendar"><CalendarPage /></Guard>} />
          <Route path="/documents" element={<Guard perm="documents"><Documents /></Guard>} />
          <Route path="/settings" element={<Guard perm="settings"><Settings /></Guard>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </AppProviders>
  );
}
