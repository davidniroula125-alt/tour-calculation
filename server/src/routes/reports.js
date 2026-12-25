import { Router } from 'express';
import PDFDocument from 'pdfkit';
import ExcelJS from 'exceljs';
import Income, { INCOME_CATEGORIES } from '../models/Income.js';
import Expense, { EXPENSE_CATEGORIES } from '../models/Expense.js';
import Booking from '../models/Booking.js';
import Tour from '../models/Tour.js';
import Supplier from '../models/Supplier.js';
import Setting from '../models/Setting.js';
import { authenticate, authorize } from '../middleware/auth.js';
import {
  getCompanyTotals,
  getMonthlySeries,
  getExpenseBreakdown,
  getAllTourFinancials,
  getRevenueByTour,
  round2,
  dateMatch,
} from '../utils/calc.js';

const router = Router();
router.use(authenticate);

const catIncome = Object.fromEntries(INCOME_CATEGORIES.map((c) => [c.value, c.label]));
const catExpense = Object.fromEntries(EXPENSE_CATEGORIES.map((c) => [c.value, c.label]));
const methods = { cash: 'Cash', bank: 'Bank Transfer', esewa: 'eSewa', khalti: 'Khalti', fonepay: 'Fonepay', other: 'Other' };
const statuses = { paid: 'Paid', partial: 'Partial', pending: 'Pending' };

