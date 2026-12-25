import mongoose from 'mongoose';

export async function connectDB() {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/adventure_hunt_nepal';
  mongoose.set('strictQuery', true);

  // reuse the connection across warm function invocations
  if (global._mongooseConn) {
    if (mongoose.connection.readyState === 1) return;
    global._mongooseConn = null;
  }

  global._mongooseConn = mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
    connectTimeoutMS: 5000,
  });
  try {
    await global._mongooseConn;
    console.log(`[db] Connected to ${mongoose.connection.name}`);
  } catch (err) {
    global._mongooseConn = null;
    throw err;
  }
}

export async function disconnectDB() {
  global._mongooseConn = null;
  await mongoose.disconnect();
}
