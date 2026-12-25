import 'dotenv/config';
import { connectDB, disconnectDB } from './config/db.js';
import User, { PERMISSIONS } from './models/User.js';
import Customer from './models/Customer.js';
import Tour from './models/Tour.js';
import Booking from './models/Booking.js';
import Income from './models/Income.js';
import Expense from './models/Expense.js';
import Supplier from './models/Supplier.js';
import Staff from './models/Staff.js';
import Setting from './models/Setting.js';
import Counter from './models/Counter.js';

/* ------------------------------------------------------------------ utils */
let seed = 42;
const rnd = () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const between = (min, max) => Math.round(min + rnd() * (max - min));
const daysAgo = (n) => {
  const d = new Date();
  d.setHours(10, 0, 0, 0);
  d.setDate(d.getDate() - n);
  return d;
};
const daysFromNow = (n) => {
  const d = new Date();
  d.setHours(8, 0, 0, 0);
  d.setDate(d.getDate() + n);
  return d;
};

const FIRST = ['Aarav', 'Anisha', 'Bikash', 'Chhavi', 'Deepak', 'Esha', 'Gaurav', 'Harshita', 'Ishan', 'Jyoti', 'Kiran', 'Laxmi', 'Manish', 'Nisha', 'Prakash', 'Rojina', 'Sabin', 'Sunita', 'Tenzing', 'Ujjwal', 'Wangdu', 'Yamuna', 'Aayush', 'Bishnu', 'Sarita', 'Nabin', 'Prakriti', 'Sujan'];
const LAST = ['Shrestha', 'Tamang', 'Gurung', 'Magar', 'Thapa', 'Chaudhary', 'Karki', 'Rai', 'Lama', 'Poudel', 'Bhandari', 'Ojha', 'Sapkote', 'Khadka', 'Sherpa', 'Bhatta', 'Neupane', 'Yadav'];
const PHONES = ['98', '97', '96'];
const CITIES = ['Kathmandu', 'Pokhara', 'Chitwan', 'Butwal', 'Biratnagar', 'Lalitpur', 'Bhaktapur', 'Dharan', 'Hetauda', 'Nepalgunj', 'Tansen', 'Palpa'];

const DESTINATIONS = [
  { name: 'Pokhara Leisure Tour', dest: 'Pokhara', days: 4, nights: 3, price: 9500, spots: ['Phewa Lake', 'Sarangkot', 'Davis Falls', 'International Mountain Museum'] },
  { name: 'Chitwan Jungle Safari', dest: 'Chitwan', days: 3, nights: 2, price: 8200, spots: ['Elephant Safari', 'Canoe Ride', 'Tharu Culture Show'] },
  { name: 'Everest Base Camp Trek', dest: 'Everest Region', days: 14, nights: 13, price: 165000, spots: ['Namche Bazaar', 'Tengboche Monastery', 'Kala Patthar'] },
  { name: 'Annapurna Base Camp Trek', dest: 'Annapurna Region', days: 11, nights: 10, price: 118000, spots: ['Ghorepani', 'Poon Hill', 'Machhapuchhre Base Camp'] },
  { name: 'Lumbini Pilgrimage Tour', dest: 'Lumbini', days: 3, nights: 2, price: 7800, spots: ['Maya Devi Temple', 'Bodhi Tree', 'Peace Pagoda'] },
  { name: 'Rara Lake Expedition', dest: 'Mugu', days: 8, nights: 7, price: 96000, spots: ['Rara Lake', 'Murma Top', 'Sinja Valley'] },
  { name: 'Nagarkot & Dhulikhel Escape', dest: 'Bhaktapur', days: 2, nights: 1, price: 5600, spots: ['Sunrise Point', 'Hiking Trail', 'Newari Cuisine'] },
  { name: 'Bandipur Heritage Walk', dest: 'Bandipur', days: 3, nights: 2, price: 7400, spots: ['Tara Devi Temple', 'Old Bazaar', 'Caves'] },
  { name: 'Muktinath & Mustang Tour', dest: 'Mustang', days: 9, nights: 8, price: 128000, spots: ['Muktinath Temple', 'Jomsom', 'Kagbeni'] },
  { name: 'Langtang Valley Trek', dest: 'Langtang', days: 9, nights: 8, price: 88000, spots: ['Kyanjin Gompa', 'Langtang Village', 'Cheese Factory'] },
  { name: 'Kathmandu Valley Heritage Tour', dest: 'Kathmandu', days: 3, nights: 2, price: 6900, spots: ['Swayambhunath', 'Pashupatinath', 'Boudhanath'] },
  { name: 'Ilam Tea Garden Tour', dest: 'Ilam', days: 5, nights: 4, price: 34000, spots: ['Tea Gardens', 'Mai Pokhari', 'Kanyam'] },
];

