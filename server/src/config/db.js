import mongoose from 'mongoose';

export async function connectDB() {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/adventure_hunt_nepal';
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  console.log(`[db] Connected to ${mongoose.connection.name}`);
}

export async function disconnectDB() {
  await mongoose.disconnect();
}
