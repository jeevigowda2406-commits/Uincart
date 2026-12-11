import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });

const mongoUri = new URL(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/unicart');
mongoUri.pathname = `/uc_p6_${randomUUID().replace(/-/g, '').slice(0, 16)}`;
process.env.MONGO_URI = mongoUri.toString();

let server;

async function request(baseUrl, path, { token, method = 'GET', body } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(body && { 'Content-Type': 'application/json' }),
    },
    ...(body && { body: JSON.stringify(body) }),
  });
  return { status: response.status, data: await response.json() };
}

function historyFor(status, studentId, adminId) {
  const statuses = ['Placed', 'Accepted', 'Packing', 'Ready', 'Collected'];
  const end = statuses.indexOf(status);
  return statuses.slice(0, end + 1).map((entry, index) => ({
    status: entry,
    by: index === 0 ? studentId : adminId,
    at: new Date(Date.now() - (end - index) * 1000),
  }));
}

async function createProduct(Product, name, reservedQuantity) {
  return Product.create({
    name,
    description: '',
    category: new mongoose.Types.ObjectId(),
    price: 20,
    image: '',
    stockQuantity: 10,
    reservedQuantity,
    isActive: true,
  });
}

async function createOrder(Order, { studentId, productId, status = 'Placed', code, quantity = 1 }) {
  return Order.create({
    userId: studentId,
    items: [{ product: productId, name: 'Phase 6 test item', priceAtOrder: 20, quantity }],
    totalAmount: quantity * 20,
    pickupCode: code,
    orderStatus: status,
    paymentMethod: 'Pay at Counter',
    paymentStatus: 'Pending',
    statusHistory: historyFor(status, studentId),
  });
}

async function run() {
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 });
  const [{ createApp }, { User }, { Order }, { Product }, { signToken }] = await Promise.all([
    import('../server.js'),
    import('../models/User.js'),
    import('../models/Order.js'),
    import('../models/Product.js'),
    import('../utils/token.js'),
  ]);
  await Promise.all([User.init(), Order.init(), Product.init()]);

  const student = await User.create({
    name: 'Phase 6 Student',
    usn: 'P6STUDENT',
    email: 'phase6-student@example.invalid',
    password: 'student-password',
    role: 'student',
  });
  const otherStudent = await User.create({
    name: 'Phase 6 Other Student',
    usn: 'P6OTHER',
    email: 'phase6-other@example.invalid',
    password: 'student-password',
    role: 'student',
  });
  const admin = await User.create({
    name: 'Phase 6 Admin',
    usn: 'P6ADMIN',
    email: 'phase6-admin@example.invalid',
    password: 'admin-password',
    role: 'admin',
  });
  const studentToken = signToken(student);
  const otherStudentToken = signToken(otherStudent);
  const adminToken = signToken(admin);

  const placedProduct = await createProduct(Product, 'Student Cancellation Stock', 2);
  const rejectedProduct = await createProduct(Product, 'Rejected Order Stock', 3);
  const acceptedProduct = await createProduct(Product, 'Accepted Cancellation Stock', 1);
  const workflowProduct = await createProduct(Product, 'Order Workflow Stock', 1);

  const placedOrder = await createOrder(Order, {
    studentId: student._id,
    productId: placedProduct._id,
    code: 'UC-61001',
    quantity: 2,
  });
  const rejectedOrder = await createOrder(Order, {
    studentId: student._id,
    productId: rejectedProduct._id,
    code: 'UC-61002',
  });
  const acceptedOrder = await createOrder(Order, {
    studentId: student._id,
    productId: acceptedProduct._id,
    code: 'UC-61003',
  });
  const workflowOrder = await createOrder(Order, {
    studentId: student._id,
    productId: workflowProduct._id,
    code: 'UC-61004',
  });

  server = createApp().listen(0);
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const forbiddenAdminAction = await request(
    baseUrl,
    `/api/admin/orders/${workflowOrder.id}/status`,
    { token: studentToken, method: 'PATCH', body: { status: 'Accepted' } }
  );
  assert.equal(forbiddenAdminAction.status, 403);

  const invalidTransition = await request(
    baseUrl,
    `/api/admin/orders/${workflowOrder.id}/status`,
    { token: adminToken, method: 'PATCH', body: { status: 'Packing' } }
  );
  assert.equal(invalidTransition.status, 400);
  assert.match(invalidTransition.data.message, /cannot transition from Placed to Packing/);
  assert.equal((await Order.findById(workflowOrder._id)).orderStatus, 'Placed');

  const cancelled = await request(baseUrl, `/api/orders/${placedOrder.id}/cancel`, {
    token: studentToken,
    method: 'PATCH',
  });
  assert.equal(cancelled.status, 200);
  assert.equal(cancelled.data.order.orderStatus, 'Cancelled');
  assert.equal((await Product.findById(placedProduct._id)).reservedQuantity, 0);

  const rejected = await request(
    baseUrl,
    `/api/admin/orders/${rejectedOrder.id}/status`,
    { token: adminToken, method: 'PATCH', body: { status: 'Rejected' } }
  );
  assert.equal(rejected.status, 200);
  assert.equal(rejected.data.order.orderStatus, 'Rejected');
  assert.equal((await Product.findById(rejectedProduct._id)).reservedQuantity, 2);

  const accepted = await request(
    baseUrl,
    `/api/admin/orders/${acceptedOrder.id}/status`,
    { token: adminToken, method: 'PATCH', body: { status: 'Accepted' } }
  );
  assert.equal(accepted.status, 200);
  const acceptedCancellation = await request(
    baseUrl,
    `/api/orders/${acceptedOrder.id}/cancel`,
    { token: studentToken, method: 'PATCH' }
  );
  assert.equal(acceptedCancellation.status, 200);
  assert.equal(acceptedCancellation.data.order.orderStatus, 'Cancelled');
  assert.equal((await Product.findById(acceptedProduct._id)).reservedQuantity, 0);

  for (const status of ['Accepted', 'Packing', 'Ready']) {
    const transition = await request(
      baseUrl,
      `/api/admin/orders/${workflowOrder.id}/status`,
      { token: adminToken, method: 'PATCH', body: { status } }
    );
    assert.equal(transition.status, 200);
    assert.equal(transition.data.order.orderStatus, status);
  }
  const cancelReadyOrder = await request(baseUrl, `/api/orders/${workflowOrder.id}/cancel`, {
    token: studentToken,
    method: 'PATCH',
  });
  assert.equal(cancelReadyOrder.status, 400);
  assert.equal((await Product.findById(workflowProduct._id)).reservedQuantity, 1);

  const otherStudentOrder = await request(baseUrl, `/api/orders/${placedOrder.id}`, {
    token: otherStudentToken,
  });
  assert.equal(otherStudentOrder.status, 404, 'students must not read another student’s order');
  const ownOrders = await request(baseUrl, '/api/orders/mine', { token: studentToken });
  assert.equal(ownOrders.status, 200);
  assert.equal(ownOrders.data.orders.length, 4);

  console.log(
    'PASS: role-protected order actions, legal/invalid transitions, student cancellations, admin rejection, reservation release, and order ownership.'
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
      console.error(`Temporary Phase 6 database cleanup failed: ${error.message}`);
      process.exitCode = 1;
    }
    await mongoose.disconnect();
  }
}
