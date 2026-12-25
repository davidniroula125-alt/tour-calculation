import mongoose from 'mongoose';

export const DOCUMENT_TYPES = [
  { value: 'receipt', label: 'Customer Payment Receipt' },
  { value: 'hotel_bill', label: 'Hotel Bill' },
  { value: 'fuel_bill', label: 'Fuel Bill' },
  { value: 'vehicle_bill', label: 'Vehicle Rental Bill' },
  { value: 'restaurant_bill', label: 'Restaurant Bill' },
  { value: 'supplier_invoice', label: 'Supplier Invoice' },
  { value: 'other', label: 'Other Business Document' },
];

const documentSchema = new mongoose.Schema(
  {
    fileName: { type: String, required: true },
    originalName: { type: String, required: true },
    path: { type: String, required: true },
    mimeType: { type: String, default: '' },
    size: { type: Number, default: 0 },
    type: { type: String, enum: DOCUMENT_TYPES.map((d) => d.value), default: 'other' },
    income: { type: mongoose.Schema.Types.ObjectId, ref: 'Income', default: null },
    expense: { type: mongoose.Schema.Types.ObjectId, ref: 'Expense', default: null },
    tour: { type: mongoose.Schema.Types.ObjectId, ref: 'Tour', default: null },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', default: null },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', default: null },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('Document', documentSchema);
