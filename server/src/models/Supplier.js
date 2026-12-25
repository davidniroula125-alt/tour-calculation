import mongoose from 'mongoose';

export const SUPPLIER_TYPES = [
  { value: 'hotel', label: 'Hotel Owner' },
  { value: 'vehicle', label: 'Vehicle Rental Company' },
  { value: 'restaurant', label: 'Restaurant' },
  { value: 'tour_service', label: 'Tour Service Provider' },
  { value: 'other', label: 'Other Vendor' },
];

const supplierSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    type: { type: String, enum: SUPPLIER_TYPES.map((s) => s.value), default: 'other' },
    contactPerson: { type: String, default: '' },
    phone: { type: String, required: true, trim: true },
    email: { type: String, default: '', lowercase: true, trim: true },
    address: { type: String, default: '' },
    notes: { type: String, default: '' },
    openingBalance: { type: Number, default: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);

supplierSchema.index({ name: 'text' });

export default mongoose.model('Supplier', supplierSchema);
