import { Router } from 'express';
import mongoose from 'mongoose';
import Setting from '../models/Setting.js';
import AuditLog from '../models/AuditLog.js';
import Backup from '../models/Backup.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { logAction } from '../middleware/audit.js';
import { upload } from '../middleware/upload.js';

const router = Router();

router.use(authenticate);

router.get('/company', (req, res, next) => {
  Setting.getCompany()
    .then((doc) => res.json({ success: true, data: doc }))
    .catch(next);
});

router.put('/company', authorize('settings'), async (req, res, next) => {
  try {
    const allowed = ['companyName', 'tagline', 'address', 'phone', 'email', 'pan', 'currency', 'fiscalYearStartMonth', 'logoText', 'invoiceFooter'];
    const doc = await Setting.getCompany();
    for (const f of allowed) if (req.body[f] !== undefined) doc[f] = req.body[f];
    await doc.save();
    await logAction(req, 'update', 'settings', doc._id, 'Updated company settings');
    res.json({ success: true, data: doc });
  } catch (err) {
    next(err);
  }
});

/* ---------------- audit trail ---------------- */
router.get('/audit', authorize('settings'), async (req, res, next) => {
  try {
    const { entity, action, limit = 100 } = req.query;
    const filter = {};
    if (entity) filter.entity = entity;
    if (action) filter.action = action;
    const rows = await AuditLog.find(filter).sort({ createdAt: -1 }).limit(Number(limit) || 100).lean();
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
});

/* ---------------- database backup ---------------- */
async function createBackup() {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const name = `backup-${stamp}.json`;
  const collections = mongoose.connection.collections;
  const payload = { createdAt: new Date().toISOString(), collections: {} };

  for (const cname of Object.keys(collections)) {
    if (cname === 'backups') continue;
    payload.collections[cname] = await collections[cname].find({}).toArray();
  }
  const json = JSON.stringify(payload);
  const size = Buffer.byteLength(json, 'utf8');
  const doc = await Backup.create({ name, size, data: json, createdAt: new Date(payload.createdAt) });
  return { name, size, createdAt: doc.createdAt };
}

router.post('/backup', authorize('settings'), async (req, res, next) => {
  try {
    const info = await createBackup();
    await logAction(req, 'backup', 'database', '', `Created backup ${info.name}`);
    res.json({ success: true, message: 'Backup created', data: info });
  } catch (err) {
    next(err);
  }
});

router.get('/backups', authorize('settings'), async (req, res, next) => {
  try {
    const files = await Backup.find().select('name size createdAt').sort({ createdAt: -1 }).lean();
    res.json({ success: true, data: files });
  } catch (err) {
    next(err);
  }
});

router.get('/backups/:name', authorize('settings'), async (req, res, next) => {
  try {
    const safe = req.params.name.split(/[\\/]/).pop();
    if (!safe.endsWith('.json')) return res.status(404).json({ success: false, message: 'Backup not found' });
    const doc = await Backup.findOne({ name: safe });
    if (!doc) return res.status(404).json({ success: false, message: 'Backup not found' });
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="${safe}"`);
    res.send(doc.data);
  } catch (err) {
    next(err);
  }
});

router.post('/restore', authorize('settings'), upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'Backup file is required' });
    const payload = JSON.parse(req.file.buffer.toString('utf8'));
    if (!payload.collections) throw new Error('Invalid backup file format');

    const keepUsers = req.body.keepUsers !== 'false';
    const results = {};
    for (const [name, docs] of Object.entries(payload.collections)) {
      if (!mongoose.connection.collections[name]) continue;
      if (keepUsers && name === 'users') continue;
      if (!docs.length) continue;
      const mapped = docs.map((d) => {
        const { _id, ...rest } = d;
        return { ...rest, _id: new mongoose.Types.ObjectId(_id) };
      });
      await mongoose.connection.collections[name].deleteMany({});
      await mongoose.connection.collections[name].insertMany(mapped, { ordered: false });
      results[name] = docs.length;
    }
    await logAction(req, 'restore', 'database', '', `Restored backup: ${Object.entries(results).map(([k, v]) => `${k}=${v}`).join(', ')}`);
    res.json({ success: true, message: 'Database restored from backup', data: results });
  } catch (err) {
    next(err);
  }
});

export default router;
