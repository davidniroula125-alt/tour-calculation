import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import { getDashboard } from '../utils/calc.js';

const router = Router();
router.use(authenticate);

router.get('/', authorize('dashboard'), async (req, res, next) => {
  try {
    const data = await getDashboard();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

export default router;
