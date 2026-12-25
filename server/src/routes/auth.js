import { Router } from 'express';
import User, { PERMISSIONS } from '../models/User.js';
import { signToken, authenticate, authorize } from '../middleware/auth.js';
import { logAction } from '../middleware/audit.js';

const router = Router();

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required' });
    }
    const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+password');
    if (!user) return res.status(401).json({ success: false, message: 'Invalid email or password' });
    if (!user.active) return res.status(403).json({ success: false, message: 'This account has been deactivated' });

    const match = await user.comparePassword(password);
    if (!match) return res.status(401).json({ success: false, message: 'Invalid email or password' });

    user.lastLoginAt = new Date();
    await user.save();

    const token = signToken(user);
    req.user = user;
    await logAction(req, 'login', 'auth', user._id, `${user.name} logged in`);
    res.json({ success: true, token, user: user.toSafeJSON() });
  } catch (err) {
    next(err);
  }
});

router.get('/me', authenticate, (req, res) => {
  res.json({ success: true, user: req.user.toSafeJSON() });
});

router.post('/change-password', authenticate, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Both passwords are required' });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters' });
    }
    const user = await User.findById(req.user._id).select('+password');
    const match = await user.comparePassword(currentPassword);
    if (!match) return res.status(400).json({ success: false, message: 'Current password is incorrect' });

    user.password = newPassword;
    await user.save();
    await logAction(req, 'change_password', 'user', user._id, 'Password changed');
    res.json({ success: true, message: 'Password updated successfully' });
  } catch (err) {
    next(err);
  }
});

// Bootstrap: first ever user becomes admin. After that, admin only.
router.post('/register', async (req, res, next) => {
  try {
    const count = await User.countDocuments();
    if (count > 0 && req.headers.authorization) {
      // require admin token
      const { authenticate: auth, authorize: authz } = await import('../middleware/auth.js');
      await new Promise((resolve, reject) => auth(req, res, (e) => (e ? reject(e) : resolve())));
      if (req.user.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Only admin can create users' });
      }
    } else if (count > 0) {
      return res.status(403).json({ success: false, message: 'Login required to create users' });
    }

    const { name, email, password, role = 'staff', permissions = [] } = req.body || {};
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
      role: count === 0 ? 'admin' : role,
      permissions: count === 0 ? PERMISSIONS : permissions.filter((p) => PERMISSIONS.includes(p)),
    });

    const token = signToken(user);
    res.status(201).json({ success: true, token, user: user.toSafeJSON() });
  } catch (err) {
    next(err);
  }
});

export default router;
