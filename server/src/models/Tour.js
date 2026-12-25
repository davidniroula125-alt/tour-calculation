import mongoose from 'mongoose';

export const TOUR_STATUS = ['upcoming', 'ongoing', 'completed', 'cancelled'];

const tourSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    destination: { type: String, required: true, trim: true },
    startLocation: { type: String, trim: true, default: '' },
    endLocation: { type: String, trim: true, default: '' },
    departureDate: { type: Date, required: true },
    returnDate: { type: Date, required: true },
    days: { type: Number, min: 1, default: 1 },
    nights: { type: Number, min: 0, default: 0 },
    travellers: { type: Number, min: 0, default: 0 },
    guide: { type: String, trim: true, default: '' },
    driver: { type: String, trim: true, default: '' },
    vehicle: { type: String, trim: true, default: '' },
    hotel: { type: String, trim: true, default: '' },
    meals: { type: String, trim: true, default: '' },
    description: { type: String, default: '' },
    notes: { type: String, default: '' },
    status: { type: String, enum: TOUR_STATUS, default: 'upcoming' },
    color: { type: String, default: '#0ea5e9' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);

tourSchema.index({ departureDate: 1, status: 1 });
tourSchema.index({ name: 'text', destination: 'text' });

export default mongoose.model('Tour', tourSchema);
