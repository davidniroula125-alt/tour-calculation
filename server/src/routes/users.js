import { Router } from 'express';
import User, { PERMISSIONS } from '../models/User.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { logAction } from '../middleware/audit.js';

const router = Router();
router.use(authenticate);

router.get('/permissions', (req, res) => {
  res.json({ success: true, data: PERMISSIONS });
});

router.get('/', authorize('settings'), async (req, res, next) => {
  try {
    const users = await User.find().sort({ createdAt: 1 });
    res.json({ success: true, data: users.map((u) => u.toSafeJSON()) });
  } catch (err) {
    next(err);
  }
});

router.post('/', authorize('settings'), async (req, res, next) => {
  try {
    const { name, email, password, role = 'staff', permissions = [], active = true } = req.body || {};
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email and password are required' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
    }
    const user = await User.create({
      name,
      email,
      password,
      role,
      permissions: role === 'admin' ? PERMISSIONS : permissions.filter((p) => PERMISSIONS.includes(p)),
      active,
    });
    await logAction(req, 'create', 'user', user._id, `Created user ${user.email}`);
    res.status(201).json({ success: true, data: user.toSafeJSON() });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', authorize('settings'), async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('+password');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    const { name, email, password, role, permissions, active } = req.body || {};
    if (name !== undefined) user.name = name;
    if (email !== undefined) user.email = email;
    if (role !== undefined) user.role = role;
    if (permissions !== undefined) {
      user.permissions = role === 'admin' ? PERMISSIONS : permissions.filter((p) => PERMISSIONS.includes(p));
    }
    if (active !== undefined) {
      if (String(user._id) === String(req.user._id) && active === false) {
        return res.status(400).json({ success: false, message: 'You cannot deactivate your own account' });
      }
      user.active = active;
    }
    if (password && String(password).length >= 6) user.password = password;

    await user.save();
    await logAction(req, 'update', 'user', user._id, `Updated user ${user.email}`);
    res.json({ success: true, data: user.toSafeJSON() });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authorize('settings'), async (req, res, next) => {
  try {
    if (String(req.params.id) === String(req.user._id)) {
      return res.status(400).json({ success: false, message: 'You cannot delete your own account' });
    }
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    await logAction(req, 'delete', 'user', user._id, `Deleted user ${user.email}`);
    res.json({ success: true, message: 'User deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