export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '-');
export const npr = (n) => `NPR ${round2(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

const money = (v) => round2(v || 0);

function rangeOf(query) {
  const { from, to } = query;
  return { from: from || null, to: to || null };
}

/* ------------------------------------------------------------------ builders */

async function buildIncomeReport(query) {
  const { from, to } = rangeOf(query);
  const filter = { ...dateMatch('date', from, to) };
  if (query.category) filter.category = query.category;
  if (query.method) filter.method = query.method;
  if (query.status) filter.status = query.status;
  if (query.tour) filter.tour = query.tour;

  const rows = await Income.find(filter)
    .populate('customer', 'name')
    .populate('tour', 'name')
    .sort({ date: 1 })
    .lean();

  const amount = money(rows.reduce((s, r) => s + r.amount, 0));
  const received = money(rows.reduce((s, r) => s + r.receivedAmount, 0));

  if (query.groupBy) {
    const grouped = groupRows(rows, query.groupBy, (r) => r.date, (acc, r) => {
      acc.amount += r.amount;
      acc.received += r.receivedAmount;
      acc.count += 1;
    });
    return {
      title: 'Income Report',
      subtitle: `Grouped by ${query.groupBy}${from || to ? ` · ${fmtDate(from)} – ${fmtDate(to)}` : ' · All time'}`,
      columns: [
        { key: 'period', label: 'Period' },
        { key: 'count', label: 'Records', align: 'right' },
        { key: 'amount', label: 'Billed (NPR)', align: 'right', money: true },
        { key: 'received', label: 'Received (NPR)', align: 'right', money: true },
      ],
      rows: grouped,
      summary: [
        { label: 'Total Records', value: String(rows.length) },
        { label: 'Total Income', value: npr(amount) },
        { label: 'Received', value: npr(received) },
        { label: 'Receivable', value: npr(amount - received) },
      ],
    };
  }

  return {
    title: 'Income Report',
    subtitle: `${fmtDate(from) || 'Start'} – ${fmtDate(to) || 'Today'}${query.category ? ` · ${catIncome[query.category]}` : ''}`,
    columns: [
      { key: 'date', label: 'Date' },
      { key: 'title', label: 'Income Title' },
      { key: 'category', label: 'Category' },
      { key: 'customer', label: 'Customer' },
      { key: 'tour', label: 'Tour' },
      { key: 'method', label: 'Method' },
      { key: 'amount', label: 'Amount', align: 'right', money: true },
      { key: 'received', label: 'Received', align: 'right', money: true },
      { key: 'status', label: 'Status' },
    ],
    rows: rows.map((r) => ({
      date: fmtDate(r.date),
      title: r.title,
      category: catIncome[r.category] || r.category,
      customer: r.customer?.name || '-',
      tour: r.tour?.name || '-',
      method: methods[r.method] || r.method,
      amount: money(r.amount),
      received: money(r.receivedAmount),
      status: statuses[r.status] || r.status,
    })),
    summary: [
      { label: 'Records', value: String(rows.length) },
      { label: 'Total Income', value: npr(amount) },
      { label: 'Received', value: npr(received) },
      { label: 'Receivable', value: npr(amount - received) },
    ],
  };
}

async function buildExpenseReport(query) {
  const { from, to } = rangeOf(query);
  const filter = { ...dateMatch('date', from, to) };
  if (query.category) filter.category = query.category;
  if (query.method) filter.method = query.method;
  if (query.tour) filter.tour = query.tour;
  if (query.supplier) filter.supplier = query.supplier;

  const rows = await Expense.find(filter)
    .populate('tour', 'name')
    .populate('supplier', 'name')
    .populate('staff', 'name')
    .sort({ date: 1 })
    .lean();

  const amount = money(rows.reduce((s, r) => s + r.amount, 0));
  const paid = money(rows.reduce((s, r) => s + r.paidAmount, 0));

  if (query.groupBy) {
    const grouped = groupRows(rows, query.groupBy, (r) => r.date, (acc, r) => {
      acc.amount += r.amount;
      acc.paid += r.paidAmount;
      acc.count += 1;
    });
    return {
      title: 'Expense Report',
      subtitle: `Grouped by ${query.groupBy}${from || to ? ` · ${fmtDate(from)} – ${fmtDate(to)}` : ' · All time'}`,
      columns: [
        { key: 'period', label: 'Period' },
        { key: 'count', label: 'Records', align: 'right' },
        { key: 'amount', label: 'Spent (NPR)', align: 'right', money: true },
        { key: 'paid', label: 'Paid (NPR)', align: 'right', money: true },
      ],
      rows: grouped,
      summary: [
        { label: 'Total Records', value: String(rows.length) },
        { label: 'Total Expenses', value: npr(amount) },
        { label: 'Paid', value: npr(paid) },
        { label: 'Payable', value: npr(amount - paid) },
      ],
    };
  }

  return {
    title: 'Expense Report',
    subtitle: `${fmtDate(from) || 'Start'} – ${fmtDate(to) || 'Today'}${query.category ? ` · ${catExpense[query.category]}` : ''}`,
    columns: [
      { key: 'date', label: 'Date' },
      { key: 'title', label: 'Expense Title' },
      { key: 'category', label: 'Category' },
      { key: 'tour', label: 'Tour' },
      { key: 'paidTo', label: 'Paid To' },
      { key: 'method', label: 'Method' },
      { key: 'amount', label: 'Amount', align: 'right', money: true },
      { key: 'paid', label: 'Paid', align: 'right', money: true },
      { key: 'status', label: 'Status' },
    ],
    rows: rows.map((r) => ({
      date: fmtDate(r.date),
      title: r.title,
      category: catExpense[r.category] || r.category,
      tour: r.tour?.name || '-',
      paidTo: r.paidTo || r.supplier?.name || r.staff?.name || '-',
      method: methods[r.method] || r.method,
      amount: money(r.amount),
      paid: money(r.paidAmount),
      status: statuses[r.status] || r.status,
    })),
    summary: [
      { label: 'Records', value: String(rows.length) },
      { label: 'Total Expenses', value: npr(amount) },
      { label: 'Paid', value: npr(paid) },
      { label: 'Payable', value: npr(amount - paid) },
    ],
  };
}

async function buildProfitLossReport(query) {
  const { from, to } = rangeOf(query);
  const [totals, series, breakdown, tours] = await Promise.all([
    getCompanyTotals({ from, to }),
    getMonthlySeries({ from, to, months: Number(query.months) || 12 }),
    getExpenseBreakdown({ from, to }),
    getAllTourFinancials(),
  ]);

  const rows = series.map((s) => ({
    period: s.label,
    income: money(s.income),
    expense: money(s.expense),
    profit: money(s.profit),
  }));

  return {
    title: 'Company Profit & Loss Statement',
    subtitle: `${fmtDate(from) || 'Inception'} – ${fmtDate(to) || 'Today'}`,
    columns: [
      { key: 'period', label: 'Month' },
      { key: 'income', label: 'Income', align: 'right', money: true },
      { key: 'expense', label: 'Expenses', align: 'right', money: true },
      { key: 'profit', label: 'Profit / (Loss)', align: 'right', money: true },
    ],
    rows,
    summary: [
      { label: 'Gross Income', value: npr(totals.grossIncome) },
      { label: 'Total Expenses', value: npr(totals.totalExpense) },
      { label: totals.isProfit ? 'Net Profit' : 'Net Loss', value: npr(Math.abs(totals.netProfit)) },
      { label: 'Profit Margin', value: `${totals.profitMargin}%` },
      { label: 'Money Received', value: npr(totals.received) },
      { label: 'Money Receivable', value: npr(totals.receivable) },
      { label: 'Money Paid', value: npr(totals.paid) },
      { label: 'Money Payable', value: npr(totals.payable) },
    ],
    extra: { totals, series, breakdown, tours },
  };
}

async function buildTourProfitReport(query) {
  const { from, to } = rangeOf(query);
  let tours = await getAllTourFinancials();
  if (from) tours = tours.filter((t) => new Date(t.departureDate) >= new Date(from));
  if (to) tours = tours.filter((t) => new Date(t.departureDate) <= new Date(to));
  if (query.status) tours = tours.filter((t) => t.status === query.status);

  const totalRevenue = money(tours.reduce((s, t) => s + t.financials.revenue, 0));
  const totalExpense = money(tours.reduce((s, t) => s + t.financials.expense, 0));
  const totalProfit = money(totalRevenue - totalExpense);

  return {
    title: 'Tour-wise Profit Report',
    subtitle: `${fmtDate(from) || 'All tours'} – ${fmtDate(to) || 'Today'} · ${tours.length} tour(s)`,
    columns: [
      { key: 'name', label: 'Tour' },
      { key: 'destination', label: 'Destination' },
      { key: 'status', label: 'Status' },
      { key: 'departure', label: 'Departure' },
      { key: 'revenue', label: 'Revenue', align: 'right', money: true },
      { key: 'expense', label: 'Expenses', align: 'right', money: true },
      { key: 'profit', label: 'Profit / (Loss)', align: 'right', money: true },
      { key: 'margin', label: 'Margin %', align: 'right' },
    ],
    rows: tours.map((t) => ({
      name: t.name,
      destination: t.destination,
      status: t.status,
      departure: fmtDate(t.departureDate),
      revenue: money(t.financials.revenue),
      expense: money(t.financials.expense),
      profit: money(t.financials.profit),
      margin: `${t.financials.margin}%`,
    })),
    summary: [
      { label: 'Tours', value: String(tours.length) },
      { label: 'Total Revenue', value: npr(totalRevenue) },
      { label: 'Total Expenses', value: npr(totalExpense) },
      { label: totalProfit >= 0 ? 'Net Profit' : 'Net Loss', value: npr(Math.abs(totalProfit)) },
    ],
  };
}

async function buildCustomerPaymentsReport(query) {
  const { from, to } = rangeOf(query);
  const filter = { status: { $ne: 'cancelled' }, ...(from || to ? { travelDate: dateMatch('travelDate', from, to).travelDate } : {}) };

  const bookings = await Booking.aggregate([
    { $match: filter },
    { $lookup: { from: 'incomes', localField: '_id', foreignField: 'booking', as: 'inc' } },
    { $addFields: { paid: { $sum: '$inc.receivedAmount' }, due: { $max: [0, { $subtract: ['$packagePrice', { $sum: '$inc.receivedAmount' }] }] } } },
    { $lookup: { from: 'customers', localField: 'customer', foreignField: '_id', as: 'cust' } },
    { $lookup: { from: 'tours', localField: 'tour', foreignField: '_id', as: 'tour' } },
    { $unwind: { path: '$cust', preserveNullAndEmptyArrays: true } },
    { $unwind: { path: '$tour', preserveNullAndEmptyArrays: true } },
    { $sort: { travelDate: -1 } },
  ]);

  const pkg = money(bookings.reduce((s, b) => s + b.packagePrice, 0));
  const paid = money(bookings.reduce((s, b) => s + b.paid, 0));
  const due = money(bookings.reduce((s, b) => s + b.due, 0));

  return {
    title: 'Customer Payment Report',
    subtitle: `${fmtDate(from) || 'All time'} – ${fmtDate(to) || 'Today'} · ${bookings.length} booking(s)`,
    columns: [
      { key: 'bookingId', label: 'Booking ID' },
      { key: 'customer', label: 'Customer' },
      { key: 'phone', label: 'Phone' },
      { key: 'tour', label: 'Tour' },
      { key: 'travelDate', label: 'Travel Date' },
      { key: 'package', label: 'Package Price', align: 'right', money: true },
      { key: 'paid', label: 'Paid', align: 'right', money: true },
      { key: 'due', label: 'Due', align: 'right', money: true },
      { key: 'status', label: 'Payment Status' },
    ],
    rows: bookings.map((b) => ({
      bookingId: b.bookingId,
      customer: b.cust?.name || '-',
      phone: b.cust?.phone || '-',
      tour: b.tour?.name || b.destination || '-',
      travelDate: fmtDate(b.travelDate),
      package: money(b.packagePrice),
      paid: money(b.paid),
      due: money(b.due),
      status: b.due <= 0 ? 'Paid' : b.paid > 0 ? 'Partial' : 'Pending',
    })),
    summary: [
      { label: 'Bookings', value: String(bookings.length) },
      { label: 'Package Value', value: npr(pkg) },
      { label: 'Received', value: npr(paid) },
      { label: 'Outstanding', value: npr(due) },
    ],
  };
}

async function buildSupplierPaymentsReport(query) {
  const { from, to } = rangeOf(query);
  const filter = { ...dateMatch('date', from, to) };

  const rows = await Expense.aggregate([
    { $match: filter },
    {
      $group: {
        _id: '$supplier',
        billed: { $sum: '$amount' },
        paid: { $sum: '$paidAmount' },
        count: { $sum: 1 },
        lastDate: { $max: '$date' },
      },
    },
    { $lookup: { from: 'suppliers', localField: '_id', foreignField: '_id', as: 'supplier' } },
    { $unwind: { path: '$supplier', preserveNullAndEmptyArrays: true } },
    { $sort: { billed: -1 } },
  ]);

  const billed = money(rows.reduce((s, r) => s + r.billed, 0));
  const paid = money(rows.reduce((s, r) => s + r.paid, 0));

  return {
    title: 'Supplier Payment Report',
    subtitle: `${fmtDate(from) || 'All time'} – ${fmtDate(to) || 'Today'}`,
    columns: [
      { key: 'name', label: 'Supplier' },
      { key: 'type', label: 'Type' },
      { key: 'phone', label: 'Phone' },
      { key: 'bills', label: 'Bills', align: 'right' },
      { key: 'billed', label: 'Total Billed', align: 'right', money: true },
      { key: 'paid', label: 'Total Paid', align: 'right', money: true },
      { key: 'outstanding', label: 'Outstanding', align: 'right', money: true },
      { key: 'lastDate', label: 'Last Payment' },
    ],
    rows: rows.map((r) => ({
      name: r.supplier?.name || 'Unassigned expenses',
      type: r.supplier?.type || '-',
      phone: r.supplier?.phone || '-',
      bills: r.count,
      billed: money(r.billed),
      paid: money(r.paid),
      outstanding: money(Math.max(0, r.billed - r.paid)),
      lastDate: fmtDate(r.lastDate),
    })),
    summary: [
      { label: 'Suppliers', value: String(rows.length) },
      { label: 'Total Billed', value: npr(billed) },
      { label: 'Total Paid', value: npr(paid) },
      { label: 'Outstanding', value: npr(billed - paid) },
    ],
  };
}

async function buildRevenueByTourReport(query) {
  const { from, to } = rangeOf(query);
  const rows = await getRevenueByTour({ from, to, limit: 500 });
  const total = money(rows.reduce((s, r) => s + r.revenue, 0));
  return {
    title: 'Revenue by Tour / Destination',
    subtitle: `${fmtDate(from) || 'All time'} – ${fmtDate(to) || 'Today'}`,
    columns: [
      { key: 'name', label: 'Tour' },
      { key: 'destination', label: 'Destination' },
      { key: 'bookings', label: 'Bookings', align: 'right' },
      { key: 'revenue', label: 'Revenue', align: 'right', money: true },
    ],
    rows: rows.map((r) => ({ name: r.name, destination: r.destination || '-', bookings: r.bookings || 0, revenue: money(r.revenue) })),
    summary: [
      { label: 'Tours', value: String(rows.length) },
      { label: 'Total Revenue', value: npr(total) },
    ],
  };
}

function groupRows(rows, groupBy, dateGetter, accumulate) {
  const map = new Map();
  for (const r of rows) {
    const d = new Date(dateGetter(r));
    if (Number.isNaN(d.getTime())) continue;
    let key;
    let label;
    if (groupBy === 'day') {
      key = d.toISOString().slice(0, 10);
      label = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    } else if (groupBy === 'year') {
      key = String(d.getFullYear());
      label = String(d.getFullYear());
    } else {
      key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      label = d.toLocaleString('en-US', { month: 'long', year: 'numeric' });
    }
    if (!map.has(key)) map.set(key, { period: label, count: 0, amount: 0, received: 0, paid: 0 });
    accumulate(map.get(key), r);
  }
  return [...map.values()]
    .sort((a, b) => (a.period > b.period ? 1 : -1))
    .map((r) => ({ ...r, amount: money(r.amount), received: money(r.received), paid: money(r.paid) }));
}

const REPORT_TYPES = {
  income: buildIncomeReport,
  expenses: buildExpenseReport,
  'profit-loss': buildProfitLossReport,
  'tour-profit': buildTourProfitReport,
  'customer-payments': buildCustomerPaymentsReport,
  'supplier-payments': buildSupplierPaymentsReport,
  'revenue-by-tour': buildRevenueByTourReport,
};

router.get('/', (req, res) => {
  res.json({
    success: true,
    data: Object.keys(REPORT_TYPES).map((k) => ({ id: k, label: k.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ') })),
  });
});

router.get('/:type', authorize('reports'), async (req, res, next) => {
  try {
    const builder = REPORT_TYPES[req.params.type];
    if (!builder) return res.status(404).json({ success: false, message: `Unknown report type: ${req.params.type}` });

    const report = await builder(req.query);
    const company = await Setting.getCompany();
    const meta = { generatedAt: new Date(), generatedBy: req.user.name, company: company.toObject() };

    const format = (req.query.format || 'json').toLowerCase();

    if (format === 'csv') {
      const csv = reportToCSV(report);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${req.params.type}-${Date.now()}.csv"`);
      return res.send('\uFEFF' + csv);
    }

    if (format === 'excel' || format === 'xlsx') {
      const buffer = await reportToExcel(report, meta);
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${req.params.type}-${Date.now()}.xlsx"`);
      return res.send(buffer);
    }

    if (format === 'pdf') {
      const buffer = await reportToPDF(report, meta);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${req.params.type}-${Date.now()}.pdf"`);
      return res.send(buffer);
    }

    res.json({ success: true, data: report, meta });
  } catch (err) {
    next(err);
  }
});

