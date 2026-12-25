import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from './config/db.js';
import User from './models/User.js';
import Customer from './models/Customer.js';
import Tour from './models/Tour.js';
import Booking from './models/Booking.js';
import Income from './models/Income.js';
import Expense from './models/Expense.js';
import Supplier from './models/Supplier.js';
import Staff from './models/Staff.js';
import Setting from './models/Setting.js';
import Counter from './models/Counter.js';
import AuditLog from './models/AuditLog.js';
import Document from './models/Document.js';

async function main() {
  await connectDB();
  const collections = mongoose.connection.collections;
  for (const name of Object.keys(collections)) {
    await collections[name].deleteMany({});
  }
  console.log('[reset] All collections cleared:', Object.keys(collections).join(', '));
  void [User, Customer, Tour, Booking, Income, Expense, Supplier, Staff, Setting, Counter, AuditLog, Document];
}

main()
  .then(() => disconnectDB())
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
