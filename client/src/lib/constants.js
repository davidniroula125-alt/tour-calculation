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

export const INCOME_CATEGORIES = [
  { value: 'tour_package', label: 'Tour Package Payment' },
  { value: 'booking_advance', label: 'Customer Booking Advance' },
  { value: 'full_payment', label: 'Full Customer Payment' },
  { value: 'transportation', label: 'Transportation Service' },
  { value: 'hotel_commission', label: 'Hotel Booking Commission' },
  { value: 'travel_arrangement', label: 'Travel Arrangement' },
  { value: 'other', label: 'Other Business Income' },
];

export const PAYMENT_METHODS = [
  { value: 'cash', label: 'Cash' },
  { value: 'bank', label: 'Bank Transfer' },
  { value: 'esewa', label: 'eSewa' },
  { value: 'khalti', label: 'Khalti' },
  { value: 'fonepay', label: 'Fonepay' },
  { value: 'other', label: 'Other' },
];

export const SUPPLIER_TYPES = [
  { value: 'hotel', label: 'Hotel Owner' },
  { value: 'vehicle', label: 'Vehicle Rental Company' },
  { value: 'restaurant', label: 'Restaurant' },
  { value: 'tour_service', label: 'Tour Service Provider' },
  { value: 'other', label: 'Other Vendor' },
];

export const DOCUMENT_TYPES = [
  { value: 'receipt', label: 'Customer Payment Receipt' },
  { value: 'hotel_bill', label: 'Hotel Bill' },
  { value: 'fuel_bill', label: 'Fuel Bill' },
  { value: 'vehicle_bill', label: 'Vehicle Rental Bill' },
  { value: 'restaurant_bill', label: 'Restaurant Bill' },
  { value: 'supplier_invoice', label: 'Supplier Invoice' },
  { value: 'other', label: 'Other Business Document' },
];

export const STAFF_POSITIONS = [
  'Operations Manager', 'Accountant', 'Senior Tour Guide', 'Tour Guide', 'Assistant Guide',
  'Senior Driver', 'Driver', 'Sales & Booking Executive', 'Marketing Executive',
  'Customer Support', 'Receptionist', 'Porter', 'Cook',
];

export const labelOf = (list, value) => list.find((x) => x.value === value)?.label || value || '-';
