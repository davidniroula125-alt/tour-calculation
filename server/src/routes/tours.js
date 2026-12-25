import { Router } from 'express';
import Tour, { TOUR_STATUS } from '../models/Tour.js';
import Booking from '../models/Booking.js';
import Income from '../models/Income.js';
import Expense from '../models/Expense.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { logAction, pickChanges } from '../middleware/audit.js';
import { getAllTourFinancials, getTourFinancials, round2 } from '../utils/calc.js';

const router = Router();
router.use(authenticate);

function validateTourPayload(body, { partial = false } = {}) {
  const errors = [];
  if (!partial || body.name !== undefined) if (!body.name?.trim()) errors.push('Tour name is required');
  if (!partial || body.destination !== undefined) if (!body.destination?.trim()) errors.push('Destination is required');
  if (!partial || body.departureDate !== undefined) {
    if (!body.departureDate || Number.isNaN(new Date(body.departureDate).getTime())) errors.push('Valid departure date is required');
  }
  if (!partial || body.returnDate !== undefined) {
    if (!body.returnDate || Number.isNaN(new Date(body.returnDate).getTime())) errors.push('Valid return date is required');
  }
  if (body.departureDate && body.returnDate && new Date(body.returnDate) < new Date(body.departureDate)) {
    errors.push('Return date cannot be before departure date');
  }
  return errors;
}

// List with financials + filters
router.get('/', authorize('tours'), async (req, res, next) => {
  try {
    const { search, status, from, to, sort = '-departureDate' } = req.query;
    const filter = {};
    if (status && TOUR_STATUS.includes(status)) filter.status = status;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { destination: { $regex: search, $options: 'i' } },
        { guide: { $regex: search, $options: 'i' } },
      ];
    }
    if (from || to) {
      filter.departureDate = {};
      if (from) filter.departureDate.$gte = new Date(from);
      if (to) {
        const end = new Date(to);
        end.setHours(23, 59, 59, 999);
        filter.departureDate.$lte = end;
      }
    }

    const data = await getAllTourFinancials(filter);
    const allowedSorts = {
      '-departureDate': (a, b) => new Date(b.departureDate) - new Date(a.departureDate),
      departureDate: (a, b) => new Date(a.departureDate) - new Date(b.departureDate),
      name: (a, b) => a.name.localeCompare(b.name),
      '-financials.revenue': (a, b) => b.financials.revenue - a.financials.revenue,
      '-financials.profit': (a, b) => b.financials.profit - a.financials.profit,
    };
    const sorter = allowedSorts[sort] || allowedSorts['-departureDate'];
    data.sort(sorter);

    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', authorize('tours'), async (req, res, next) => {
  try {
    const tour = await Tour.findById(req.params.id).lean();
    if (!tour) return res.status(404).json({ success: false, message: 'Tour not found' });

    const [financials, bookings, incomes, expenses] = await Promise.all([
      getTourFinancials(tour._id),
      Booking.find({ tour: tour._id }).populate('customer', 'name phone').sort({ travelDate: -1 }).lean(),
      Income.find({ tour: tour._id }).populate('customer', 'name').sort({ date: -1 }).lean(),
      Expense.find({ tour: tour._id }).sort({ date: -1 }).lean(),
    ]);

    res.json({ success: true, data: { ...tour, financials, bookings, incomes, expenses } });
  } catch (err) {
    next(err);
  }
});

router.post('/', authorize('tours'), async (req, res, next) => {
  try {
    const errors = validateTourPayload(req.body);
    if (errors.length) return res.status(400).json({ success: false, message: errors.join('. '), errors });

    const tour = await Tour.create({ ...req.body, createdBy: req.user._id });
    await logAction(req, 'create', 'tour', tour._id, `Created tour "${tour.name}"`);
    res.status(201).json({ success: true, data: tour });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', authorize('tours'), async (req, res, next) => {
  try {
    const before = await Tour.findById(req.params.id);
    if (!before) return res.status(404).json({ success: false, message: 'Tour not found' });

    const errors = validateTourPayload({ ...before.toObject(), ...req.body });
    if (errors.length) return res.status(400).json({ success: false, message: errors.join('. '), errors });

    const editable = [
      'name', 'destination', 'startLocation', 'endLocation', 'departureDate', 'returnDate',
      'days', 'nights', 'travellers', 'guide', 'driver', 'vehicle', 'hotel', 'meals',
      'description', 'notes', 'status', 'color',
    ];
    for (const f of editable) if (req.body[f] !== undefined) before[f] = req.body[f];
    await before.save();

    await logAction(req, 'update', 'tour', before._id, `Updated tour "${before.name}"`, pickChanges(before.toObject(), req.body, editable));
    res.json({ success: true, data: before });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authorize('tours'), async (req, res, next) => {
  try {
    const tour = await Tour.findById(req.params.id);
    if (!tour) return res.status(404).json({ success: false, message: 'Tour not found' });

    const [bookings, incomes, expenses] = await Promise.all([
      Booking.countDocuments({ tour: tour._id }),
      Income.countDocuments({ tour: tour._id }),
      Expense.countDocuments({ tour: tour._id }),
    ]);
    if (bookings + incomes + expenses > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete: this tour has ${bookings} booking(s), ${incomes} income record(s) and ${expenses} expense(s). Mark it as Cancelled instead.`,
      });
    }

    await Tour.deleteOne({ _id: tour._id });
    await logAction(req, 'delete', 'tour', tour._id, `Deleted tour "${tour.name}"`);
    res.json({ success: true, message: 'Tour deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
