import { Router } from 'express';
import Expense, { EXPENSE_CATEGORIES } from '../models/Expense.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { logAction, pickChanges } from '../middleware/audit.js';
import { dateMatch, round2, getExpenseBreakdown, getMonthlySeries } from '../utils/calc.js';

const router = Router();
router.use(authenticate);

const METHODS = ['cash', 'bank', 'esewa', 'khalti', 'fonepay', 'other'];

router.get('/meta', (req, res) => {
  res.json({ success: true, data: { categories: EXPENSE_CATEGORIES, methods: METHODS } });
});

router.get('/', authorize('expenses'), async (req, res, next) => {
  try {
    const { search, category, method, status, tour, supplier, staff, from, to, month, year, sort = '-date', limit = 500 } = req.query;
    const filter = {};

    if (from || to) Object.assign(filter, dateMatch('date', from, to));
    if (month && year) {
      const m = Number(month) - 1;
      const y = Number(year);
      filter.date = { $gte: new Date(y, m, 1), $lte: new Date(y, m + 1, 0, 23, 59, 59, 999) };
    } else if (month && !year) {
      const now = new Date();
      const m = Number(month) - 1;
      filter.date = { $gte: new Date(now.getFullYear(), m, 1), $lte: new Date(now.getFullYear(), m + 1, 0, 23, 59, 59, 999) };
    } else if (year && !month) {
      const y = Number(year);
      filter.date = { $gte: new Date(y, 0, 1), $lte: new Date(y, 11, 31, 23, 59, 59, 999) };
    }

    if (category) filter.category = category;
    if (method) filter.method = method;
    if (status) filter.status = status;
    if (tour) filter.tour = tour;
    if (supplier) filter.supplier = supplier;
    if (staff) filter.staff = staff;
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { paidTo: { $regex: search, $options: 'i' } },
        { notes: { $regex: search, $options: 'i' } },
      ];
    }

    const rows = await Expense.find(filter)
      .populate('tour', 'name destination')
      .populate('supplier', 'name type')
      .populate('staff', 'name position')
      .sort(sort)
      .limit(Number(limit) || 500)
      .lean();

    const total = round2(rows.reduce((s, r) => s + r.amount, 0));
    const paid = round2(rows.reduce((s, r) => s + r.paidAmount, 0));
    const breakdown = await getExpenseBreakdown({ from: filter.date?.$gte, to: filter.date?.$lte });

    res.json({
      success: true,
      data: rows,
      summary: { count: rows.length, amount: total, paid, payable: round2(total - paid), breakdown },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/chart', authorize('expenses'), async (req, res, next) => {
  try {
    const [series, breakdown] = await Promise.all([
      getMonthlySeries({ months: Number(req.query.months) || 12 }),
      getExpenseBreakdown({}),
    ]);
    res.json({ success: true, data: { series, breakdown } });
  } catch (err) {
    next(err);
  }
});

router.post('/', authorize('expenses'), async (req, res, next) => {
  try {
    const { title, category, amount, paidAmount, date } = req.body || {};
    if (!title?.trim()) return res.status(400).json({ success: false, message: 'Expense title is required' });
    if (!category) return res.status(400).json({ success: false, message: 'Expense category is required' });
    if (amount === undefined || Number(amount) < 0) return res.status(400).json({ success: false, message: 'A valid amount is required' });
    if (Number(amount) === 0) return res.status(400).json({ success: false, message: 'Expense amount must be greater than zero' });
    if (!date || Number.isNaN(new Date(date).getTime())) return res.status(400).json({ success: false, message: 'Expense date is required' });

    const paid = Math.min(Number(paidAmount ?? amount) || 0, Number(amount));

    const doc = await Expense.create({
      ...req.body,
      amount: Number(amount),
      paidAmount: paid,
      date: new Date(date),
      createdBy: req.user._id,
    });

    await logAction(req, 'create', 'expense', doc._id, `Recorded expense "${doc.title}" NPR ${round2(doc.amount)}`);
    const data = await Expense.findById(doc._id)
      .populate('tour', 'name')
      .populate('supplier', 'name')
      .populate('staff', 'name');
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', authorize('expenses'), async (req, res, next) => {
  try {
    const doc = await Expense.findById(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: 'Expense record not found' });

    const before = doc.toObject();
    const fields = ['title', 'category', 'tour', 'supplier', 'staff', 'amount', 'paidAmount', 'date', 'paidTo', 'method', 'notes', 'billPath'];
    for (const f of fields) if (req.body[f] !== undefined) doc[f] = req.body[f];

    if (doc.amount < 0) return res.status(400).json({ success: false, message: 'Amount cannot be negative' });
    if (doc.paidAmount > doc.amount) doc.paidAmount = doc.amount;
    if (req.body.date) doc.date = new Date(req.body.date);

    await doc.save();
    await logAction(req, 'update', 'expense', doc._id, `Updated expense "${doc.title}"`, pickChanges(before, req.body, fields));

    const data = await Expense.findById(doc._id)
      .populate('tour', 'name')
      .populate('supplier', 'name')
      .populate('staff', 'name');
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authorize('expenses'), async (req, res, next) => {
  try {
    const doc = await Expense.findById(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: 'Expense record not found' });

    await Expense.deleteOne({ _id: doc._id });
    await logAction(req, 'delete', 'expense', doc._id, `Deleted expense "${doc.title}" NPR ${round2(doc.amount)}`);
    res.json({ success: true, message: 'Expense deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