const GUIDES = ['Dorje Sherpa', 'Bimala Gurung', 'Kamal Tamang', 'Sita Magar', 'Pemba Sherpa', 'Ramesh Thapa'];
const DRIVERS = ['Hari Prasad', 'Suresh Yadav', 'Mangal Kami', 'Dinesh Chaudhary'];
const VEHICLES = ['Toyota Coaster (Bus)', 'Hiace Van', 'Toyota Land Cruiser', 'Tempo Traveller', 'Scorpio 4x4', 'Bus 35-Seater'];

const HOTELS = ['Hotel Barahi', 'Temple Tree Resort', 'Hotel Yak & Yeti', 'Chitwan Jungle Lodge', 'Yeti Mountain Home', 'Hotel Dwarika', 'Greenline Resort', 'Sagarmatha Lodge'];
const SUPPLIER_DEFS = [
  { name: 'Hotel Barahi Pokhara', type: 'hotel', contactPerson: 'Rajesh Thapa', city: 'Pokhara', base: 18000 },
  { name: 'Chitwan Jungle Lodge', type: 'hotel', contactPerson: 'Mina Kumari', city: 'Chitwan', base: 14000 },
  { name: 'Mountain Adventure Vehicles', type: 'vehicle', contactPerson: 'Nima Sherpa', city: 'Kathmandu', base: 35000 },
  { name: 'Himalayan Travels & Tours', type: 'vehicle', contactPerson: 'Sunil Lama', city: 'Pokhara', base: 26000 },
  { name: 'Tharu Kitchen Restaurant', type: 'restaurant', contactPerson: 'Bikram Tharu', city: 'Chitwan', base: 7500 },
  { name: 'Everest Trekking Supplies', type: 'tour_service', contactPerson: 'Pemba Dorje', city: 'Kathmandu', base: 42000 },
  { name: 'Annapurna Eco Hotels', type: 'hotel', contactPerson: 'Gita Poudel', city: 'Pokhara', base: 21000 },
  { name: 'Kathmandu Fuel Services', type: 'other', contactPerson: 'Ram Bahadur', city: 'Kathmandu', base: 9500 },
  { name: 'Laxmi Print & Ads', type: 'other', contactPerson: 'Sabina Shakya', city: 'Lalitpur', base: 6000 },
];

const STAFF_DEFS = [
  { name: 'Rajesh Adhikari', position: 'Operations Manager', salary: 65000 },
  { name: 'Sunita Rai', position: 'Accountant', salary: 52000 },
  { name: 'Dorje Sherpa', position: 'Senior Tour Guide', salary: 48000 },
  { name: 'Bimala Gurung', position: 'Tour Guide', salary: 38000 },
  { name: 'Hari Prasad', position: 'Senior Driver', salary: 35000 },
  { name: 'Nisha Karki', position: 'Sales & Booking Executive', salary: 34000 },
  { name: 'Bikash Thapa', position: 'Marketing Executive', salary: 32000 },
];

