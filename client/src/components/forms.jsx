import React, { useEffect, useState } from 'react';
import { apiPost, apiPut, apiGet } from '../api/client';
import { useToast } from '../context/AppContext';
import { Modal, Button, Field, Input, Textarea, Select, ErrorBox } from './ui';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, PAYMENT_METHODS, SUPPLIER_TYPES, STAFF_POSITIONS } from '../lib/constants';

const blank = (o) => ({ ...o });

/* ------------------------------------------------------------------ Expense */
export function ExpenseForm({ open, onClose, initial, defaults = {}, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [tours, setTours] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [staff, setStaff] = useState([]);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(
      initial
        ? {
            title: initial.title || '',
            category: initial.category || 'misc',
            tour: initial.tour?._id || initial.tour || '',
            supplier: initial.supplier?._id || initial.supplier || '',
            staff: initial.staff?._id || initial.staff || '',
            amount: initial.amount ?? '',
            paidAmount: initial.paidAmount ?? initial.amount ?? '',
            date: initial.date ? String(initial.date).slice(0, 10) : new Date().toISOString().slice(0, 10),
            paidTo: initial.paidTo || '',
            method: initial.method || 'cash',
            notes: initial.notes || '',
          }
        : blank({
            title: '', category: 'misc', tour: defaults.tour || '', supplier: '', staff: '',
            amount: '', paidAmount: '', date: new Date().toISOString().slice(0, 10),
            paidTo: '', method: 'cash', notes: '',
          })
    );
    apiGet('/tours?sort=-departureDate').then((r) => setTours(r.data || [])).catch(() => {});
    apiGet('/suppliers').then((r) => setSuppliers(r.data || [])).catch(() => {});
    apiGet('/staff').then((r) => setStaff(r.data || [])).catch(() => {});
  }, [open, initial, defaults.tour]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.title?.trim()) errs.title = 'Expense title is required';
    if (!form.category) errs.category = 'Category is required';
    if (!(Number(form.amount) > 0)) errs.amount = 'Amount must be greater than 0';
    if (!form.date) errs.date = 'Date is required';
    if (Number(form.paidAmount) > Number(form.amount)) errs.paidAmount = 'Paid amount cannot exceed total amount';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    try {
      const payload = {
        ...form,
        amount: Number(form.amount),
        paidAmount: Number(form.paidAmount || 0),
        tour: form.tour || null,
        supplier: form.supplier || null,
        staff: form.staff || null,
      };
      const res = initial?._id ? await apiPut(`/expenses/${initial._id}`, payload) : await apiPost('/expenses', payload);
      toast.success(initial ? 'Expense updated — totals recalculated' : 'Expense recorded');
      onSaved?.(res.data);
      onClose();
    } catch (err) {
      setErrors({ _form: err.message });
    } finally {
      setSaving(false);
    }
  };

  const amount = Number(form.amount) || 0;
  const paid = Number(form.paidAmount) || 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={initial ? 'Edit Expense' : 'Record New Expense'}
      subtitle="Expenses feed directly into tour and company profit"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button form="expense-form" type="submit" loading={saving}>{initial ? 'Save changes' : 'Record expense'}</Button>
        </>
      }
    >
      <form id="expense-form" onSubmit={submit} className="space-y-4">
        {errors._form && <ErrorBox message={errors._form} />}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Expense title" required error={errors.title} className="sm:col-span-2">
            <Input value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Vehicle rental for Pokhara Tour" />
          </Field>
          <Field label="Expense category" required error={errors.category}>
            <Select value={form.category} onChange={(e) => set('category', e.target.value)}>
              {EXPENSE_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </Select>
          </Field>
          <Field label="Date" required error={errors.date}>
            <Input type="date" value={form.date} onChange={(e) => set('date', e.target.value)} />
          </Field>
          <Field label="Related tour (optional)">
            <Select value={form.tour} onChange={(e) => set('tour', e.target.value)}>
              <option value="">— No tour (operating expense) —</option>
              {tours.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
            </Select>
          </Field>
          <Field label="Supplier (optional)">
            <Select value={form.supplier} onChange={(e) => set('supplier', e.target.value)}>
              <option value="">— Select supplier —</option>
              {suppliers.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
            </Select>
          </Field>
          <Field label="Staff member (optional)">
            <Select value={form.staff} onChange={(e) => set('staff', e.target.value)}>
              <option value="">— Select staff —</option>
              {staff.map((s) => <option key={s._id} value={s._id}>{s.name} ({s.position})</option>)}
            </Select>
          </Field>
          <Field label="Paid to (person / hotel / company)">
            <Input value={form.paidTo} onChange={(e) => set('paidTo', e.target.value)} placeholder="e.g. Hotel Barahi" />
          </Field>
          <Field label="Total amount (NPR)" required error={errors.amount}>
            <Input type="number" min="0" step="1" value={form.amount} onChange={(e) => set('amount', e.target.value)} placeholder="0" />
          </Field>
          <Field label="Amount actually paid" error={errors.paidAmount} hint={amount > paid && paid >= 0 ? `Balance payable: NPR ${(amount - paid).toLocaleString('en-IN')}` : 'Leave equal to total if fully paid'}>
            <Input type="number" min="0" step="1" value={form.paidAmount} onChange={(e) => set('paidAmount', e.target.value)} placeholder="0" />
          </Field>
          <Field label="Payment method">
            <Select value={form.method} onChange={(e) => set('method', e.target.value)}>
              {PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
            </Select>
          </Field>
          <Field label="Notes" className="sm:col-span-2">
            <Textarea value={form.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Additional details…" />
          </Field>
        </div>
        <div className="rounded-xl bg-slate-50 px-4 py-3 text-xs text-slate-500">
          Status will be saved as <b className="text-slate-700">{paid <= 0 ? 'Pending' : paid < amount ? 'Partial' : 'Paid'}</b>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------- Income */
export function IncomeForm({ open, onClose, initial, defaults = {}, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [tours, setTours] = useState([]);
  const [customers, setCustomers] = useState([]);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(
      initial
        ? {
            title: initial.title || '',
            category: initial.category || 'tour_package',
            customer: initial.customer?._id || initial.customer || '',
            tour: initial.tour?._id || initial.tour || '',
            amount: initial.amount ?? '',
            receivedAmount: initial.receivedAmount ?? initial.amount ?? '',
            date: initial.date ? String(initial.date).slice(0, 10) : new Date().toISOString().slice(0, 10),
            method: initial.method || 'cash',
            reference: initial.reference || '',
            description: initial.description || '',
          }
        : blank({
            title: '', category: defaults.category || 'tour_package',
            customer: defaults.customer || '', tour: defaults.tour || '',
            amount: '', receivedAmount: '', date: new Date().toISOString().slice(0, 10),
            method: 'cash', reference: '', description: '',
          })
    );
    apiGet('/tours?sort=-departureDate').then((r) => setTours(r.data || [])).catch(() => {});
    apiGet('/customers').then((r) => setCustomers(r.data || [])).catch(() => {});
  }, [open, initial, defaults.tour, defaults.customer, defaults.category]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.title?.trim()) errs.title = 'Income title is required';
    if (!form.category) errs.category = 'Category is required';
    if (!(Number(form.amount) >= 0) || form.amount === '') errs.amount = 'Amount is required';
    if (!form.date) errs.date = 'Payment date is required';
    if (Number(form.receivedAmount) > Number(form.amount)) errs.receivedAmount = 'Received cannot exceed total amount';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    try {
      const payload = {
        ...form,
        amount: Number(form.amount),
        receivedAmount: Number(form.receivedAmount ?? form.amount),
        customer: form.customer || null,
        tour: form.tour || null,
      };
      const res = initial?._id ? await apiPut(`/income/${initial._id}`, payload) : await apiPost('/income', payload);
      toast.success(initial ? 'Income updated — totals recalculated' : 'Income recorded');
      onSaved?.(res.data);
      onClose();
    } catch (err) {
      setErrors({ _form: err.message });
    } finally {
      setSaving(false);
    }
  };

  const amount = Number(form.amount) || 0;
  const received = Number(form.receivedAmount) || 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={initial ? 'Edit Income Record' : 'Record New Income'}
      subtitle="Only money you actually receive counts as company income"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button form="income-form" type="submit" loading={saving}>{initial ? 'Save changes' : 'Record income'}</Button>
        </>
      }
    >
      <form id="income-form" onSubmit={submit} className="space-y-4">
        {errors._form && <ErrorBox message={errors._form} />}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Income title" required error={errors.title} className="sm:col-span-2">
            <Input value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Full payment - AHN-0012" />
          </Field>
          <Field label="Income type" required error={errors.category}>
            <Select value={form.category} onChange={(e) => set('category', e.target.value)}>
              {INCOME_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </Select>
          </Field>
          <Field label="Payment date" required error={errors.date}>
            <Input type="date" value={form.date} onChange={(e) => set('date', e.target.value)} />
          </Field>
          <Field label="Customer">
            <Select value={form.customer} onChange={(e) => set('customer', e.target.value)}>
              <option value="">— Select customer —</option>
              {customers.map((c) => <option key={c._id} value={c._id}>{c.name} · {c.phone}</option>)}
            </Select>
          </Field>
          <Field label="Related tour">
            <Select value={form.tour} onChange={(e) => set('tour', e.target.value)}>
              <option value="">— Select tour —</option>
              {tours.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
            </Select>
          </Field>
          <Field label="Total amount (NPR)" required error={errors.amount}>
            <Input type="number" min="0" step="1" value={form.amount} onChange={(e) => set('amount', e.target.value)} placeholder="0" />
          </Field>
          <Field label="Amount received" error={errors.receivedAmount} hint={amount > received ? `Still receivable: NPR ${(amount - received).toLocaleString('en-IN')}` : 'Full amount received'}>
            <Input type="number" min="0" step="1" value={form.receivedAmount} onChange={(e) => set('receivedAmount', e.target.value)} placeholder="0" />
          </Field>
          <Field label="Payment method">
            <Select value={form.method} onChange={(e) => set('method', e.target.value)}>
              {PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
            </Select>
          </Field>
          <Field label="Transaction reference no.">
            <Input value={form.reference} onChange={(e) => set('reference', e.target.value)} placeholder="eSewa / bank txn id" />
          </Field>
          <Field label="Description & notes" className="sm:col-span-2">
            <Textarea value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="Details about this payment…" />
          </Field>
        </div>
        <div className="rounded-xl bg-slate-50 px-4 py-3 text-xs text-slate-500">
          Status: <b className="text-slate-700">{received <= 0 ? 'Pending' : received < amount ? 'Partial' : 'Paid'}</b>
          {amount > received && <span className="ml-2">· Receivable NPR {(amount - received).toLocaleString('en-IN')}</span>}
        </div>
      </form>
    </Modal>
  );
}

/* ----------------------------------------------------------------- Booking */
export function BookingForm({ open, onClose, initial, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [tours, setTours] = useState([]);
  const [customers, setCustomers] = useState([]);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(
      initial
        ? {
            customer: initial.customer?._id || initial.customer || '',
            tour: initial.tour?._id || initial.tour || '',
            travelDate: initial.travelDate ? String(initial.travelDate).slice(0, 10) : '',
            people: initial.people || 1,
            packagePrice: initial.packagePrice ?? '',
            advance: initial.paid ?? 0,
            status: initial.status || 'pending',
            specialRequirements: initial.specialRequirements || '',
            notes: initial.notes || '',
            destination: initial.destination || '',
          }
        : blank({
            customer: '', tour: '', travelDate: '', people: 2, packagePrice: '',
            advance: 0, status: 'pending', specialRequirements: '', notes: '', destination: '',
          })
    );
    apiGet('/tours?sort=departureDate').then((r) => setTours(r.data || [])).catch(() => {});
    apiGet('/customers').then((r) => setCustomers(r.data || [])).catch(() => {});
  }, [open, initial]);

    const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

    const submit = async (e) => {
      e.preventDefault();
      const errs = {};
      if (!form.customer) errs.customer = 'Please select a customer';
    if (!form.tour) errs.tour = 'Please select a tour';
    if (!form.travelDate) errs.travelDate = 'Travel date is required';
    if (!(Number(form.people) >= 1)) errs.people = 'At least 1 person';
    if (form.packagePrice === '' || Number(form.packagePrice) < 0) errs.packagePrice = 'Enter the custom package price';
    if (Number(form.advance) > Number(form.packagePrice)) errs.advance = 'Advance cannot exceed package price';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    try {
      const payload = {
        ...form,
        people: Number(form.people),
        packagePrice: Number(form.packagePrice),
        advance: Number(form.advance) || 0,
      };
      const res = initial?._id ? await apiPut(`/bookings/${initial._id}`, payload) : await apiPost('/bookings', payload);
      toast.success(initial ? 'Booking updated' : `Booking ${res.data.bookingId} created${Number(form.advance) > 0 ? ' with advance payment' : ''}`);
      onSaved?.(res.data);
      onClose();
    } catch (err) {
      setErrors({ _form: err.message });
    } finally {
      setSaving(false);
    }
  };

  const selectedTour = tours.find((t) => t._id === form.tour);

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={initial ? `Edit Booking ${initial.bookingId}` : 'Create New Booking'}
      subtitle="Custom price per customer — no fixed package rates"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button form="booking-form" type="submit" loading={saving}>{initial ? 'Save changes' : 'Create booking'}</Button>
        </>
      }
    >
      <form id="booking-form" onSubmit={submit} className="space-y-4">
        {errors._form && <ErrorBox message={errors._form} />}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Customer" required error={errors.customer}>
            <Select value={form.customer} onChange={(e) => set('customer', e.target.value)}>
              <option value="">— Select customer —</option>
              {customers.map((c) => <option key={c._id} value={c._id}>{c.name} · {c.phone}</option>)}
            </Select>
          </Field>
          <Field label="Tour" required error={errors.tour}>
            <Select
              value={form.tour}
              onChange={(e) => {
                const t = tours.find((x) => x._id === e.target.value);
                setForm((f) => ({ ...f, tour: e.target.value, travelDate: f.travelDate || (t ? String(t.departureDate).slice(0, 10) : ''), destination: t?.destination || f.destination }));
              }}
            >
              <option value="">— Select tour —</option>
              {tours.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.name} · {new Date(t.departureDate).toLocaleDateString('en-GB')} · {t.status}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Travel date" required error={errors.travelDate} hint={selectedTour ? `Tour: ${selectedTour.destination}, ${selectedTrip(selectedTour)}` : undefined}>
            <Input type="date" value={form.travelDate} onChange={(e) => set('travelDate', e.target.value)} />
          </Field>
          <Field label="Number of people" required error={errors.people}>
            <Input type="number" min="1" value={form.people} onChange={(e) => set('people', e.target.value)} />
          </Field>
          <Field label="Custom package price (NPR)" required error={errors.packagePrice} hint="Different price for every customer">
            <Input type="number" min="0" step="1" value={form.packagePrice} onChange={(e) => set('packagePrice', e.target.value)} placeholder="e.g. 150000" />
          </Field>
          <Field label="Advance payment received (NPR)" error={errors.advance} hint="Creates an automatic income record">
            <Input type="number" min="0" step="1" value={form.advance} onChange={(e) => set('advance', e.target.value)} placeholder="0" />
          </Field>
          <Field label="Booking status">
            <Select value={form.status} onChange={(e) => set('status', e.target.value)}>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </Select>
          </Field>
          <Field label="Destination">
            <Input value={form.destination} onChange={(e) => set('destination', e.target.value)} placeholder="Auto-filled from tour" />
          </Field>
          <Field label="Special requirements" className="sm:col-span-2">
            <Textarea value={form.specialRequirements} onChange={(e) => set('specialRequirements', e.target.value)} placeholder="Dietary, accessibility, room type…" />
          </Field>
          <Field label="Additional notes" className="sm:col-span-2">
            <Textarea value={form.notes} onChange={(e) => set('notes', e.target.value)} />
          </Field>
        </div>
        {Number(form.packagePrice) > 0 && (
          <div className="rounded-xl bg-brand-50 px-4 py-3 text-xs text-brand-800">
            Package <b>NPR {Number(form.packagePrice).toLocaleString('en-IN')}</b> · Advance{' '}
            <b>NPR {(Number(form.advance) || 0).toLocaleString('en-IN')}</b> · Remaining balance{' '}
            <b>NPR {(Number(form.packagePrice) - (Number(form.advance) || 0)).toLocaleString('en-IN')}</b>
          </div>
        )}
      </form>
    </Modal>
  );
}

const selectedTrip = (t) => `${new Date(t.departureDate).toLocaleDateString('en-GB')} – ${new Date(t.returnDate).toLocaleDateString('en-GB')}`;

/* ---------------------------------------------------------------- Customer */
export function CustomerForm({ open, onClose, initial, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(
      initial
        ? { name: initial.name, phone: initial.phone, email: initial.email || '', address: initial.address || '', nationality: initial.nationality || 'Nepal', notes: initial.notes || '' }
        : blank({ name: '', phone: '', email: '', address: '', nationality: 'Nepal', notes: '' })
    );
  }, [open, initial]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.name?.trim()) errs.name = 'Full name is required';
    if (!form.phone?.trim()) errs.phone = 'Phone number is required';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    try {
      const res = initial?._id ? await apiPut(`/customers/${initial._id}`, form) : await apiPost('/customers', form);
      toast.success(initial ? 'Customer updated' : 'Customer added');
      onSaved?.(res.data);
      onClose();
    } catch (err) {
      setErrors({ _form: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? `Edit ${initial.name}` : 'Add New Customer'}
      subtitle="Customer profiles hold complete booking & payment history"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button form="customer-form" type="submit" loading={saving}>{initial ? 'Save changes' : 'Add customer'}</Button>
        </>
      }
    >
      <form id="customer-form" onSubmit={submit} className="space-y-4">
        {errors._form && <ErrorBox message={errors._form} />}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Full name" required error={errors.name}>
            <Input value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Aarav Shrestha" />
          </Field>
          <Field label="Phone number" required error={errors.phone}>
            <Input value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="98XXXXXXXX" />
          </Field>
          <Field label="Email address">
            <Input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="name@gmail.com" />
          </Field>
          <Field label="Nationality">
            <Input value={form.nationality} onChange={(e) => set('nationality', e.target.value)} />
          </Field>
          <Field label="Address" className="sm:col-span-2">
            <Input value={form.address} onChange={(e) => set('address', e.target.value)} placeholder="City, Country" />
          </Field>
          <Field label="Customer notes" className="sm:col-span-2">
            <Textarea value={form.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Preferences, VIP handling, repeat guest…" />
          </Field>
        </div>
      </form>
    </Modal>
  );
}

/* ---------------------------------------------------------------- Supplier */
export function SupplierForm({ open, onClose, initial, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(
      initial
        ? { ...initial, openingBalance: initial.openingBalance ?? 0 }
        : blank({ name: '', type: 'other', contactPerson: '', phone: '', email: '', address: '', notes: '', openingBalance: 0 })
    );
  }, [open, initial]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.name?.trim()) errs.name = 'Supplier name is required';
    if (!form.phone?.trim()) errs.phone = 'Phone number is required';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const payload = { ...form, openingBalance: Number(form.openingBalance) || 0 };
      const res = initial?._id ? await apiPut(`/suppliers/${initial._id}`, payload) : await apiPost('/suppliers', payload);
      toast.success(initial ? 'Supplier updated' : 'Supplier added');
      onSaved?.(res.data);
      onClose();
    } catch (err) {
      setErrors({ _form: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? `Edit ${initial.name}` : 'Add Supplier / Vendor'}
      subtitle="Hotels, vehicles, restaurants and service providers"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button form="supplier-form" type="submit" loading={saving}>{initial ? 'Save changes' : 'Add supplier'}</Button>
        </>
      }
    >
      <form id="supplier-form" onSubmit={submit} className="space-y-4">
        {errors._form && <ErrorBox message={errors._form} />}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Supplier name" required error={errors.name}>
            <Input value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Hotel Barahi Pokhara" />
          </Field>
          <Field label="Type">
            <Select value={form.type} onChange={(e) => set('type', e.target.value)}>
              {SUPPLIER_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </Select>
          </Field>
          <Field label="Contact person">
            <Input value={form.contactPerson} onChange={(e) => set('contactPerson', e.target.value)} />
          </Field>
          <Field label="Phone" required error={errors.phone}>
            <Input value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="98XXXXXXXX" />
          </Field>
          <Field label="Email">
            <Input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} />
          </Field>
          <Field label="Opening balance (NPR owed)" hint="Any balance carried forward">
            <Input type="number" value={form.openingBalance} onChange={(e) => set('openingBalance', e.target.value)} />
          </Field>
          <Field label="Address" className="sm:col-span-2">
            <Input value={form.address} onChange={(e) => set('address', e.target.value)} />
          </Field>
          <Field label="Notes" className="sm:col-span-2">
            <Textarea value={form.notes} onChange={(e) => set('notes', e.target.value)} />
          </Field>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------- Staff */
export function StaffForm({ open, onClose, initial, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(
      initial
        ? { ...initial, joinDate: initial.joinDate ? String(initial.joinDate).slice(0, 10) : '' }
        : blank({ name: '', position: '', phone: '', email: '', salary: 0, address: '', joinDate: new Date().toISOString().slice(0, 10), active: true, notes: '' })
    );
  }, [open, initial]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.name?.trim()) errs.name = 'Name is required';
    if (!form.position?.trim()) errs.position = 'Position is required';
    if (!form.phone?.trim()) errs.phone = 'Phone is required';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const payload = { ...form, salary: Number(form.salary) || 0 };
      const res = initial?._id ? await apiPut(`/staff/${initial._id}`, payload) : await apiPost('/staff', payload);
      toast.success(initial ? 'Staff member updated' : 'Staff member added');
      onSaved?.(res.data);
      onClose();
    } catch (err) {
      setErrors({ _form: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? `Edit ${initial.name}` : 'Add Staff Member'}
      subtitle="Guides, drivers, accountants and support team"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button form="staff-form" type="submit" loading={saving}>{initial ? 'Save changes' : 'Add staff'}</Button>
        </>
      }
    >
      <form id="staff-form" onSubmit={submit} className="space-y-4">
        {errors._form && <ErrorBox message={errors._form} />}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Full name" required error={errors.name}>
            <Input value={form.name} onChange={(e) => set('name', e.target.value)} />
          </Field>
          <Field label="Position" required error={errors.position}>
            <Input list="positions" value={form.position} onChange={(e) => set('position', e.target.value)} placeholder="e.g. Tour Guide" />
            <datalist id="positions">
              {STAFF_POSITIONS.map((p) => <option key={p} value={p} />)}
            </datalist>
          </Field>
          <Field label="Phone" required error={errors.phone}>
            <Input value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="98XXXXXXXX" />
          </Field>
          <Field label="Email">
            <Input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} />
          </Field>
          <Field label="Monthly salary (NPR)">
            <Input type="number" min="0" value={form.salary} onChange={(e) => set('salary', e.target.value)} />
          </Field>
          <Field label="Join date">
            <Input type="date" value={form.joinDate} onChange={(e) => set('joinDate', e.target.value)} />
          </Field>
          <Field label="Status">
            <Select value={String(form.active)} onChange={(e) => set('active', e.target.value === 'true')}>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </Select>
          </Field>
          <Field label="Address">
            <Input value={form.address} onChange={(e) => set('address', e.target.value)} />
          </Field>
          <Field label="Additional information" className="sm:col-span-2">
            <Textarea value={form.notes} onChange={(e) => set('notes', e.target.value)} />
          </Field>
        </div>
      </form>
    </Modal>
  );
}
