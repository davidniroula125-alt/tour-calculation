import { Router } from 'express';
import Booking, { BOOKING_STATUS } from '../models/Booking.js';
import Customer from '../models/Customer.js';
import Tour from '../models/Tour.js';
import Income from '../models/Income.js';
import Counter from '../models/Counter.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { logAction, pickChanges } from '../middleware/audit.js';
import { round2 } from '../utils/calc.js';

const router = Router();
router.use(authenticate);

async function decorate(rows) {
  if (!rows.length) return [];
  const ids = rows.map((b) => b._id);
  const incs = await Income.aggregate([
    { $match: { booking: { $in: ids } } },
    { $group: { _id: '$booking', received: { $sum: '$receivedAmount' }, count: { $sum: 1 } } },
  ]);
  const map = Object.fromEntries(incs.map((r) => [String(r._id), r]));
  return rows.map((b) => {
    const paid = map[String(b._id)]?.received || 0;
    const obj = b.toObject ? b.toObject() : { ...b };
    obj.paid = round2(paid);
    obj.due = round2(Math.max(0, obj.packagePrice - paid));
    obj.paymentStatus = paid <= 0 ? 'pending' : paid + 0.001 >= obj.packagePrice ? 'paid' : 'partial';
    return obj;
  });
}

router.get('/', authorize('bookings'), async (req, res, next) => {
  try {
    const { search, status, tour, customer, paymentStatus, from, to, sort = '-createdAt' } = req.query;
    const filter = {};
    if (status && BOOKING_STATUS.includes(status)) filter.status = status;
    if (tour) filter.tour = tour;
    if (customer) filter.customer = customer;
    if (from || to) {
      filter.travelDate = {};
      if (from) filter.travelDate.$gte = new Date(from);
      if (to) {
        const end = new Date(to);
        end.setHours(23, 59, 59, 999);
        filter.travelDate.$lte = end;
      }
    }
    if (search) {
      filter.$or = [
        { bookingId: { $regex: search, $options: 'i' } },
        { destination: { $regex: search, $options: 'i' } },
        { notes: { $regex: search, $options: 'i' } },
      ];
    }

    let rows = await Booking.find(filter)
      .populate('customer', 'name phone email')
      .populate('tour', 'name destination departureDate status')
      .sort(sort)
      .limit(500)
      .lean();

    rows = await decorate(rows);

    if (paymentStatus) rows = rows.filter((b) => b.paymentStatus === paymentStatus);

    const summary = rows.reduce(
      (acc, b) => {
        acc.packageTotal += b.packagePrice;
        acc.paid += b.paid;
        acc.due += b.due;
        return acc;
      },
      { packageTotal: 0, paid: 0, due: 0, count: rows.length }
    );
    summary.packageTotal = round2(summary.packageTotal);
    summary.paid = round2(summary.paid);
    summary.due = round2(summary.due);

    res.json({ success: true, data: rows, summary });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', authorize('bookings'), async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('customer')
      .populate('tour')
      .lean();
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    const incomes = await Income.find({ booking: booking._id }).sort({ date: -1 }).lean();
    const [decorated] = await decorate([{ ...booking, toObject: undefined }]).catch(() => [booking]);
    const paid = round2(incomes.reduce((s, i) => s + (i.receivedAmount || 0), 0));
    res.json({
      success: true,
      data: {
        ...booking,
        incomes,
        paid,
        due: round2(Math.max(0, booking.packagePrice - paid)),
        paymentStatus: paid <= 0 ? 'pending' : paid >= booking.packagePrice ? 'paid' : 'partial',
        _decorated: decorated,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', authorize('bookings'), async (req, res, next) => {
  try {
    const { customer, tour, travelDate, people, packagePrice, advance = 0, status = 'pending', specialRequirements, notes, destination } = req.body || {};

    if (!customer) return res.status(400).json({ success: false, message: 'Customer is required' });
    if (!tour) return res.status(400).json({ success: false, message: 'Tour is required' });
    if (!travelDate || Number.isNaN(new Date(travelDate).getTime())) return res.status(400).json({ success: false, message: 'Travel date is required' });
    if (!people || Number(people) < 1) return res.status(400).json({ success: false, message: 'Number of people must be at least 1' });
    if (packagePrice === undefined || packagePrice === null || Number(packagePrice) < 0) {
      return res.status(400).json({ success: false, message: 'Package price is required (custom price per booking)' });
    }
    const adv = Number(advance) || 0;
    if (adv < 0) return res.status(400).json({ success: false, message: 'Advance cannot be negative' });
    if (adv > Number(packagePrice)) return res.status(400).json({ success: false, message: 'Advance cannot be more than the package price' });

    const [cust, t] = await Promise.all([Customer.findById(customer), Tour.findById(tour)]);
    if (!cust) return res.status(404).json({ success: false, message: 'Customer not found' });
    if (!t) return res.status(404).json({ success: false, message: 'Tour not found' });

    // generate a unique booking id (retry if the counter catches up to existing records)
    let booking = null;
    for (let attempt = 0; attempt < 25 && !booking; attempt++) {
      const bookingId = await Counter.next('booking', 'AHN-', 4);
      try {
        booking = await Booking.create({
          bookingId,
          customer: cust._id,
          tour: t._id,
          destination: destination || t.destination,
          travelDate,
          people: Number(people),
          packagePrice: Number(packagePrice),
          status,
          specialRequirements: specialRequirements || '',
          notes: notes || '',
          createdBy: req.user._id,
        });
      } catch (err) {
        if (err?.code !== 11000) throw err;
      }
    }
    if (!booking) return res.status(500).json({ success: false, message: 'Could not generate a unique booking ID. Please retry.' });

    if (adv > 0) {
      const income = await Income.create({
        title: `Advance payment - ${booking.bookingId}`,
        category: 'booking_advance',
        customer: cust._id,
        tour: t._id,
        booking: booking._id,
        amount: adv,
        receivedAmount: adv,
        date: new Date(),
        method: req.body.paymentMethod || 'cash',
        reference: req.body.paymentReference || '',
        description: `Advance received at booking ${booking.bookingId}`,
        autoGenerated: true,
        createdBy: req.user._id,
      });
      booking.advanceIncome = income._id;
      await booking.save();
    }

    await logAction(req, 'create', 'booking', booking._id, `Created booking ${booking.bookingId} for ${cust.name}`);
    const [row] = await decorate([booking]);
    res.status(201).json({ success: true, data: row });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', authorize('bookings'), async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });

    const fields = ['travelDate', 'people', 'packagePrice', 'status', 'specialRequirements', 'notes', 'destination', 'tour', 'customer'];
    const before = booking.toObject();
    for (const f of fields) if (req.body[f] !== undefined) booking[f] = req.body[f];

    if (booking.people < 1) return res.status(400).json({ success: false, message: 'Number of people must be at least 1' });
    if (booking.packagePrice < 0) return res.status(400).json({ success: false, message: 'Package price cannot be negative' });

    // reconcile advance income if a new advance value is supplied
    if (req.body.advance !== undefined) {
      const adv = Number(req.body.advance) || 0;
      const incomes = await Income.find({ booking: booking._id });
      const alreadyReceived = round2(incomes.reduce((s, i) => s + (i.receivedAmount || 0), 0));
      const otherIncomes = round2(incomes.filter((i) => !i.autoGenerated).reduce((s, i) => s + (i.receivedAmount || 0), 0));
      const target = Math.min(adv, booking.packagePrice);
      const manual = otherIncomes;

      if (booking.advanceIncome) {
        const inc = await Income.findById(booking.advanceIncome);
        if (inc) {
          const wanted = round2(Math.max(0, target - manual));
          if (wanted <= 0) {
            await Income.deleteOne({ _id: inc._id });
            booking.advanceIncome = null;
          } else {
            inc.amount = wanted;
            inc.receivedAmount = wanted;
            await inc.save();
          }
        } else {
          booking.advanceIncome = null;
        }
      } else if (target - manual > 0) {
        const inc = await Income.create({
          title: `Advance payment - ${booking.bookingId}`,
          category: 'booking_advance',
          customer: booking.customer,
          tour: booking.tour,
          booking: booking._id,
          amount: round2(target - manual),
          receivedAmount: round2(target - manual),
          date: new Date(),
          method: req.body.paymentMethod || 'cash',
          description: `Advance for booking ${booking.bookingId}`,
          autoGenerated: true,
          createdBy: req.user._id,
        });
        booking.advanceIncome = inc._id;
      }
      void alreadyReceived;
    }

    await booking.save();
    await logAction(req, 'update', 'booking', booking._id, `Updated booking ${booking.bookingId}`, pickChanges(before, req.body, fields));
    const rows = await decorate([booking]);
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authorize('bookings'), async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });

    const incomeCount = await Income.countDocuments({ booking: booking._id, autoGenerated: false });
    const otherIncome = await Income.countDocuments({ booking: booking._id, autoGenerated: true });
    if (incomeCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete ${booking.bookingId}: it has ${incomeCount} manually recorded payment(s). Delete those income records first to preserve financial integrity.`,
      });
    }

    if (otherIncome > 0) {
      await Income.deleteOne({ booking: booking._id, autoGenerated: true });
    }
    await Booking.deleteOne({ _id: booking._id });
    await logAction(req, 'delete', 'booking', booking._id, `Deleted booking ${booking.bookingId}`);
    res.json({ success: true, message: 'Booking deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
