import mongoose from 'mongoose';

export const BOOKING_STATUS = ['pending', 'confirmed', 'completed', 'cancelled'];

const bookingSchema = new mongoose.Schema(
  {
    bookingId: { type: String, unique: true, required: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
    tour: { type: mongoose.Schema.Types.ObjectId, ref: 'Tour', required: true },
    destination: { type: String, trim: true, default: '' },
    travelDate: { type: Date, required: true },
    people: { type: Number, min: 1, required: true },
    packagePrice: { type: Number, min: 0, required: true },
    status: { type: String, enum: BOOKING_STATUS, default: 'pending' },
    specialRequirements: { type: String, default: '' },
    notes: { type: String, default: '' },
    // advance recorded at booking time -> auto-created linked Income record
    advanceIncome: { type: mongoose.Schema.Types.ObjectId, ref: 'Income' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

bookingSchema.index({ customer: 1 });
bookingSchema.index({ tour: 1 });
bookingSchema.index({ status: 1, travelDate: 1 });

// money already received for this booking (from linked Income records)
bookingSchema.virtual('paid').get(function () {
  const inc = this._paidReceived;
  return typeof inc === 'number' ? inc : 0;
});
bookingSchema.virtual('due').get(function () {
  return Math.max(0, (this.packagePrice || 0) - (this._paidReceived || 0));
});
bookingSchema.virtual('paymentStatus').get(function () {
  const paid = this._paidReceived || 0;
  if (paid <= 0) return 'pending';
  if (paid + 0.001 >= (this.packagePrice || 0)) return 'paid';
  return 'partial';
});

export default mongoose.model('Booking', bookingSchema);
