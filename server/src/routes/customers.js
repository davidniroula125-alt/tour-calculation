import { Router } from 'express';
import Customer from '../models/Customer.js';
import Booking from '../models/Booking.js';
import Income from '../models/Income.js';
import Tour from '../models/Tour.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { logAction, pickChanges } from '../middleware/audit.js';
import { round2 } from '../utils/calc.js';

const router = Router();
router.use(authenticate);

router.get('/', authorize('customers'), async (req, res, next) => {
  try {
    const { search, sort = '-createdAt' } = req.query;
    const filter = {};
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { phone: { $regex: search.replace(/[^\d+]/g, '') , $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { address: { $regex: search, $options: 'i' } },
      ];
    }

    const customers = await Customer.find(filter).sort(sort).limit(500).lean();

    const [bookingAgg, incomeAgg] = await Promise.all([
      Booking.aggregate([
        { $match: { customer: { $in: customers.map((c) => c._id) }, status: { $ne: 'cancelled' } } },
        { $lookup: { from: 'incomes', localField: '_id', foreignField: 'booking', as: 'inc' } },
        { $addFields: { paid: { $sum: '$inc.receivedAmount' }, due: { $max: [0, { $subtract: ['$packagePrice', { $sum: '$inc.receivedAmount' }] }] } } },
        { $group: { _id: '$customer', bookings: { $sum: 1 }, spent: { $sum: '$packagePrice' }, paid: { $sum: '$paid' }, due: { $sum: '$due' } } },
      ]),
      Income.aggregate([
        { $match: { customer: { $in: customers.map((c) => c._id) } } },
        { $group: { _id: '$customer', total: { $sum: '$amount' }, received: { $sum: '$receivedAmount' } } },
      ]),
    ]);

    const bMap = Object.fromEntries(bookingAgg.map((r) => [String(r._id), r]));
    const iMap = Object.fromEntries(incomeAgg.map((r) => [String(r._id), r]));

    const data = customers.map((c) => {
      const b = bMap[c._id] || { bookings: 0, spent: 0, paid: 0, due: 0 };
      const i = iMap[c._id] || { total: 0, received: 0 };
      return {
        ...c,
        bookingCount: b.bookings || 0,
        totalBooked: round2(b.spent || 0),
        totalPaid: round2(i.received || 0),
        outstanding: round2(b.due || 0),
        otherIncome: round2((i.total || 0) - (b.spent || 0)),
      };
    });

    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', authorize('customers'), async (req, res, next) => {
  try {
    const customer = await Customer.findById(req.params.id).lean();
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });

    const [bookings, incomes] = await Promise.all([
      Booking.find({ customer: customer._id }).populate('tour', 'name destination departureDate status').sort({ travelDate: -1 }).lean(),
      Income.find({ customer: customer._id }).populate('tour', 'name').populate('booking', 'bookingId').sort({ date: -1 }).lean(),
    ]);

    const paidByBooking = {};
    for (const inc of incomes) {
      if (inc.booking) paidByBooking[String(inc.booking._id)] = round2((paidByBooking[String(inc.booking._id)] || 0) + (inc.receivedAmount || 0));
    }

    const bookingRows = bookings.map((b) => {
      const paid = paidByBooking[String(b._id)] || 0;
      return { ...b, paid, due: round2(Math.max(0, b.packagePrice - paid)), paymentStatus: paid <= 0 ? 'pending' : paid >= b.packagePrice ? 'paid' : 'partial' };
    });

    const activeBookings = bookingRows.filter((b) => b.status !== 'cancelled');
    const totalBooked = round2(activeBookings.reduce((s, b) => s + b.packagePrice, 0));
    const totalPaid = round2(incomes.reduce((s, i) => s + (i.receivedAmount || 0), 0));
    const outstanding = round2(activeBookings.reduce((s, b) => s + b.due, 0));

    res.json({
      success: true,
      data: {
        ...customer,
        bookings: bookingRows,
        incomes,
        summary: {
          bookingCount: activeBookings.length,
          totalBooked,
          totalPaid,
          outstanding,
          totalIncomeRecords: incomes.length,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', authorize('customers'), async (req, res, next) => {
  try {
    const { name, phone } = req.body || {};
    if (!name?.trim()) return res.status(400).json({ success: false, message: 'Customer name is required' });
    if (!phone?.trim()) return res.status(400).json({ success: false, message: 'Phone number is required' });

    if (phone) {
      const dup = await Customer.findOne({ phone: phone.trim() });
      if (dup) return res.status(400).json({ success: false, message: `A customer with phone ${phone} already exists (${dup.name})` });
    }

    const customer = await Customer.create({ ...req.body, createdBy: req.user._id });
    await logAction(req, 'create', 'customer', customer._id, `Added customer ${customer.name}`);
    res.status(201).json({ success: true, data: customer });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', authorize('customers'), async (req, res, next) => {
  try {
    const before = await Customer.findById(req.params.id);
    if (!before) return res.status(404).json({ success: false, message: 'Customer not found' });

    if (req.body.phone && req.body.phone !== before.phone) {
      const dup = await Customer.findOne({ phone: req.body.phone, _id: { $ne: before._id } });
      if (dup) return res.status(400).json({ success: false, message: `Phone number already used by ${dup.name}` });
    }

    const fields = ['name', 'phone', 'email', 'address', 'nationality', 'notes'];
    for (const f of fields) if (req.body[f] !== undefined) before[f] = req.body[f];
    if (!before.name?.trim() || !before.phone?.trim()) {
      return res.status(400).json({ success: false, message: 'Name and phone are required' });
    }
    await before.save();

    await logAction(req, 'update', 'customer', before._id, `Updated customer ${before.name}`, pickChanges(before.toObject(), req.body, fields));
    res.json({ success: true, data: before });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authorize('customers'), async (req, res, next) => {
  try {
    const customer = await Customer.findById(req.params.id);
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });

    const [bookings, incomes] = await Promise.all([
      Booking.countDocuments({ customer: customer._id }),
      Income.countDocuments({ customer: customer._id }),
    ]);
    if (bookings + incomes > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete: ${customer.name} has ${bookings} booking(s) and ${incomes} payment record(s). Financial history must be preserved.`,
      });
    }

    await Customer.deleteOne({ _id: customer._id });
    await logAction(req, 'delete', 'customer', customer._id, `Deleted customer ${customer.name}`);
    res.json({ success: true, message: 'Customer deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
