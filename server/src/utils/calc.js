import mongoose from 'mongoose';
import Income from '../models/Income.js';
import Expense from '../models/Expense.js';
import Booking from '../models/Booking.js';
import Tour from '../models/Tour.js';
import Customer from '../models/Customer.js';
import Supplier from '../models/Supplier.js';

const oid = (id) => new mongoose.Types.ObjectId(id);
const name = (model) => model.collection.name;

export const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

/** Build a $match stage filtering `field` between from/to (inclusive, date-only safe). */
export function dateMatch(field, from, to) {
  const m = {};
  if (field && (from || to)) {
    m[field] = {};
    if (from) m[field].$gte = startOfDay(from);
    if (to) m[field].$lte = endOfDay(to);
  }
  return m;
}

export function startOfDay(d) {
  const date = new Date(d);
  date.setHours(0, 0, 0, 0);
  return date;
}
export function endOfDay(d) {
  const date = new Date(d);
  date.setHours(23, 59, 59, 999);
  return date;
}

export function monthKey(d) {
  const date = new Date(d);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function lastNMonths(n, endDate = new Date()) {
  const out = [];
  const end = new Date(endDate.getFullYear(), endDate.getMonth(), 1);
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(end.getFullYear(), end.getMonth() - i, 1);
    out.push({
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      label: d.toLocaleString('en-US', { month: 'short', year: '2-digit' }),
      year: d.getFullYear(),
      month: d.getMonth() + 1,
    });
  }
  return out;
}

/**
 * Company-wide income / expense totals for a period (accrual + cash view).
 * Accrual: recorded amounts. Cash: actually received / paid.
 */
