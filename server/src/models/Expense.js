import mongoose from 'mongoose';

export const EXPENSE_CATEGORIES = [
  { value: 'vehicle_rental', label: 'Vehicle Rental' },
  { value: 'fuel_transport', label: 'Fuel and Transportation' },
  { value: 'hotel', label: 'Hotel and Accommodation' },
  { value: 'food', label: 'Food and Restaurant' },
  { value: 'guide', label: 'Tour Guide Payments' },
  { value: 'driver', label: 'Driver Payments' },
  { value: 'salary', label: 'Staff Salaries' },
  { value: 'office_rent', label: 'Office Rent' },
  { value: 'marketing', label: 'Marketing and Advertising' },
  { value: 'facebook_ads', label: 'Facebook Ads' },
  { value: 'website_software', label: 'Website and Software Expenses' },
  { value: 'equipment', label: 'Equipment and Maintenance' },
  { value: 'tickets', label: 'Tickets and Entry Fees' },
  { value: 'customer_service', label: 'Customer Services' },
  { value: 'misc', label: 'Miscellaneous Expenses' },
];

const expenseSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    category: { type: String, enum: EXPENSE_CATEGORIES.map((c) => c.value), required: true },
    tour: { type: mongoose.Schema.Types.ObjectId, ref: 'Tour', default: null },
    supplier: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', default: null },
    staff: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff', default: null },
    amount: { type: Number, required: true, min: 0 },
    paidAmount: { type: Number, default: 0, min: 0 },
    date: { type: Date, required: true },
    paidTo: { type: String, trim: true, default: '' },
    method: { type: String, enum: ['cash', 'bank', 'esewa', 'khalti', 'fonepay', 'other'], default: 'cash' },
    status: { type: String, enum: ['paid', 'partial', 'pending'], default: 'paid' },
    billPath: { type: String, default: '' },
    notes: { type: String, default: '' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);

expenseSchema.index({ date: -1 });
expenseSchema.index({ tour: 1 });
expenseSchema.index({ category: 1, date: -1 });
expenseSchema.index({ supplier: 1 });

function syncExpenseStatus(doc) {
  const amount = Number(doc.amount) || 0;
  const paid = Number(doc.paidAmount) || 0;
  if (paid <= 0) doc.status = 'pending';
  else if (paid + 0.001 >= amount) doc.status = 'paid';
  else doc.status = 'partial';
  return doc;
}

expenseSchema.pre('validate', function (next) {
  syncExpenseStatus(this);
  if (this.paidAmount > this.amount) this.paidAmount = this.amount;
  next();
});

export { syncExpenseStatus };
export default mongoose.model('Expense', expenseSchema);
