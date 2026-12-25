import { Router } from 'express';
import Tour from '../models/Tour.js';
import Booking from '../models/Booking.js';
import Income from '../models/Income.js';
import Expense from '../models/Expense.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

function rangeFilter(field, query) {
  const { from, to } = query;
  const m = {};
  if (from || to) {
    m[field] = {};
    if (from) m[field].$gte = new Date(from);
    if (to) {
      const end = new Date(to);
      end.setHours(23, 59, 59, 999);
      m[field].$lte = end;
    }
  }
  return m;
}

router.get('/', authorize('calendar'), async (req, res, next) => {
  try {
    const { from, to } = req.query;
    const start = from ? new Date(from) : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const end = to ? new Date(to) : new Date(start.getFullYear(), start.getMonth() + 1, 0, 23, 59, 59, 999);
    end.setHours(23, 59, 59, 999);

    const [tours, bookings, incomes, expenses] = await Promise.all([
      Tour.find({ returnDate: { $gte: start }, departureDate: { $lte: end } })
        .select('name destination departureDate returnDate status color travellers')
        .lean(),
      Booking.find({ travelDate: { $gte: start, $lte: end } })
        .populate('customer', 'name')
        .populate('tour', 'name')
        .select('bookingId travelDate people packagePrice status tour customer')
        .lean(),
      Income.find({ date: { $gte: start, $lte: end } }).select('title amount date status tour').populate('tour', 'name').lean(),
      Expense.find({ date: { $gte: start, $lte: end } }).select('title amount date status tour category').populate('tour', 'name').lean(),
    ]);

    const events = [];

    const STATUS_COLORS = {
      upcoming: '#0ea5e9',
      ongoing: '#f59e0b',
      completed: '#10b981',
      cancelled: '#ef4444',
    };

    for (const t of tours) {
      const color = t.color || STATUS_COLORS[t.status] || '#0ea5e9';
      events.push({
        date: t.departureDate,
        title: `Departure: ${t.name}`,
        type: 'departure',
        color,
        status: t.status,
        meta: { id: t._id, destination: t.destination, travellers: t.travellers },
      });
      events.push({
        date: t.returnDate,
        title: `Return: ${t.name}`,
        type: 'return',
        color,
        status: t.status,
        meta: { id: t._id, destination: t.destination },
      });
    }

    for (const b of bookings) {
      events.push({
        date: b.travelDate,
        title: `Booking ${b.bookingId} · ${b.customer?.name || ''}`,
        type: 'booking',
        color: b.status === 'cancelled' ? '#ef4444' : '#6366f1',
        status: b.status,
        meta: { id: b._id, people: b.people, tour: b.tour?.name },
      });
    }

    for (const i of incomes) {
      events.push({
        date: i.date,
        title: `Income: ${i.title}`,
        type: 'income',
        color: '#10b981',
        status: i.status,
        meta: { id: i._id, amount: i.amount, tour: i.tour?.name },
      });
    }

    for (const e of expenses) {
      events.push({
        date: e.date,
        title: `Expense: ${e.title}`,
        type: 'expense',
        color: '#f43f5e',
        status: e.status,
        meta: { id: e._id, amount: e.amount, tour: e.tour?.name, category: e.category },
      });
    }

    events.sort((a, b) => new Date(a.date) - new Date(b.date));
    res.json({ success: true, data: events, range: { from: start, to: end } });
  } catch (err) {
    next(err);
  }
});

export default router;
