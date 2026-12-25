import { Router } from 'express';
import Document, { DOCUMENT_TYPES } from '../models/Document.js';
import Upload from '../models/Upload.js';
import Income from '../models/Income.js';
import Expense from '../models/Expense.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { upload, generateName } from '../middleware/upload.js';
import { logAction } from '../middleware/audit.js';
import jwt from 'jsonwebtoken';

const router = Router();

function extractToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7);
  if (req.query.token) return String(req.query.token);
  return null;
}

// upload a file (optionally linked to records)
router.post('/upload', authenticate, upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file received' });

    const linkFields = ['income', 'expense', 'tour', 'booking', 'customer'];
    const links = {};
    for (const f of linkFields) if (req.body[f]) links[f] = req.body[f];

    const name = generateName(req.file.originalname);
    await Upload.create({
      name,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size,
      data: req.file.buffer,
    });

    const doc = await Document.create({
      fileName: name,
      originalName: req.file.originalname,
      path: `/uploads/${name}`,
      mimeType: req.file.mimetype,
      size: req.file.size,
      type: req.body.type || 'other',
      ...links,
      uploadedBy: req.user._id,
    });

    // attach receipt/bill path on the linked financial record
    if (links.income) await Income.findByIdAndUpdate(links.income, { receiptPath: `/uploads/${name}` });
    if (links.expense) await Expense.findByIdAndUpdate(links.expense, { billPath: `/uploads/${name}` });

    await logAction(req, 'upload', 'document', doc._id, `Uploaded ${doc.originalName}`);
    res.status(201).json({ success: true, data: doc });
  } catch (err) {
    next(err);
  }
});

router.get('/types', (req, res) => res.json({ success: true, data: DOCUMENT_TYPES }));

router.get('/', authenticate, async (req, res, next) => {
  try {
    const { search, type, tour, income, expense, booking, sort = '-createdAt' } = req.query;
    const filter = {};
    if (type) filter.type = type;
    if (tour) filter.tour = tour;
    if (income) filter.income = income;
    if (expense) filter.expense = expense;
    if (booking) filter.booking = booking;
    if (search) filter.originalName = { $regex: search, $options: 'i' };

    const rows = await Document.find(filter)
      .populate('tour', 'name')
      .populate('income', 'title amount')
      .populate('expense', 'title amount')
      .populate('booking', 'bookingId')
      .populate('uploadedBy', 'name')
      .sort(sort)
      .limit(500)
      .lean();

    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
});

// stream file content (supports Authorization header or ?token=)
router.get('/:id/file', async (req, res, next) => {
  try {
    const token = extractToken(req);
    if (!token) return res.status(401).json({ success: false, message: 'Authentication required' });
    try {
      jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      return res.status(401).json({ success: false, message: 'Invalid or expired token' });
    }

    const doc = await Document.findById(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: 'Document not found' });

    const file = await Upload.findOne({ name: doc.fileName });
    if (!file) return res.status(404).json({ success: false, message: 'File is missing from storage' });

    res.setHeader('Content-Type', file.mimeType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(doc.originalName)}"`);
    res.send(file.data);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    const doc = await Document.findById(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: 'Document not found' });

    await Upload.deleteOne({ name: doc.fileName });

    if (doc.income) await Income.findByIdAndUpdate(doc.income, { receiptPath: '' });
    if (doc.expense) await Expense.findByIdAndUpdate(doc.expense, { billPath: '' });

    await Document.deleteOne({ _id: doc._id });
    await logAction(req, 'delete', 'document', doc._id, `Deleted ${doc.originalName}`);
    res.json({ success: true, message: 'Document deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
