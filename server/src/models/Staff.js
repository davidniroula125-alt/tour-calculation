import mongoose from 'mongoose';

const staffSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    position: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, default: '', lowercase: true, trim: true },
    salary: { type: Number, default: 0, min: 0 },
    address: { type: String, default: '' },
    joinDate: { type: Date, default: Date.now },
    active: { type: Boolean, default: true },
    notes: { type: String, default: '' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);

staffSchema.index({ name: 'text', position: 'text' });

export default mongoose.model('Staff', staffSchema);