export async function getCompanyTotals({ from, to } = {}) {
  const im = dateMatch('date', from, to);
  const em = dateMatch('date', from, to);

  const [inc, exp] = await Promise.all([
    Income.aggregate([
      { $match: im },
      {
        $group: {
          _id: null,
          amount: { $sum: '$amount' },
          received: { $sum: '$receivedAmount' },
          count: { $sum: 1 },
        },
      },
    ]),
    Expense.aggregate([
      { $match: em },
      {
        $group: {
          _id: null,
          amount: { $sum: '$amount' },
          paid: { $sum: '$paidAmount' },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const income = inc[0] || { amount: 0, received: 0, count: 0 };
  const expense = exp[0] || { amount: 0, paid: 0, count: 0 };

  const grossIncome = round2(income.amount);
  const totalExpense = round2(expense.amount);
  const received = round2(income.received);
  const paid = round2(expense.paid);
  const netProfit = round2(grossIncome - totalExpense);
  const cashIn = received;
  const cashOut = paid;
  const cashBalance = round2(cashIn - cashOut);

  return {
    grossIncome,
    totalExpense,
    received,
    paid,
    receivable: round2(grossIncome - received),
    payable: round2(totalExpense - paid),
    netProfit,
    netLoss: netProfit < 0 ? round2(-netProfit) : 0,
    isProfit: netProfit >= 0,
    profitMargin: grossIncome > 0 ? round2((netProfit / grossIncome) * 100) : 0,
    cashIn,
    cashOut,
    cashBalance,
    incomeCount: income.count,
    expenseCount: expense.count,
  };
}

/** Monthly income / expense / profit series (zeros filled) for charts. */
export async function getMonthlySeries({ from, to, months = 12 } = {}) {
  const end = to ? new Date(to) : new Date();
  const keys = lastNMonths(months, end);
  const start = from || startOfDay(keys[0].key + '-01');

  const matchFrom = startOfDay(start);
  const matchTo = endOfDay(end);

  const build = (model, field) =>
    model.aggregate([
      { $match: { date: { $gte: matchFrom, $lte: matchTo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$date' } },
          amount: { $sum: `$${field.amount}` },
          settled: { $sum: `$${field.settled}` },
        },
      },
    ]);

  const [inc, exp] = await Promise.all([
    build(Income, { amount: 'amount', settled: 'receivedAmount' }),
    build(Expense, { amount: 'amount', settled: 'paidAmount' }),
  ]);

  const incMap = Object.fromEntries(inc.map((r) => [r._id, r]));
  const expMap = Object.fromEntries(exp.map((r) => [r._id, r]));

  return keys.map((k) => {
    const i = incMap[k.key] || { amount: 0, settled: 0 };
    const e = expMap[k.key] || { amount: 0, settled: 0 };
    const income = round2(i.amount);
    const expense = round2(e.amount);
    return {
      ...k,
      income,
      expense,
      received: round2(i.settled),
      paid: round2(e.settled),
      profit: round2(income - expense),
    };
  });
}

/** Revenue that belongs to a tour = booking package prices + non-booking income linked to it. */
export async function getTourFinancials(tourId) {
  const tid = oid(tourId);

  const [bookingAgg, incomeAgg, expenseAgg, counts] = await Promise.all([
    Booking.aggregate([
      { $match: { tour: tid, status: { $ne: 'cancelled' } } },
      {
        $group: {
          _id: null,
          revenue: { $sum: '$packagePrice' },
          count: { $sum: 1 },
          people: { $sum: '$people' },
        },
      },
    ]),
    Income.aggregate([
      { $match: { tour: tid } },
      {
        $group: {
          _id: null,
          received: { $sum: '$receivedAmount' },
          linkedToBookingRevenue: {
            $sum: { $cond: [{ $ifNull: ['$booking', false] }, 0, '$amount'] },
          },
          amount: { $sum: '$amount' },
        },
      },
    ]),
    Expense.aggregate([
      { $match: { tour: tid } },
      {
        $group: {
          _id: null,
          amount: { $sum: '$amount' },
          paid: { $sum: '$paidAmount' },
          count: { $sum: 1 },
          byCategory: {
            $push: { category: '$category', amount: '$amount', paid: '$paidAmount' },
          },
        },
      },
    ]),
    Customer.countDocuments({}),
  ]);

  const b = bookingAgg[0] || { revenue: 0, count: 0, people: 0 };
  const i = incomeAgg[0] || { received: 0, linkedToBookingRevenue: 0, amount: 0 };
  const e = expenseAgg[0] || { amount: 0, paid: 0, count: 0, byCategory: [] };

  const revenue = round2(b.revenue + i.linkedToBookingRevenue);
  const received = round2(i.received);
  const totalExpense = round2(e.amount);
  const paid = round2(e.paid);
  const profit = round2(revenue - totalExpense);

  const byCategoryMap = {};
  for (const row of e.byCategory) {
    byCategoryMap[row.category] = round2((byCategoryMap[row.category] || 0) + row.amount);
  }

  return {
    revenue,
    received,
    receivable: round2(Math.max(0, revenue - received)),
    expense: totalExpense,
    paid,
    payable: round2(totalExpense - paid),
    profit,
    netLoss: profit < 0 ? round2(-profit) : 0,
    margin: revenue > 0 ? round2((profit / revenue) * 100) : 0,
    bookingsCount: b.count,
    bookedPeople: b.people,
    expenseCount: e.count,
    expenseByCategory: byCategoryMap,
    customerCount: undefined,
    _unusedCustomers: counts,
  };
}

/** All tours with full financials (used by tours list + reports). */
export async function getAllTourFinancials(filter = {}) {
  const tours = await Tour.find(filter).sort({ departureDate: -1 }).lean();
  const ids = tours.map((t) => t._id);
  if (!ids.length) return [];

  const [bookingAgg, incomeAgg, expenseAgg] = await Promise.all([
    Booking.aggregate([
      { $match: { tour: { $in: ids }, status: { $ne: 'cancelled' } } },
      { $group: { _id: '$tour', revenue: { $sum: '$packagePrice' }, count: { $sum: 1 }, people: { $sum: '$people' } } },
    ]),
    Income.aggregate([
      { $match: { tour: { $in: ids } } },
      {
        $group: {
          _id: '$tour',
          received: { $sum: '$receivedAmount' },
          unlinkedAmount: { $sum: { $cond: [{ $ifNull: ['$booking', false] }, 0, '$amount'] } },
        },
      },
    ]),
    Expense.aggregate([
      { $match: { tour: { $in: ids } } },
      {
        $group: {
          _id: '$tour',
          amount: { $sum: '$amount' },
          paid: { $sum: '$paidAmount' },
          byCategory: { $push: { category: '$category', amount: '$amount' } },
        },
      },
    ]),
  ]);

  const bMap = Object.fromEntries(bookingAgg.map((r) => [String(r._id), r]));
  const iMap = Object.fromEntries(incomeAgg.map((r) => [String(r._id), r]));
  const eMap = Object.fromEntries(expenseAgg.map((r) => [String(r._id), r]));

  return tours.map((t) => {
    const key = String(t._id);
    const b = bMap[key] || { revenue: 0, count: 0, people: 0 };
    const i = iMap[key] || { received: 0, unlinkedAmount: 0 };
    const e = eMap[key] || { amount: 0, paid: 0, byCategory: [] };
    const revenue = round2(b.revenue + i.unlinkedAmount);
    const expense = round2(e.amount);
    const profit = round2(revenue - expense);
    const byCategory = {};
    for (const row of e.byCategory || []) byCategory[row.category] = round2((byCategory[row.category] || 0) + row.amount);
    return {
      ...t,
      financials: {
        revenue,
        received: round2(i.received),
        receivable: round2(Math.max(0, revenue - i.received)),
        expense,
        paid: round2(e.paid),
        payable: round2(expense - e.paid),
        profit,
        netLoss: profit < 0 ? round2(-profit) : 0,
        margin: revenue > 0 ? round2((profit / revenue) * 100) : 0,
        bookingsCount: b.count,
        expenseByCategory: byCategory,
      },
    };
  });
}

/** Pending customer payments (booking dues + unlinked pending income). */
export async function getCustomerReceivables() {
  const bookingDues = await Booking.aggregate([
    { $match: { status: { $ne: 'cancelled' } } },
    { $lookup: { from: name(Income), localField: '_id', foreignField: 'booking', as: 'inc' } },
    { $addFields: { paid: { $sum: '$inc.receivedAmount' } } },
    { $addFields: { due: { $max: [0, { $subtract: ['$packagePrice', '$paid'] }] } } },
    { $group: { _id: null, total: { $sum: '$due' }, count: { $sum: 1 }, rows: { $push: { booking: '$bookingId', due: '$due' } } } },
  ]);

  const unlinked = await Income.aggregate([
    { $match: { booking: null, status: { $in: ['pending', 'partial'] } } },
    { $group: { _id: null, total: { $sum: { $subtract: ['$amount', '$receivedAmount'] } } } },
  ]);

  const bd = bookingDues[0] || { total: 0, count: 0 };
  const ul = unlinked[0] || { total: 0 };
  return {
    total: round2(bd.total + ul.total),
    fromBookings: round2(bd.total),
    fromOtherIncome: round2(ul.total),
    bookingsWithDue: bd.count,
  };
}

/** Outstanding supplier / expense payables. */
export async function getSupplierPayables() {
  const rows = await Expense.aggregate([
    { $match: { $expr: { $gt: ['$amount', '$paidAmount'] } } },
    {
      $group: {
        _id: '$supplier',
        total: { $sum: { $subtract: ['$amount', '$paidAmount'] } },
        count: { $sum: 1 },
      },
    },
    { $sort: { total: -1 } },
    { $lookup: { from: name(Supplier), localField: '_id', foreignField: '_id', as: 'supplier' } },
    { $unwind: { path: '$supplier', preserveNullAndEmptyArrays: true } },
    { $project: { total: 1, count: 1, name: '$supplier.name', type: '$supplier.type' } },
  ]);

  const total = round2(rows.reduce((s, r) => s + r.total, 0));
  const unassigned = round2(
    rows.filter((r) => !r._id).reduce((s, r) => s + r.total, 0)
  );
  return { total, rows, unassigned };
}

/** Expense breakdown by category for a period. */
export async function getExpenseBreakdown({ from, to } = {}) {
  const rows = await Expense.aggregate([
    { $match: dateMatch('date', from, to) },
    { $group: { _id: '$category', amount: { $sum: '$amount' }, paid: { $sum: '$paidAmount' }, count: { $sum: 1 } } },
    { $sort: { amount: -1 } },
  ]);
  return rows.map((r) => ({ category: r._id || 'uncategorized', amount: round2(r.amount), paid: round2(r.paid), count: r.count }));
}

/** Revenue grouped by tour (booking revenue + unlinked tour income). */
export async function getRevenueByTour({ from, to, limit = 10 } = {}) {
  const match = dateMatch('date', from, to);

  const [bookingRows, incomeRows] = await Promise.all([
    Booking.aggregate([
      { $match: { status: { $ne: 'cancelled', ...(from || to ? { travelDate: match.date } : {}) } } },
      { $group: { _id: '$tour', revenue: { $sum: '$packagePrice' }, bookings: { $sum: 1 } } },
    ]),
    Income.aggregate([
      { $match: { booking: null, ...match } },
      { $group: { _id: '$tour', revenue: { $sum: '$amount' }, income: { $sum: '$receivedAmount' } } },
    ]),
  ]);

  const map = {};
  for (const r of bookingRows) {
    const k = String(r._id || 'none');
    map[k] = map[k] || { tourId: k, revenue: 0, bookings: 0, received: 0 };
    map[k].revenue += r.revenue;
    map[k].bookings += r.bookings;
  }
  for (const r of incomeRows) {
    const k = String(r._id || 'none');
    map[k] = map[k] || { tourId: k, revenue: 0, bookings: 0, received: 0 };
    map[k].revenue += r.revenue;
    map[k].received += r.income || 0;
  }

  const list = Object.values(map);
  const tourIds = list.filter((x) => x.tourId !== 'none').map((x) => oid(x.tourId));
  const tours = tourIds.length ? await Tour.find({ _id: { $in: tourIds } }).select('name destination') : [];
  const tMap = Object.fromEntries(tours.map((t) => [String(t._id), t]));

  return list
    .map((r) => ({
      ...r,
      name: r.tourId === 'none' ? 'Unassigned income' : tMap[r.tourId]?.name || 'Deleted tour',
      destination: r.tourId === 'none' ? '' : tMap[r.tourId]?.destination || '',
      revenue: round2(r.revenue),
      received: round2(r.received),
    }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, limit);
}

/** Booking statistics by status (+ monthly booking counts for charts). */
export async function getBookingStats() {
  const [byStatus, byMonth, total] = await Promise.all([
    Booking.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Booking.aggregate([
      { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$travelDate' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
      { $limit: 12 },
    ]),
    Booking.countDocuments(),
  ]);
  return {
    total,
    byStatus: byStatus.map((r) => ({ status: r._id, count: r.count })),
    byMonth: byMonth.map((r) => ({ key: r._id, count: r.count })),
  };
}

/** Full dashboard payload. */
export async function getDashboard() {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const yearStart = new Date(now.getFullYear(), 0, 1);

  const [
    totals,
    monthTotals,
    yearTotals,
    series,
    tourTotals,
    receivables,
    payables,
    expenseBreakdown,
    revenueByTour,
    bookingStats,
    counts,
    upcomingTours,
  ] = await Promise.all([
    getCompanyTotals({}),
    getCompanyTotals({ from: monthStart }),
    getCompanyTotals({ from: yearStart }),
    getMonthlySeries({ months: 12 }),
    getAllTourFinancials(),
    getCustomerReceivables(),
    getSupplierPayables(),
    getExpenseBreakdown({}),
    getRevenueByTour({ limit: 8 }),
    getBookingStats(),
    Promise.all([
      Customer.countDocuments(),
      Tour.countDocuments({ status: 'upcoming' }),
      Tour.countDocuments({ status: 'ongoing' }),
      Tour.countDocuments({ status: 'completed' }),
      Tour.countDocuments({ status: 'cancelled' }),
      Booking.countDocuments(),
      Income.countDocuments(),
      Expense.countDocuments(),
    ]),
    Tour.find({ status: { $in: ['upcoming', 'ongoing'] } })
      .sort({ departureDate: 1 })
      .limit(8)
      .select('name destination departureDate returnDate status travellers colour color')
      .lean(),
  ]);

  const [customers, upcoming, ongoing, completed, cancelled, bookings, incomes, expenses] = counts;

  const tourProfitRows = tourTotals
    .map((t) => ({ id: t._id, name: t.name, destination: t.destination, status: t.status, ...t.financials }))
    .sort((a, b) => b.profit - a.profit);

  return {
    totals,
    month: monthTotals,
    year: yearTotals,
    series,
    receivables,
    payables,
    expenseBreakdown,
    revenueByTour,
    bookingStats,
    counts: {
      customers,
      upcoming,
      ongoing,
      completed,
      cancelled,
      bookings,
      incomes,
      expenses,
      tours: upcoming + ongoing + completed + cancelled,
    },
    upcomingTours,
    topTours: tourProfitRows.slice(0, 6),
    worstTours: tourProfitRows.filter((t) => t.profit < 0).slice(0, 5),
    tourCount: tourTotals.length,
  };
}
