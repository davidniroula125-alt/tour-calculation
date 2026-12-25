import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import Setting from '../models/Setting.js';
import AuditLog from '../models/AuditLog.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { logAction } from '../middleware/audit.js';
import { upload } from '../middleware/upload.js';

const router = Router();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BACKUP_DIR = path.join(__dirname, '..', '..', 'backups');
if (!fs.existsSync(BACKUP_DIR)) fs.mkdirSync(BACKUP_DIR, { recursive: true });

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
  const file = path.join(BACKUP_DIR, `backup-${stamp}.json`);
  const collections = mongoose.connection.collections;
  const payload = { createdAt: new Date().toISOString(), collections: {} };

  for (const name of Object.keys(collections)) {
    payload.collections[name] = await collections[name].find({}).toArray();
  }
  fs.writeFileSync(file, JSON.stringify(payload));
  return { file, name: path.basename(file), size: fs.statSync(file).size, createdAt: payload.createdAt };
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

router.get('/backups', authorize('settings'), (req, res) => {
  const files = fs.readdirSync(BACKUP_DIR)
    .filter((f) => f.endsWith('.json'))
    .map((f) => {
      const stat = fs.statSync(path.join(BACKUP_DIR, f));
      return { name: f, size: stat.size, createdAt: stat.mtime };
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ success: true, data: files });
});

router.get('/backups/:name', authorize('settings'), (req, res) => {
  const safe = path.basename(req.params.name);
  const full = path.join(BACKUP_DIR, safe);
  if (!safe.endsWith('.json') || !fs.existsSync(full)) {
    return res.status(404).json({ success: false, message: 'Backup not found' });
  }
  res.download(full, safe);
});

router.post('/restore', authorize('settings'), upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'Backup file is required' });
    const raw = fs.readFileSync(req.file.path, 'utf8');
    const payload = JSON.parse(raw);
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
    fs.unlinkSync(req.file.path);
    await logAction(req, 'restore', 'database', '', `Restored backup: ${Object.entries(results).map(([k, v]) => `${k}=${v}`).join(', ')}`);
    res.json({ success: true, message: 'Database restored from backup', data: results });
  } catch (err) {
    next(err);
  }
});

export default router;
