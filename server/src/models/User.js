import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

export const PERMISSIONS = [
  'dashboard',
  'tours',
  'bookings',
  'customers',
  'income',
  'expenses',
  'profitloss',
  'suppliers',
  'staff',
  'reports',
  'calendar',
  'documents',
  'settings',
];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6, select: false },
    role: { type: String, enum: ['admin', 'staff'], default: 'staff' },
    permissions: { type: [String], default: [] },
    active: { type: Boolean, default: true },
    lastLoginAt: { type: Date },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.hasPermission = function (perm) {
  if (this.role === 'admin') return true;
  return this.permissions.includes(perm);
};

userSchema.methods.toSafeJSON = function () {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    role: this.role,
    permissions: this.role === 'admin' ? PERMISSIONS : this.permissions,
    active: this.active,
    isDemo: this.isDemo,
    createdAt: this.createdAt,
  };
};

export default mongoose.model('User', userSchema);