const EXPENSE_PLAN = [
  { category: 'vehicle_rental', label: 'Vehicle rental for', min: 18000, max: 55000, payFull: 0.7 },
  { category: 'fuel_transport', label: 'Fuel & transport for', min: 4000, max: 15000, payFull: 0.8 },
  { category: 'hotel', label: 'Hotel accommodation for', min: 8000, max: 45000, payFull: 0.6 },
  { category: 'food', label: 'Food & restaurant for', min: 3500, max: 18000, payFull: 0.75 },
  { category: 'guide', label: 'Guide payment for', min: 3000, max: 12000, payFull: 0.85 },
  { category: 'driver', label: 'Driver payment for', min: 2500, max: 9000, payFull: 0.85 },
  { category: 'tickets', label: 'Entry fees & tickets for', min: 1200, max: 8000, payFull: 1 },
  { category: 'misc', label: 'Miscellaneous for', min: 800, max: 6000, payFull: 0.9 },
];

const METHODS = ['cash', 'bank', 'esewa', 'khalti', 'fonepay'];

async function main() {
  await connectDB();
  console.log('[seed] Clearing database...');
  await Promise.all([
    User.deleteMany({}),
    Customer.deleteMany({}),
    Tour.deleteMany({}),
    Booking.deleteMany({}),
    Income.deleteMany({}),
    Expense.deleteMany({}),
    Supplier.deleteMany({}),
    Staff.deleteMany({}),
    Setting.deleteMany({}),
    Counter.deleteMany({}),
  ]);

  /* ---------------------------------------------------------------- users */
  const admin = await User.create({
    name: 'Admin',
    email: 'admin@adventurehunt.com',
    password: 'admin123',
    role: 'admin',
    permissions: PERMISSIONS,
    isDemo: true,
  });
  await User.create({
    name: 'Staff User',
    email: 'staff@adventurehunt.com',
    password: 'staff123',
    role: 'staff',
    permissions: ['dashboard', 'tours', 'bookings', 'customers', 'documents', 'calendar', 'reports'],
    isDemo: true,
  });

  await Setting.create({
    key: 'company',
    companyName: 'Adventure Hunt Nepal',
    tagline: 'Trekking · Tours · Adventures',
    address: 'Thamel Marg, Kathmandu 44600, Nepal',
    phone: '+977-9801234567',
    email: 'info@adventurehuntnepal.com',
    pan: '601234567',
    logoText: 'AHN',
    invoiceFooter: 'Thank you for travelling with Adventure Hunt Nepal. Namaste!',
  });

  /* ------------------------------------------------------------- suppliers */
  const suppliers = [];
  for (const s of SUPPLIER_DEFS) {
    suppliers.push(
      await Supplier.create({
        name: s.name,
        type: s.type,
        contactPerson: s.contactPerson,
        phone: `98${between(10000000, 99999999)}`,
        email: `${s.name.toLowerCase().replace(/[^a-z]+/g, '.')}@example.com`,
        address: `${s.city}, Nepal`,
        notes: `Preferred vendor in ${s.city}. ${s.type === 'hotel' ? 'Negotiated group rates.' : 'Reliable service record.'}`,
        createdBy: admin._id,
        isDemo: true,
      })
    );
  }

  /* ---------------------------------------------------------------- staff */
  const staffDocs = [];
  for (const s of STAFF_DEFS) {
    staffDocs.push(
      await Staff.create({
        ...s,
        email: `${s.name.toLowerCase().replace(/[^a-z]+/g, '.')}@adventurehuntnepal.com`,
        phone: `98${between(10000000, 99999999)}`,
        address: 'Kathmandu, Nepal',
        joinDate: daysAgo(between(200, 900)),
        notes: 'DEMO DATA',
        createdBy: admin._id,
        isDemo: true,
      })
    );
  }

  /* ------------------------------------------------------------- customers */
  const customers = [];
  const usedNames = new Set();
  for (let i = 0; i < 28; i++) {
    let name;
    do {
      name = `${pick(FIRST)} ${pick(LAST)}`;
    } while (usedNames.has(name));
    usedNames.add(name);
    const city = pick(CITIES);
    customers.push(
      await Customer.create({
        name,
        phone: `${pick(PHONES)}${between(100000000, 999999999)}`,
        email: `${name.toLowerCase().replace(/\s+/g, '.')}@gmail.com`,
        address: `${city}, Nepal`,
        nationality: rnd() > 0.85 ? pick(['India', 'United States', 'Australia', 'United Kingdom', 'Germany', 'Japan']) : 'Nepal',
        notes: rnd() > 0.7 ? pick(['Repeat customer', 'Prefers vegetarian meals', 'VIP handling', 'Group booking contact', 'Honeymoon package enquiry']) : '',
        createdBy: admin._id,
        isDemo: true,
      })
    );
  }

  /* ---------------------------------------------------------------- tours */
  const tours = [];
  const MONTHS_BACK = 11;
  for (let i = 0; i < 22; i++) {
    const plan = DESTINATIONS[i % DESTINATIONS.length];
    const isFuture = i >= 18;
    const offset = isFuture ? between(3, 60) : between(5, MONTHS_BACK * 30);
    const departure = isFuture ? daysFromNow(offset) : daysAgo(offset);
    const ret = new Date(departure);
    ret.setDate(ret.getDate() + plan.days - 1);
    const status = isFuture ? 'upcoming' : rnd() > 0.9 ? 'cancelled' : 'completed';
    const travellers = between(4, 22);

    tours.push(
      await Tour.create({
        name: `${plan.name}${i >= 12 ? ' #' + (i - 11) : ''}`,
        destination: plan.dest,
        startLocation: 'Kathmandu',
        endLocation: 'Kathmandu',
        departureDate: departure,
        returnDate: ret,
        days: plan.days,
        nights: plan.nights,
        travellers,
        guide: pick(GUIDES),
        driver: pick(DRIVERS),
        vehicle: pick(VEHICLES),
        hotel: pick(HOTELS),
        meals: 'Breakfast, Lunch & Dinner included' + (plan.days > 7 ? ' (tea house / lodge)' : ' (hotel)'),
        description: `${plan.days} days ${plan.nights} nights ${plan.dest} program covering ${plan.spots.join(', ')}. All transfers, accommodation and guided sightseeing included.`,
        notes: i % 5 === 0 ? 'Group departure with 2 co-guides.' : '',
        status,
        createdBy: admin._id,
        isDemo: true,
      })
    );
  }

  /* ----------------------------------------------------- bookings + income */
  let incomeSeq = 0;
  const incomes = [];
  const bookings = [];

  async function addIncome(data) {
    incomeSeq += 1;
    const doc = await Income.create({ ...data, createdBy: admin._id, isDemo: true });
    incomes.push(doc);
    return doc;
  }

  for (const tour of tours) {
    if (tour.status === 'cancelled') continue;
    const plan = DESTINATIONS.find((p) => p.dest === tour.destination) || DESTINATIONS[0];
    const bookingCount = tour.travellers > 12 ? between(2, 4) : between(1, 3);
    const perPerson = plan.price;
    let remaining = tour.travellers;
    const departed = new Date(tour.departureDate) < new Date();

    for (let b = 0; b < bookingCount && remaining > 0; b++) {
      const people = b === bookingCount - 1 ? remaining : Math.max(1, Math.round(tour.travellers / bookingCount));
      remaining -= people;
      if (people <= 0) continue;

      const customer = pick(customers);
      const packagePrice = perPerson * people * (0.92 + rnd() * 0.16);
      const advanceRatio = pick([0.3, 0.4, 0.5, 0.5, 1.0]);
      const advance = Math.round((packagePrice * advanceRatio) / 100) * 100;
      const createdDate = new Date(tour.departureDate);
      createdDate.setDate(createdDate.getDate() - between(10, 45));

      const bookingId = `AHN-${String(++bookingSeq).padStart(4, '0')}`;
      const status = tour.status === 'completed' ? 'completed' : rnd() > 0.15 ? 'confirmed' : 'pending';

      const booking = await Booking.create({
        bookingId,
        customer: customer._id,
        tour: tour._id,
        destination: tour.destination,
        travelDate: tour.departureDate,
        people,
        packagePrice: Math.round(packagePrice),
        status,
        specialRequirements: rnd() > 0.75 ? pick(['Vegetarian meals', 'Window seats required', 'Need guide who speaks Hindi', 'Wheelchair accessible vehicle needed']) : '',
        notes: 'DEMO DATA',
        createdBy: admin._id,
        isDemo: true,
      });
      bookings.push(booking);

      if (advance > 0) {
        const inc = await addIncome({
          title: `Advance payment - ${bookingId}`,
          category: 'booking_advance',
          customer: customer._id,
          tour: tour._id,
          booking: booking._id,
          amount: advance,
          receivedAmount: advance,
          date: createdDate,
          method: pick(METHODS),
          reference: `TXN${between(100000, 999999)}`,
          description: `Advance received for ${bookingId} (${people} pax)`,
          autoGenerated: true,
        });
        booking.advanceIncome = inc._id;
        await booking.save();
      }

      // remaining payment after departure (or full settlement)
      const remainingAmount = Math.round(packagePrice - advance);
      if (remainingAmount > 0 && (departed || rnd() > 0.5)) {
        const settleDate = new Date(tour.departureDate);
        settleDate.setDate(settleDate.getDate() + between(0, Math.max(1, tour.days)));
        const fullyPaid = departed || rnd() > 0.45;
        const received = fullyPaid ? remainingAmount : Math.round((remainingAmount * pick([0.4, 0.5, 0.6])) / 100) * 100;
        await addIncome({
          title: fullyPaid ? `Full payment - ${bookingId}` : `Part payment - ${bookingId}`,
          category: fullyPaid ? 'full_payment' : 'tour_package',
          customer: customer._id,
          tour: tour._id,
          booking: booking._id,
          amount: remainingAmount,
          receivedAmount: received,
          date: settleDate,
          method: pick(METHODS),
          reference: `TXN${between(100000, 999999)}`,
          description: fullyPaid ? `Full settlement of ${bookingId}` : `Part settlement of ${bookingId}`,
          autoGenerated: false,
        });
      }
    }

    /* ------------------------------------------------------ tour expenses */
    if (tour.status !== 'upcoming') {
      const plans = EXPENSE_PLAN.slice(0, between(5, EXPENSE_PLAN.length));
      for (const p of plans) {
        const amount = between(p.min, p.max) * (plan.days > 7 ? 2 : 1);
        const paidFull = rnd() < p.payFull;
        const paidAmount = paidFull ? amount : Math.round((amount * pick([0.3, 0.5, 0.7])) / 100) * 100;
        const date = new Date(tour.departureDate);
        date.setDate(date.getDate() - between(0, 5));
        const supplier = pick(suppliers);
        const staffMember = p.category === 'guide' || p.category === 'driver' ? pick(staffDocs) : null;

        await Expense.create({
          title: `${p.label} ${tour.name}`,
          category: p.category,
          tour: tour._id,
          supplier: staffMember ? null : rnd() > 0.35 ? supplier._id : null,
          staff: staffMember?._id || null,
          amount,
          paidAmount,
          date,
          paidTo: staffMember ? staffMember.name : supplier.name,
          method: pick(METHODS),
          notes: 'DEMO DATA',
          createdBy: admin._id,
          isDemo: true,
        });
      }
    }
  }

  /* --------------------------------------- non-tour operating expenses */
  const operating = [
    { title: 'Monthly office rent - Thamel', category: 'office_rent', amount: 45000, months: 11 },
    { title: 'Facebook Ads - adventure campaigns', category: 'facebook_ads', amount: between(12000, 30000), months: 11 },
    { title: 'Google & marketing ads', category: 'marketing', amount: between(8000, 22000), months: 11 },
    { title: 'Website hosting & booking software', category: 'website_software', amount: between(3500, 9000), months: 11 },
    { title: 'Office equipment & maintenance', category: 'equipment', amount: between(4000, 15000), months: 6 },
    { title: 'Customer service & coordination', category: 'customer_service', amount: between(2500, 9000), months: 8 },
  ];

  for (const op of operating) {
    for (let m = 0; m < op.months; m++) {
      const date = daysAgo(m * 30 + between(0, 12));
      const amount = Math.round(op.amount * (0.85 + rnd() * 0.3));
      const partial = rnd() < 0.15;
      await Expense.create({
        title: op.title,
        category: op.category,
        amount,
        paidAmount: partial ? Math.round(amount / 2) : amount,
        date,
        paidTo: op.category === 'office_rent' ? 'Property Owner - Thamel' : pick(['Meta Ireland', 'Google Ireland', 'Himalayan IT Services', 'Nepal Telecom', 'Customer Desk']),
        method: rnd() > 0.5 ? 'bank' : 'esewa',
        notes: 'DEMO DATA - recurring operating cost',
        createdBy: admin._id,
        isDemo: true,
      });
    }
  }

  /* ------------------------------------------------------ staff salaries */
  for (const member of staffDocs) {
    for (let m = 0; m < 11; m++) {
      const date = daysAgo(m * 30 + between(1, 6));
      const bonus = rnd() > 0.85 ? between(2000, 8000) : 0;
      const amount = member.salary + bonus;
      await Expense.create({
        title: `Salary - ${member.name} (${member.position})`,
        category: 'salary',
        staff: member._id,
        amount,
        paidAmount: amount,
        date,
        paidTo: member.name,
        method: 'bank',
        notes: 'DEMO DATA - monthly salary',
        createdBy: admin._id,
        isDemo: true,
      });
    }
  }

  /* ------------------------------------- other business income streams */
  const otherIncomes = [
    { title: 'Transportation service - private hires', category: 'transportation', min: 15000, max: 48000 },
    { title: 'Hotel booking commission', category: 'hotel_commission', min: 5000, max: 18000 },
    { title: 'Travel arrangement - flight & visa service', category: 'travel_arrangement', min: 4000, max: 16000 },
    { title: 'Corporate group travel package', category: 'other', min: 60000, max: 180000 },
  ];
  for (let i = 0; i < 34; i++) {
    const o = pick(otherIncomes);
    const amount = between(o.min, o.max);
    const receivedRatio = rnd() > 0.2 ? 1 : pick([0.5, 0.7]);
    const customer = pick(customers);
    await addIncome({
      title: `${o.title} #${i + 1}`,
      category: o.category,
      customer: customer._id,
      tour: rnd() > 0.6 ? pick(tours)._id : null,
      amount,
      receivedAmount: Math.round(amount * receivedRatio),
      date: daysAgo(between(1, 330)),
      method: pick(METHODS),
      reference: `TXN${between(100000, 999999)}`,
      description: 'DEMO DATA - ancillary business income',
    });
  }

  /* --------------------------------------------------------------- stats */
  const maxBooking = await Booking.findOne().sort({ bookingId: -1 }).select('bookingId').lean();
  const maxSeq = maxBooking ? Number(String(maxBooking.bookingId).replace(/\D/g, '')) : 0;
  await Counter.updateOne({ key: 'booking' }, { $set: { seq: maxSeq } }, { upsert: true });
  const [incCount, expCount, bkCount] = await Promise.all([
    Income.countDocuments(),
    Expense.countDocuments(),
    Booking.countDocuments(),
  ]);
  console.log('[seed] Done.');
  console.log(`  users      : 2  (admin@adventurehunt.com / admin123, staff@adventurehunt.com / staff123)`);
  console.log(`  customers  : ${await Customer.countDocuments()}`);
  console.log(`  tours      : ${await Tour.countDocuments()}`);
  console.log(`  bookings   : ${bkCount}`);
  console.log(`  incomes    : ${incCount}`);
  console.log(`  expenses   : ${expCount}`);
  console.log(`  suppliers  : ${await Supplier.countDocuments()}`);
  console.log(`  staff      : ${await Staff.countDocuments()}`);
}

let bookingSeq = 0;

main()
  .then(() => disconnectDB())
  .catch(async (err) => {
    console.error('[seed] FAILED:', err);
    await disconnectDB();
    process.exit(1);
  });
