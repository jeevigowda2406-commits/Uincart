import dotenv from 'dotenv';
import mongoose from 'mongoose';
import path from 'path';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';
import { connectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { Category } from '../models/Category.js';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { User } from '../models/User.js';

dotenv.config();

const ADMIN_CREDS = { ...env.admin, role: 'admin' };

const DEMO_STUDENTS = [
  {
    name: 'Aarav Mehta',
    usn: '1MS22CS042',
    email: 'aarav.mehta@campus.edu',
    phone: '9876501001',
    password: 'Student@2026',
    role: 'student',
  },
  {
    name: 'Ananya Sharma',
    usn: '1MS22EC019',
    email: 'ananya.sharma@campus.edu',
    phone: '9876501002',
    password: 'Student@2026',
    role: 'student',
  },
  {
    name: 'Rohan Kulkarni',
    usn: '1MS23CS084',
    email: 'rohan.kulkarni@campus.edu',
    phone: '9876501003',
    password: 'Student@2026',
    role: 'student',
  },
];

const CATEGORIES_DATA = [
  {
    name: 'Stationery & Academic',
    description: 'Notebooks, gel pens, calculators, graph sheets, and lab records.',
    image: '/images/prod_notebook.jpg',
  },
  {
    name: 'Medical Essentials',
    description: 'General non-prescription care: sanitizers, bandages, cotton, and masks.',
    image: '/images/prod_sanitizer.jpg',
  },
  {
    name: 'Healthy Snacks',
    description: 'Roasted makhana, trail almonds, protein granola bars, and juices.',
    image: '/images/prod_snacks.jpg',
  },
  {
    name: 'Daily Essentials',
    description: 'Insulated water bottles, foldable umbrellas, tissues, and locks.',
    image: '/images/prod_bottle.jpg',
  },
  {
    name: 'Electronics & Tech',
    description: 'USB-C charging cables, 64GB flash drives, earphones, and adapters.',
    image: '/images/prod_earphones.jpg',
  },
];

function buildProducts(catMap) {
  return [
    // Stationery & Academic (10 items)
    { name: 'Spiral Notebook & Gel Pen Set', description: '200 pages ruled A4 spiral notebook paired with 2 smooth black gel pens.', category: catMap['Stationery & Academic'], price: 120, stockQuantity: 42, reservedQuantity: 4, image: '/images/prod_notebook.jpg', isFeatured: true },
    { name: 'Scientific Calculator FX-991EX', description: 'Exam-approved 552-function non-programmable scientific calculator.', category: catMap['Stationery & Academic'], price: 1150, stockQuantity: 6, reservedQuantity: 2, image: '/images/prod_calculator.jpg', isFeatured: true },
    { name: 'Classmate A4 Unruled Register (300p)', description: 'Thick 70 GSM bright paper register for engineering lectures.', category: catMap['Stationery & Academic'], price: 95, stockQuantity: 55, reservedQuantity: 0, image: '/images/prod_notebook.jpg' },
    { name: 'Blue & Black Ballpoint Pen Pack (10s)', description: 'Low-viscosity smudge-free ballpoint pens for exams.', category: catMap['Stationery & Academic'], price: 80, stockQuantity: 70, reservedQuantity: 0, image: '/images/prod_notebook.jpg' },
    { name: 'Engineering Graph Book (A4, 60p)', description: 'Millimeter-grid graph sheets bound for lab plots.', category: catMap['Stationery & Academic'], price: 55, stockQuantity: 34, reservedQuantity: 0, image: '/images/prod_notebook.jpg' },
    { name: 'Hardbound Lab Record Book (200p)', description: 'Ruled + blank alternating pages for physics & chemistry labs.', category: catMap['Stationery & Academic'], price: 140, stockQuantity: 25, reservedQuantity: 0, image: '/images/prod_notebook.jpg' },
    { name: 'Pastel Highlighter Set (5 Colors)', description: 'Chisel-tip quick-dry highlighters for textbook notes.', category: catMap['Stationery & Academic'], price: 110, stockQuantity: 9, reservedQuantity: 0, image: '/images/prod_notebook.jpg' },
    { name: 'Transparent Exam Clipboard', description: 'Shatter-resistant acrylic exam board with steel clip.', category: catMap['Stationery & Academic'], price: 135, stockQuantity: 18, reservedQuantity: 0, image: '/images/prod_notebook.jpg' },
    { name: 'Mechanical Pencil 0.7mm + Leads', description: 'Ergonomic grip mechanical pencil with 2B lead tube.', category: catMap['Stationery & Academic'], price: 75, stockQuantity: 48, reservedQuantity: 0, image: '/images/prod_notebook.jpg' },
    { name: 'Sticky Notes & Index Tabs Combo', description: '3x3 neon sticky pad + 100 arrow page flags.', category: catMap['Stationery & Academic'], price: 60, stockQuantity: 0, reservedQuantity: 0, image: '/images/prod_notebook.jpg' },

    // Medical Essentials (8 items, non-prescription only)
    { name: 'Pocket Hand Sanitizer & Bandage Pack', description: '100ml 70% alcohol gel sanitizer + 10 waterproof adhesive bandages.', category: catMap['Medical Essentials'], price: 95, stockQuantity: 32, reservedQuantity: 2, image: '/images/prod_sanitizer.jpg', isFeatured: false },
    { name: '3-Ply Disposable Face Masks (Pack of 20)', description: 'Breathable melt-blown filter masks with soft earloops.', category: catMap['Medical Essentials'], price: 120, stockQuantity: 45, reservedQuantity: 0, image: '/images/prod_sanitizer.jpg' },
    { name: 'Antiseptic Cotton Roll (50g)', description: 'Sterile absorbent surgical cotton for minor first aid.', category: catMap['Medical Essentials'], price: 45, stockQuantity: 24, reservedQuantity: 0, image: '/images/prod_sanitizer.jpg' },
    { name: 'Crepe Compression Bandage (6cm)', description: 'Elasticated washable support wrap for sports sprains.', category: catMap['Medical Essentials'], price: 85, stockQuantity: 8, reservedQuantity: 0, image: '/images/prod_sanitizer.jpg' },
    { name: 'Antiseptic Wet Wipes (30 Sheets)', description: 'Skin-safe alcohol-free disinfecting wipes.', category: catMap['Medical Essentials'], price: 65, stockQuantity: 29, reservedQuantity: 0, image: '/images/prod_sanitizer.jpg' },
    { name: 'Digital Forehead Thermometer', description: 'Contactless 1-second fever screening thermometer.', category: catMap['Medical Essentials'], price: 699, stockQuantity: 5, reservedQuantity: 0, image: '/images/prod_thermometer.jpg' },
    { name: 'Lip Balm SPF 15 Unscented', description: 'Hydrating beeswax lip care for dry campus winters.', category: catMap['Medical Essentials'], price: 99, stockQuantity: 21, reservedQuantity: 0, image: '/images/prod_lipbalm.jpg' },
    { name: 'Instant Cooling Gel Patch (2s)', description: 'Soothing hydrogel patch for long study days.', category: catMap['Medical Essentials'], price: 110, stockQuantity: 0, reservedQuantity: 0, image: '/images/prod_coolpatch.jpg' },

    // Healthy Snacks (9 items)
    { name: 'Roasted Makhana & Granola Pack', description: 'Peri-peri foxnuts + no-added-sugar oat granola bar.', category: catMap['Healthy Snacks'], price: 65, stockQuantity: 56, reservedQuantity: 4, image: '/images/prod_snacks.jpg', isFeatured: true },
    { name: 'California Roasted Almonds (100g)', description: 'Lightly salted dry-roasted almonds in resealable pouch.', category: catMap['Healthy Snacks'], price: 145, stockQuantity: 30, reservedQuantity: 0, image: '/images/prod_snacks.jpg' },
    { name: 'Protein Granola Bar (Dark Cocoa)', description: '10g plant protein, oats, chia seeds, and dark chocolate.', category: catMap['Healthy Snacks'], price: 50, stockQuantity: 64, reservedQuantity: 0, image: '/images/prod_snacks.jpg' },
    { name: 'Trail Mix: Seeds & Cranberries (120g)', description: 'Pumpkin seeds, sunflower seeds, cashews, and dried cranberries.', category: catMap['Healthy Snacks'], price: 130, stockQuantity: 22, reservedQuantity: 0, image: '/images/prod_snacks.jpg' },
    { name: 'Baked Ragi Chips (60g)', description: 'Crisp finger-millet chips with classic herbs.', category: catMap['Healthy Snacks'], price: 40, stockQuantity: 44, reservedQuantity: 0, image: '/images/prod_snacks.jpg' },
    { name: 'Cold-Pressed Valencia Orange Juice (250ml)', description: '100% fruit juice with zero added sugar.', category: catMap['Healthy Snacks'], price: 70, stockQuantity: 18, reservedQuantity: 0, image: '/images/prod_snacks.jpg' },
    { name: 'Unsweetened Peanut Butter Jar (200g)', description: 'High-protein crunchy roasted peanut spread for hostel rooms.', category: catMap['Healthy Snacks'], price: 160, stockQuantity: 7, reservedQuantity: 0, image: '/images/prod_snacks.jpg' },
    { name: 'Roasted Chana Jor Garam (80g)', description: 'Spiced high-fiber roasted chickpea snack.', category: catMap['Healthy Snacks'], price: 35, stockQuantity: 50, reservedQuantity: 0, image: '/images/prod_snacks.jpg' },
    { name: 'Matcha Green Tea Bags (15s)', description: 'Antioxidant-rich green tea sachets for late-night prep.', category: catMap['Healthy Snacks'], price: 150, stockQuantity: 12, reservedQuantity: 0, image: '/images/prod_snacks.jpg' },

    // Daily Essentials (8 items)
    { name: 'Insulated Stainless Steel Bottle (750ml)', description: 'Double-wall vacuum flask keeps water cold 24h or hot 12h.', category: catMap['Daily Essentials'], price: 399, stockQuantity: 22, reservedQuantity: 0, image: '/images/prod_bottle.jpg' },
    { name: 'Foldable Campus Umbrella (Navy)', description: 'Compact windproof 3-fold umbrella with protective sleeve.', category: catMap['Daily Essentials'], price: 275, stockQuantity: 5, reservedQuantity: 2, image: '/images/prod_umbrella.jpg' },
    { name: 'Pocket Facial Tissues (Pack of 4)', description: 'Ultra-soft 3-ply virgin pulp pocket tissue packs.', category: catMap['Daily Essentials'], price: 60, stockQuantity: 48, reservedQuantity: 0, image: '/images/prod_bottle.jpg' },
    { name: 'Brass Hostel Padlock (40mm)', description: 'Heavy-duty locker padlock with 3 keys.', category: catMap['Daily Essentials'], price: 180, stockQuantity: 15, reservedQuantity: 0, image: '/images/prod_bottle.jpg' },
    { name: 'Microfiber Quick-Dry Gym Towel', description: 'Lightweight compact towel for campus sports complex.', category: catMap['Daily Essentials'], price: 220, stockQuantity: 19, reservedQuantity: 0, image: '/images/prod_bottle.jpg' },
    { name: 'Canvas Tote Bag (UniCart Edition)', description: 'Heavy 12oz cotton tote fits 15.6" laptop and textbooks.', category: catMap['Daily Essentials'], price: 249, stockQuantity: 27, reservedQuantity: 0, image: '/images/prod_umbrella.jpg' },
    { name: 'Travel Laundry Mesh Bag', description: 'Zippered protective wash bag for hostel laundry.', category: catMap['Daily Essentials'], price: 110, stockQuantity: 9, reservedQuantity: 0, image: '/images/prod_bottle.jpg' },
    { name: 'Collapsible Lunch Box (800ml)', description: 'BPA-free food-grade silicone container.', category: catMap['Daily Essentials'], price: 290, stockQuantity: 0, reservedQuantity: 0, image: '/images/prod_bottle.jpg' },

    // Electronics & Tech (7 items)
    { name: 'TWS Earbuds + Braided USB-C Cable', description: '24h total playback wireless earbuds with 1.5m braided USB-C cable.', category: catMap['Electronics & Tech'], price: 899, stockQuantity: 16, reservedQuantity: 0, image: '/images/prod_earphones.jpg', isFeatured: true },
    { name: '64GB USB 3.2 Metal Flash Drive', description: 'High-speed key-ring metal pen drive for project submissions.', category: catMap['Electronics & Tech'], price: 499, stockQuantity: 21, reservedQuantity: 0, image: '/images/prod_usb.jpg' },
    { name: '60W Braided USB-C to USB-C Cable (1.5m)', description: 'Fast-charging nylon-braided PD cable.', category: catMap['Electronics & Tech'], price: 249, stockQuantity: 35, reservedQuantity: 0, image: '/images/prod_earphones.jpg' },
    { name: 'Wired In-Ear Earphones with Mic', description: '3.5mm jack earphones for online lectures and calls.', category: catMap['Electronics & Tech'], price: 299, stockQuantity: 24, reservedQuantity: 0, image: '/images/prod_earphones.jpg' },
    { name: 'USB-C to 3.5mm Audio Adapter', description: 'DAC-enabled audio dongle for modern phones & laptops.', category: catMap['Electronics & Tech'], price: 199, stockQuantity: 10, reservedQuantity: 0, image: '/images/prod_usb.jpg' },
    { name: '20W Compact USB-C Wall Charger', description: 'BIS-certified fast adapter with surge protection.', category: catMap['Electronics & Tech'], price: 549, stockQuantity: 14, reservedQuantity: 0, image: '/images/prod_earphones.jpg' },
    { name: '4-Port USB 3.0 Slim Hub', description: 'Plug-and-play laptop USB splitter for lab sessions.', category: catMap['Electronics & Tech'], price: 399, stockQuantity: 6, reservedQuantity: 0, image: '/images/prod_usb.jpg' },
  ];
}

export async function seedData() {
  if (![ADMIN_CREDS.name, ADMIN_CREDS.usn, ADMIN_CREDS.email, ADMIN_CREDS.password].every((value) => value?.trim())) {
    throw new Error('ADMIN_NAME, ADMIN_USN, ADMIN_EMAIL and ADMIN_PASSWORD must be set before running the seed script.');
  }

  console.log('[Seed] Upserting demo accounts, categories, products and orders...');
  const upsertUser = async (data, syncPassword = false) => {
    const existing = await User.findOne({ $or: [{ email: data.email }, { usn: data.usn }] }).select('+password');
    if (existing) {
      const { password: _password, ...profile } = data;
      await User.updateOne({ _id: existing._id }, { $set: profile });
      if (syncPassword && !(await bcrypt.compare(data.password, existing.password))) {
        const password = await bcrypt.hash(data.password, 10);
        await User.updateOne({ _id: existing._id }, { $set: { password } });
      }
      return User.findById(existing._id);
    }
    const password = await bcrypt.hash(data.password, 10);
    await User.updateOne({ email: data.email }, { $setOnInsert: { ...data, password } }, { upsert: true });
    return User.findOne({ email: data.email });
  };
  const admin = await upsertUser(ADMIN_CREDS, true);
  const students = await Promise.all(DEMO_STUDENTS.map(upsertUser));
  const demoStudent = env.localDemoStudent;
  const demoStudentFields = [demoStudent.name, demoStudent.usn, demoStudent.email, demoStudent.password];
  if (demoStudentFields.some(Boolean) && !demoStudentFields.every((value) => value?.trim())) {
    throw new Error('Set all LOCAL_DEMO_STUDENT_NAME, LOCAL_DEMO_STUDENT_USN, LOCAL_DEMO_STUDENT_EMAIL and LOCAL_DEMO_STUDENT_PASSWORD values, or leave them all empty.');
  }
  if (demoStudentFields.every((value) => value?.trim())) {
    students.push(await upsertUser(demoStudent, true));
  }

  const categories = await Promise.all(CATEGORIES_DATA.map(async (category) => {
    await Category.updateOne({ name: category.name }, { $setOnInsert: category }, { upsert: true });
    return Category.findOne({ name: category.name });
  }));
  const catMap = Object.fromEntries(categories.map((c) => [c.name, c._id]));

  const productData = buildProducts(catMap);
  for (const product of productData) {
    const { category, image, ...insertFields } = product;
    await Product.updateOne({ name: product.name }, { $setOnInsert: insertFields, $set: { category, image } }, { upsert: true });
  }
  const products = await Product.find({ name: { $in: productData.map(({ name }) => name) } });
  const productsByName = new Map(products.map((product) => [product.name, product]));

  // Sample orders in different statuses
  const notebook = productsByName.get('Spiral Notebook & Gel Pen Set');
  const calc = productsByName.get('Scientific Calculator FX-991EX');
  const snacks = productsByName.get('Roasted Makhana & Granola Pack');
  const sanitizer = productsByName.get('Pocket Hand Sanitizer & Bandage Pack');

  const sampleOrders = [
    {
      userId: students[0]._id,
      items: [
        { product: notebook._id, name: notebook.name, priceAtOrder: notebook.price, quantity: 1 },
        { product: snacks._id, name: snacks.name, priceAtOrder: snacks.price, quantity: 2 },
        { product: sanitizer._id, name: sanitizer.name, priceAtOrder: sanitizer.price, quantity: 1 },
      ],
      totalAmount: notebook.price + snacks.price * 2 + sanitizer.price,
      pickupCode: 'UC-48291',
      orderStatus: 'Ready',
      paymentMethod: 'Pay at Counter',
      paymentStatus: 'Pending',
      statusHistory: [
        { status: 'Placed', by: students[0]._id },
        { status: 'Accepted', by: admin._id },
        { status: 'Packing', by: admin._id },
        { status: 'Ready', by: admin._id },
      ],
    },
    {
      userId: students[1]._id,
      items: [
        { product: calc._id, name: calc.name, priceAtOrder: calc.price, quantity: 1 },
      ],
      totalAmount: calc.price,
      pickupCode: 'UC-73104',
      orderStatus: 'Packing',
      paymentMethod: 'Pay at Counter',
      paymentStatus: 'Pending',
      statusHistory: [
        { status: 'Placed', by: students[1]._id },
        { status: 'Accepted', by: admin._id },
        { status: 'Packing', by: admin._id },
      ],
    },
    {
      userId: students[2]._id,
      items: [
        { product: notebook._id, name: notebook.name, priceAtOrder: notebook.price, quantity: 2 },
      ],
      totalAmount: notebook.price * 2,
      pickupCode: 'UC-19582',
      orderStatus: 'Placed',
      paymentMethod: 'Pay at Counter',
      paymentStatus: 'Pending',
      statusHistory: [{ status: 'Placed', by: students[2]._id }],
    },
  ];
  for (const order of sampleOrders) {
    await Order.updateOne({ pickupCode: order.pickupCode }, { $setOnInsert: order }, { upsert: true });
  }

  console.log('\n=== UniCart Seed Complete ===');
  console.log(`Categories: ${categories.length} available`);
  console.log(`Products:   ${products.length} available`);
  console.log(`Students:   ${students.length}`);
  console.log('Admin account created.');
  console.log('=============================\n');
  return { categories: categories.length, products: products.length, students: students.length };
}

async function runSeed() {
  try {
    await connectDB();
    await seedData();
  } catch (error) {
    console.error(`[Seed] Failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runSeed();
}
