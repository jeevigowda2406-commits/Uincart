import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });

const mongoUri = new URL(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/unicart');
mongoUri.pathname = `/uc_p8_${randomUUID().replace(/-/g, '').slice(0, 16)}`;
process.env.MONGO_URI = mongoUri.toString();

let server;

async function request(baseUrl, path, { token, method = 'GET', body } = {}) {
  const isFormData = body instanceof FormData;
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(body && !isFormData && { 'Content-Type': 'application/json' }),
    },
    ...(body && { body: isFormData ? body : JSON.stringify(body) }),
  });
  return { status: response.status, data: await response.json() };
}

async function createProduct(Product, { name, stockQuantity, reservedQuantity = 0, isActive = true }) {
  const product = await Product.create({
    name,
    description: '',
    category: new mongoose.Types.ObjectId(),
    price: 10,
    image: '',
    stockQuantity,
    reservedQuantity,
    isActive,
  });
  return product._id;
}

async function createOrder(Order, { studentId, items, totalAmount, orderStatus, pickupCode }) {
  return Order.create({
    userId: studentId,
    items,
    totalAmount,
    pickupCode,
    orderStatus,
  });
}

async function run() {
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 });
  const [{ createApp }, { User }, { Order }, { Product }, { signToken }, { env }] = await Promise.all([
    import('../server.js'),
    import('../models/User.js'),
    import('../models/Order.js'),
    import('../models/Product.js'),
    import('../utils/token.js'),
    import('../config/env.js'),
  ]);
  await Promise.all([User.init(), Order.init(), Product.init()]);

  const student = await User.create({
    name: 'Phase 8 Student',
    usn: 'P8STUDENT',
    email: 'phase8-student@example.invalid',
    password: 'student-password',
    role: 'student',
  });
  await User.create({
    name: 'Inactive Phase 8 Student',
    usn: 'P8INACTIVE',
    email: 'phase8-inactive@example.invalid',
    password: 'student-password',
    role: 'student',
    isActive: false,
  });
  const admin = await User.create({
    name: 'Phase 8 Admin',
    usn: 'P8ADMIN',
    email: 'phase8-admin@example.invalid',
    password: 'admin-password',
    role: 'admin',
  });

  const notebookId = await createProduct(Product, {
    name: 'Fixture Notebook',
    stockQuantity: env.lowStockThreshold + 5,
    reservedQuantity: 5,
  });
  const penId = await createProduct(Product, {
    name: 'Fixture Pen',
    stockQuantity: 20,
  });
  await createProduct(Product, {
    name: 'Inactive Low Stock',
    stockQuantity: 1,
    isActive: false,
  });

  const orderItems = (product, name, quantity) => [
    { product, name, priceAtOrder: 10, quantity },
  ];
  await createOrder(Order, {
    studentId: student._id,
    items: orderItems(notebookId, 'Fixture Notebook', 2),
    totalAmount: 20,
    orderStatus: 'Placed',
    pickupCode: 'UC-81001',
  });
  await createOrder(Order, {
    studentId: student._id,
    items: orderItems(notebookId, 'Fixture Notebook', 1),
    totalAmount: 10,
    orderStatus: 'Ready',
    pickupCode: 'UC-81002',
  });
  await createOrder(Order, {
    studentId: student._id,
    items: [
      ...orderItems(notebookId, 'Fixture Notebook', 3),
      ...orderItems(penId, 'Fixture Pen', 2),
    ],
    totalAmount: 50,
    orderStatus: 'Collected',
    pickupCode: 'UC-81003',
  });
  const olderCollected = await createOrder(Order, {
    studentId: student._id,
    items: orderItems(penId, 'Fixture Pen', 3),
    totalAmount: 30,
    orderStatus: 'Collected',
    pickupCode: 'UC-81004',
  });
  await Order.collection.updateOne(
    { _id: olderCollected._id },
    { $set: { updatedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000) } }
  );
  await createOrder(Order, {
    studentId: student._id,
    items: orderItems(notebookId, 'Fixture Notebook', 100),
    totalAmount: 1000,
    orderStatus: 'Cancelled',
    pickupCode: 'UC-81005',
  });

  const studentToken = signToken(student);
  const adminToken = signToken(admin);
  server = createApp().listen(0);
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const statsResponse = await request(baseUrl, '/api/admin/stats', { token: adminToken });
  assert.equal(statsResponse.status, 200);
  const { stats } = statsResponse.data;
  assert.deepEqual(stats.summary, {
    totalOrders: 5,
    pendingOrders: 1,
    packingOrders: 0,
    needsAttention: 1,
    readyForPickup: 1,
    collectedOrders: 2,
    totalStudents: 2,
    activeStudents: 1,
    totalProducts: 2,
    lowStockItems: 1,
  });
  assert.deepEqual(
    Object.fromEntries(stats.ordersByStatus.map(({ status, count }) => [status, count])),
    { Placed: 1, Accepted: 0, Packing: 0, Ready: 1, Collected: 2, Cancelled: 1, Rejected: 0 }
  );
  assert.deepEqual(
    stats.mostOrderedProducts.map(({ name, quantity }) => [name, quantity]),
    [['Fixture Notebook', 6], ['Fixture Pen', 5]]
  );
  const todaySales = stats.salesSummary.find(
    (entry) => entry.date === new Date().toISOString().slice(0, 10)
  );
  assert.equal(todaySales.amount, 50, 'sales include only recently collected orders');
  assert.equal(stats.salesSummary.length, 7);
  assert.equal(stats.lowStockProducts.length, 1);
  assert.equal(stats.lowStockProducts[0].availableQuantity, env.lowStockThreshold);
  assert.equal(stats.lowStockThreshold, env.lowStockThreshold);

  const searchedUsers = await request(baseUrl, '/api/admin/users?q=P8STUDENT', {
    token: adminToken,
  });
  assert.equal(searchedUsers.status, 200);
  assert.equal(searchedUsers.data.users.length, 1);
  assert.equal(searchedUsers.data.users[0].usn, 'P8STUDENT');
  assert.equal('password' in searchedUsers.data.users[0], false);

  const selfDeactivation = await request(baseUrl, `/api/admin/users/${admin.id}/status`, {
    token: adminToken,
    method: 'PATCH',
    body: { isActive: false },
  });
  assert.equal(selfDeactivation.status, 400);

  const wrongPassword = await request(baseUrl, '/api/auth/change-password', {
    token: studentToken,
    method: 'PUT',
    body: { currentPassword: 'wrong-password', newPassword: 'updated-password' },
  });
  assert.equal(wrongPassword.status, 400);
  assert.match(wrongPassword.data.message, /Current password is incorrect/);
  const changedPassword = await request(baseUrl, '/api/auth/change-password', {
    token: studentToken,
    method: 'PUT',
    body: { currentPassword: 'student-password', newPassword: 'updated-password' },
  });
  assert.equal(changedPassword.status, 200);
  const savedStudent = await User.findById(student._id).select('+password');
  assert.equal(await savedStudent.comparePassword('updated-password'), true);
  assert.equal(await savedStudent.comparePassword('student-password'), false);

  const invalidAvatarForm = new FormData();
  invalidAvatarForm.append(
    'image',
    new Blob(['unsupported image'], { type: 'image/gif' }),
    'avatar.gif'
  );
  const invalidAvatar = await request(baseUrl, '/api/users/profile/avatar', {
    token: studentToken,
    method: 'POST',
    body: invalidAvatarForm,
  });
  assert.equal(invalidAvatar.status, 400);
  assert.match(invalidAvatar.data.message, /Only JPEG, PNG, and WebP/);

  const largeAvatarForm = new FormData();
  largeAvatarForm.append(
    'image',
    new Blob([new Uint8Array(5 * 1024 * 1024 + 1)], { type: 'image/jpeg' }),
    'too-large.jpg'
  );
  const largeAvatar = await request(baseUrl, '/api/users/profile/avatar', {
    token: studentToken,
    method: 'POST',
    body: largeAvatarForm,
  });
  assert.equal(largeAvatar.status, 413);

  const deactivation = await request(baseUrl, `/api/admin/users/${student.id}/status`, {
    token: adminToken,
    method: 'PATCH',
    body: { isActive: false },
  });
  assert.equal(deactivation.status, 200);
  const rejectedExistingToken = await request(baseUrl, '/api/auth/me', {
    token: studentToken,
  });
  assert.equal(rejectedExistingToken.status, 403);
  assert.match(rejectedExistingToken.data.message, /deactivated/i);

  console.log(
    'PASS: aggregated dashboard fixtures, collected-only sales, student search, self-deactivation guard, password change, avatar validation, and deactivated-token rejection.'
  );
}

try {
  await run();
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  if (mongoose.connection.readyState) {
    try {
      await mongoose.connection.dropDatabase();
    } catch (error) {
      console.error(`Temporary Phase 8 database cleanup failed: ${error.message}`);
      process.exitCode = 1;
    }
    await mongoose.disconnect();
  }
}
