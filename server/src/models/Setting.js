import mongoose from 'mongoose';

const settingSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'company', unique: true },
    companyName: { type: String, default: 'Adventure Hunt Nepal' },
    tagline: { type: String, default: 'Trekking · Tours · Adventures' },
    address: { type: String, default: 'Thamel, Kathmandu, Nepal' },
    phone: { type: String, default: '+977-9800000000' },
    email: { type: String, default: 'info@adventurehuntnepal.com' },
    pan: { type: String, default: '' },
    currency: { type: String, default: 'NPR' },
    fiscalYearStartMonth: { type: Number, default: 4 },
    logoText: { type: String, default: 'AHN' },
    invoiceFooter: { type: String, default: 'Thank you for travelling with Adventure Hunt Nepal.' },
  },
  { timestamps: true }
);

settingSchema.statics.getCompany = async function () {
  let doc = await this.findOne({ key: 'company' });
  if (!doc) doc = await this.create({ key: 'company' });
  return doc;
};

export default mongoose.model('Setting', settingSchema);
