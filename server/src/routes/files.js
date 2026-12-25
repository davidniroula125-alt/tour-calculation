import { Router } from 'express';
import path from 'path';
import Upload from '../models/Upload.js';

const router = Router();

// public file access (same behavior as the previous express.static mount)
router.get('/:name', async (req, res, next) => {
  try {
    const name = path.basename(req.params.name);
    const doc = await Upload.findOne({ name });
    if (!doc) return res.status(404).json({ success: false, message: 'File not found' });

    res.setHeader('Content-Type', doc.mimeType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(doc.originalName || doc.name)}"`);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.send(doc.data);
  } catch (err) {
    next(err);
  }
});

export default router;