/* ------------------------------------------------------------------ exporters */

function cellValue(row, col) {
  const v = row[col.key];
  if (v === null || v === undefined) return '';
  if (col.money && typeof v === 'number') return round2(v).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  return String(v);
}

function reportToCSV(report) {
  const escape = (s) => `"${String(s).replace(/"/g, '""')}"`;
  const header = report.columns.map((c) => escape(c.label)).join(',');
  const lines = report.rows.map((r) => report.columns.map((c) => escape(cellValue(r, c))).join(','));
  const summary = ['', '"Summary"'].concat(report.summary.map((s) => `${escape(s.label)},${escape(s.value)}`));
  return [header, ...lines, ...summary].join('\r\n');
}

async function reportToExcel(report, meta) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Adventure Hunt Nepal ERP';
  const ws = wb.addWorksheet(report.title.slice(0, 31));

  const cols = Math.max(report.columns.length, 4);
  ws.mergeCells(1, 1, 1, cols);
  ws.mergeCells(2, 1, 2, cols);
  ws.mergeCells(3, 1, 3, cols);
  ws.getCell('A1').value = report.title;
  ws.getCell('A1').font = { bold: true, size: 16, color: { argb: 'FF0F766E' } };
  ws.getCell('A2').value = report.subtitle || '';
  ws.getCell('A2').font = { size: 10, italic: true };
  ws.getCell('A3').value = `${meta.company.companyName} · Generated ${new Date().toLocaleString('en-GB')} by ${meta.generatedBy}`;
  ws.getCell('A3').font = { size: 9, color: { argb: 'FF64748B' } };

  const headerRow = ws.addRow(report.columns.map((c) => c.label));
  headerRow.eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F766E' } };
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.alignment = { vertical: 'middle' };
  });

  report.rows.forEach((r) => {
    const row = ws.addRow(report.columns.map((c) => (c.money ? round2(r[c.key] || 0) : r[c.key])));
    row.eachCell((cell, colNumber) => {
      const col = report.columns[colNumber - 1];
      if (col?.money) cell.numFmt = '#,##0.00';
      if (col?.align === 'right') cell.alignment = { horizontal: 'right' };
    });
  });

  ws.addRow([]);
  const sumHeader = ws.addRow(['Summary']);
  sumHeader.getCell(1).font = { bold: true };
  report.summary.forEach((s) => ws.addRow([s.label, s.value]));

  report.columns.forEach((c, i) => {
    const max = Math.max(c.label.length, ...report.rows.map((r) => cellValue(r, c).length), 8);
    ws.getColumn(i + 1).width = Math.min(40, max + 3);
  });

  ws.views = [{ state: 'frozen', ySplit: 4 }];
  return Buffer.from(await wb.xlsx.writeBuffer());
}

