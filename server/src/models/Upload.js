import mongoose from 'mongoose';

const uploadSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, index: true },
    originalName: String,
    mimeType: String,
    size: Number,
    data: { type: Buffer, required: true },
  },
  { timestamps: true }
);

export default mongoose.model('Upload', uploadSchema);
