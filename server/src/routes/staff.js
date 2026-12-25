import { Router } from 'express';
import Staff from '../models/Staff.js';
import Expense from '../models/Expense.js';
import Tour from '../models/Tour.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { logAction, pickChanges } from '../middleware/audit.js';
import { round2 } from '../utils/calc.js';

const router = Router();
router.use(authenticate);

router.get('/', authorize('staff'), async (req, res, next) => {
  try {
    const { search, active } = req.query;
    const filter = {};
    if (active === 'true') filter.active = true;
    if (active === 'false') filter.active = false;
    if (search) filter.$or = [{ name: { $regex: search, $options: 'i' } }, { position: { $regex: search, $options: 'i' } }, { phone: { $regex: search, $options: 'i' } }];

    const staff = await Staff.find(filter).sort({ name: 1 }).lean();

    const paymentAgg = await Expense.aggregate([
      { $match: { staff: { $in: staff.map((s) => s._id) } } },
      {
        $group: {
          _id: '$staff',
          total: { $sum: '$amount' },
          paid: { $sum: '$paidAmount' },
          count: { $sum: 1 },
          lastDate: { $max: '$date' },
          tours: { $addToSet: '$tour' },
        },
      },
    ]);
    const map = Object.fromEntries(paymentAgg.map((r) => [String(r._id), r]));

    const data = staff.map((s) => {
      const p = map[s._id] || { total: 0, paid: 0, count: 0, lastDate: null, tours: [] };
      return {
        ...s,
        totalPaid: round2(p.paid),
        totalSalaryExpense: round2(p.total),
        paymentCount: p.count,
        lastPayment: p.lastDate,
        assignedTours: (p.tours || []).filter(Boolean).length,
      };
    });

    const summary = {
      count: data.length,
      monthlySalary: round2(data.filter((s) => s.active).reduce((acc, s) => acc + (s.salary || 0), 0)),
      totalPaid: round2(data.reduce((acc, s) => acc + s.totalPaid, 0)),
    };

    res.json({ success: true, data, summary });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', authorize('staff'), async (req, res, next) => {
  try {
    const member = await Staff.findById(req.params.id).lean();
    if (!member) return res.status(404).json({ success: false, message: 'Staff member not found' });

    const payments = await Expense.find({ staff: member._id }).populate('tour', 'name destination').sort({ date: -1 }).lean();
    const totalPaid = round2(payments.reduce((s, p) => s + p.paidAmount, 0));

    res.json({ success: true, data: { ...member, payments, summary: { totalPaid, count: payments.length, salary: member.salary || 0 } } });
  } catch (err) {
    next(err);
  }
});

router.post('/', authorize('staff'), async (req, res, next) => {
  try {
    const { name, position, phone } = req.body || {};
    if (!name?.trim()) return res.status(400).json({ success: false, message: 'Staff name is required' });
    if (!position?.trim()) return res.status(400).json({ success: false, message: 'Position is required' });
    if (!phone?.trim()) return res.status(400).json({ success: false, message: 'Phone number is required' });

    const doc = await Staff.create({ ...req.body, createdBy: req.user._id });
    await logAction(req, 'create', 'staff', doc._id, `Added staff ${doc.name} (${doc.position})`);
    res.status(201).json({ success: true, data: doc });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', authorize('staff'), async (req, res, next) => {
  try {
    const doc = await Staff.findById(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: 'Staff member not found' });

    const before = doc.toObject();
    const fields = ['name', 'position', 'phone', 'email', 'salary', 'address', 'joinDate', 'active', 'notes'];
    for (const f of fields) if (req.body[f] !== undefined) doc[f] = req.body[f];
    if (!doc.name?.trim() || !doc.position?.trim()) {
      return res.status(400).json({ success: false, message: 'Name and position are required' });
    }
    await doc.save();
    await logAction(req, 'update', 'staff', doc._id, `Updated staff ${doc.name}`, pickChanges(before, req.body, fields));
    res.json({ success: true, data: doc });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authorize('staff'), async (req, res, next) => {
  try {
    const doc = await Staff.findById(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: 'Staff member not found' });

    const count = await Expense.countDocuments({ staff: doc._id });
    if (count > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete ${doc.name}: ${count} payment record(s) are linked to them.`,
      });
    }
    await Staff.deleteOne({ _id: doc._id });
    await logAction(req, 'delete', 'staff', doc._id, `Deleted staff ${doc.name}`);
    res.json({ success: true, message: 'Staff member deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
