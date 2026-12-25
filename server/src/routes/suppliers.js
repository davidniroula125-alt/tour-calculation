import { Router } from 'express';
import Supplier, { SUPPLIER_TYPES } from '../models/Supplier.js';
import Expense from '../models/Expense.js';
import Tour from '../models/Tour.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { logAction, pickChanges } from '../middleware/audit.js';
import { round2 } from '../utils/calc.js';

const router = Router();
router.use(authenticate);

router.get('/meta', (req, res) => res.json({ success: true, data: { types: SUPPLIER_TYPES } }));

router.get('/', authorize('suppliers'), async (req, res, next) => {
  try {
    const { search, type } = req.query;
    const filter = {};
    if (type) filter.type = type;
    if (search) filter.$or = [{ name: { $regex: search, $options: 'i' } }, { phone: { $regex: search, $options: 'i' } }, { contactPerson: { $regex: search, $options: 'i' } }];

    const suppliers = await Supplier.find(filter).sort({ name: 1 }).lean();

    const [expenseAgg, tourIds] = await Promise.all([
      Expense.aggregate([
        { $match: { supplier: { $in: suppliers.map((s) => s._id) } } },
        {
          $group: {
            _id: '$supplier',
            total: { $sum: '$amount' },
            paid: { $sum: '$paidAmount' },
            count: { $sum: 1 },
            lastDate: { $max: '$date' },
            tours: { $addToSet: '$tour' },
          },
        },
      ]),
      Promise.resolve(null),
    ]);
    void tourIds;

    const map = Object.fromEntries(expenseAgg.map((r) => [String(r._id), r]));
    const data = suppliers.map((s) => {
      const e = map[s._id] || { total: 0, paid: 0, count: 0, lastDate: null, tours: [] };
      const opening = s.openingBalance || 0;
      const total = round2(e.total + Math.max(0, opening));
      const paid = round2(e.paid + Math.max(0, opening));
      return {
        ...s,
        totalBilled: round2(e.total),
        totalPaid: round2(e.paid),
        outstanding: round2(Math.max(0, total - paid)),
        expenseCount: e.count,
        lastTransaction: e.lastDate,
        tourCount: (e.tours || []).filter(Boolean).length,
      };
    });

    const totals = data.reduce(
      (acc, s) => {
        acc.billed += s.totalBilled;
        acc.paid += s.totalPaid;
        acc.outstanding += s.outstanding;
        return acc;
      },
      { billed: 0, paid: 0, outstanding: 0 }
    );

    res.json({
      success: true,
      data,
      summary: { count: data.length, billed: round2(totals.billed), paid: round2(totals.paid), outstanding: round2(totals.outstanding) },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', authorize('suppliers'), async (req, res, next) => {
  try {
    const supplier = await Supplier.findById(req.params.id).lean();
    if (!supplier) return res.status(404).json({ success: false, message: 'Supplier not found' });

    const expenses = await Expense.find({ supplier: supplier._id })
      .populate('tour', 'name destination')
      .sort({ date: -1 })
      .lean();

    const total = round2(expenses.reduce((s, e) => s + e.amount, 0));
    const paid = round2(expenses.reduce((s, e) => s + e.paidAmount, 0));

    res.json({
      success: true,
      data: {
        ...supplier,
        expenses,
        summary: { total, paid, outstanding: round2(total - paid), count: expenses.length },
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', authorize('suppliers'), async (req, res, next) => {
  try {
    const { name, phone } = req.body || {};
    if (!name?.trim()) return res.status(400).json({ success: false, message: 'Supplier name is required' });
    if (!phone?.trim()) return res.status(400).json({ success: false, message: 'Phone number is required' });

    const doc = await Supplier.create({ ...req.body, createdBy: req.user._id });
    await logAction(req, 'create', 'supplier', doc._id, `Added supplier ${doc.name}`);
    res.status(201).json({ success: true, data: doc });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', authorize('suppliers'), async (req, res, next) => {
  try {
    const doc = await Supplier.findById(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: 'Supplier not found' });

    const before = doc.toObject();
    const fields = ['name', 'type', 'contactPerson', 'phone', 'email', 'address', 'notes', 'openingBalance'];
    for (const f of fields) if (req.body[f] !== undefined) doc[f] = req.body[f];
    if (!doc.name?.trim() || !doc.phone?.trim()) {
      return res.status(400).json({ success: false, message: 'Name and phone are required' });
    }
    await doc.save();
    await logAction(req, 'update', 'supplier', doc._id, `Updated supplier ${doc.name}`, pickChanges(before, req.body, fields));
    res.json({ success: true, data: doc });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authorize('suppliers'), async (req, res, next) => {
  try {
    const doc = await Supplier.findById(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: 'Supplier not found' });

    const count = await Expense.countDocuments({ supplier: doc._id });
    if (count > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete ${doc.name}: ${count} expense record(s) are linked to it. Financial history must be preserved.`,
      });
    }
    await Supplier.deleteOne({ _id: doc._id });
    await logAction(req, 'delete', 'supplier', doc._id, `Deleted supplier ${doc.name}`);
    res.json({ success: true, message: 'Supplier deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