async function reportToPDF(report, meta) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 40, size: 'A4', layout: report.columns.length > 6 ? 'landscape' : 'portrait' });
      const chunks = [];
      doc.on('data', (c) => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const pageWidth = doc.page.width - 80;

      doc.rect(0, 0, doc.page.width, 78).fill('#0f766e');
      doc.fill('#ffffff').font('Helvetica-Bold').fontSize(18).text(meta.company.companyName, 40, 22);
      doc.font('Helvetica').fontSize(9).fill('#ccfbf1').text(`${meta.company.tagline} · ${meta.company.address}`, 40, 46);
      doc.fill('#ffffff').font('Helvetica-Bold').fontSize(13).text(report.title, 40, 96);
      doc.fill('#475569').font('Helvetica').fontSize(9).text(report.subtitle || '', 40, 114);
      doc.fill('#64748B').fontSize(8).text(`Generated ${new Date().toLocaleString('en-GB')} by ${meta.generatedBy}`, 40, 126);

      // summary box
      let y = 146;
      const boxW = pageWidth;
      doc.roundedRect(40, y, boxW, 34, 6).fill('#f0fdfa');
      const cellW = boxW / report.summary.length;
      report.summary.forEach((s, i) => {
        const x = 40 + i * cellW + 10;
        doc.fill('#64748B').font('Helvetica').fontSize(7.5).text(s.label, x, y + 7, { width: cellW - 14 });
        doc.fill('#0f766e').font('Helvetica-Bold').fontSize(10).text(s.value, x, y + 18, { width: cellW - 14 });
      });
      y += 48;

      // table header
      const widths = computeColumnWidths(report, pageWidth);
      const drawHeader = () => {
        doc.rect(40, y, pageWidth, 18).fill('#0f766e');
        let x = 40;
        report.columns.forEach((c, i) => {
          doc.fill('#ffffff').font('Helvetica-Bold').fontSize(7.5);
          const opts = { width: widths[i] - 8, align: c.align === 'right' ? 'right' : 'left' };
          doc.text(c.label, x + 4, y + 5.5, opts);
          x += widths[i];
        });
        y += 18;
      };
      drawHeader();

      report.rows.forEach((r, idx) => {
        if (y > doc.page.height - 60) {
          doc.addPage();
          y = 50;
          drawHeader();
        }
        if (idx % 2 === 0) doc.rect(40, y, pageWidth, 15).fill('#f8fafc');
        let x = 40;
        report.columns.forEach((c, i) => {
          doc.fill('#1e293b').font('Helvetica').fontSize(7.5);
          doc.text(cellValue(r, c), x + 4, y + 4.5, { width: widths[i] - 8, align: c.align === 'right' ? 'right' : 'left', ellipsis: true, height: 12 });
          x += widths[i];
        });
        y += 15;
      });

      doc.moveDown(0.5);
      doc.fill('#0f766e').font('Helvetica-Bold').fontSize(8).text('End of report', 40, Math.min(y + 16, doc.page.height - 50));
      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

function computeColumnWidths(report, totalWidth) {
  const weights = report.columns.map((c) => {
    const maxLen = Math.max(c.label.length, ...report.rows.slice(0, 50).map((r) => cellValue(r, c).length), 6);
    return Math.min(Math.max(maxLen, 8), 34);
  });
  const sum = weights.reduce((a, b) => a + b, 0);
  return weights.map((w) => (w / sum) * totalWidth);
}

export default router;
