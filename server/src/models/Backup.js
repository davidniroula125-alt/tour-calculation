import mongoose from 'mongoose';

const backupSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  size: Number,
  data: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.model('Backup', backupSchema);
