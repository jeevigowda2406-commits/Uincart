import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });

const mongoUri = new URL(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/unicart');
mongoUri.pathname = `/uc_p7_${randomUUID().replace(/-/g, '').slice(0, 16)}`;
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

async function createProduct(Product, categoryId, stockQuantity, reservedQuantity) {
  const result = await Product.collection.insertOne({
    name: 'Phase 7 test item',
    description: '',
    category: categoryId,
    price: 10,
    image: '',
    stockQuantity,
    reservedQuantity,
    isActive: true,
    isFeatured: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  return result.insertedId;
}

async function createOrder(Order, { studentId, adminId, productId, status, code, quantity = 1 }) {
  return Order.create({
    userId: studentId,
    items: [{ product: productId, name: 'Phase 7 test item', priceAtOrder: 10, quantity }],
    totalAmount: quantity * 10,
    pickupCode: code,
    orderStatus: status,
    statusHistory: historyFor(status, studentId, adminId),
  });
}

async function run() {
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 });
  const [
    { createApp },
    { User },
    { Order },
    { Product },
    { Notification },
    { signToken },
  ] = await Promise.all([
    import('../server.js'),
    import('../models/User.js'),
    import('../models/Order.js'),
    import('../models/Product.js'),
    import('../models/Notification.js'),
    import('../utils/token.js'),
  ]);
  await Promise.all([User.init(), Order.init(), Product.init(), Notification.init()]);

  const studentId = new mongoose.Types.ObjectId();
  const adminId = new mongoose.Types.ObjectId();
  await User.collection.insertMany([
    {
      _id: studentId,
      name: 'Phase 7 Student',
      usn: 'P7STUDENT',
      email: 'phase7-student@example.invalid',
      password: 'test-only',
      role: 'student',
      isActive: true,
    },
    {
      _id: adminId,
      name: 'Phase 7 Admin',
      usn: 'P7ADMIN',
      email: 'phase7-admin@example.invalid',
      password: 'test-only',
      role: 'admin',
      isActive: true,
    },
  ]);

  const studentToken = signToken({ _id: studentId, role: 'student', usn: 'P7STUDENT' });
  const adminToken = signToken({ _id: adminId, role: 'admin', usn: 'P7ADMIN' });
  const categoryId = new mongoose.Types.ObjectId();
  const collectionProductId = await createProduct(Product, categoryId, 10, 2);
  const notificationProductId = await createProduct(Product, categoryId, 5, 1);

  const collectedOrder = await createOrder(Order, {
    studentId,
    adminId,
    productId: collectionProductId,
    status: 'Ready',
    code: 'UC-10004',
    quantity: 2,
  });
  const alreadyCollectedOrder = await createOrder(Order, {
    studentId,
    adminId,
    productId: collectionProductId,
    status: 'Collected',
    code: 'UC-10002',
  });
  const placedOrder = await createOrder(Order, {
    studentId,
    adminId,
    productId: collectionProductId,
    status: 'Placed',
    code: 'UC-10003',
  });
  const packingOrder = await createOrder(Order, {
    studentId,
    adminId,
    productId: notificationProductId,
    status: 'Packing',
    code: 'UC-10005',
  });

  server = createApp().listen(0);
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const forbiddenVerify = await request(baseUrl, '/api/admin/orders/verify-code', {
    token: studentToken,
    method: 'POST',
    body: { pickupCode: 'UC-10004' },
  });
  assert.equal(forbiddenVerify.status, 403, 'students must not verify pickup codes');

  const invalidFormat = await request(baseUrl, '/api/admin/orders/verify-code', {
    token: adminToken,
    method: 'POST',
    body: { pickupCode: 'not-a-code' },
  });
  assert.equal(invalidFormat.status, 400);
  const unknownCode = await request(baseUrl, '/api/admin/orders/verify-code', {
    token: adminToken,
    method: 'POST',
    body: { pickupCode: 'UC-99999' },
  });
  assert.equal(unknownCode.status, 404);
  assert.match(unknownCode.data.message, /No order was found/);

  const alreadyCollected = await request(baseUrl, '/api/admin/orders/verify-code', {
    token: adminToken,
    method: 'POST',
    body: { pickupCode: 'UC-10002' },
  });
  assert.equal(alreadyCollected.status, 409);
  assert.match(alreadyCollected.data.message, /already been collected/);

  const notReady = await request(baseUrl, '/api/admin/orders/verify-code', {
    token: adminToken,
    method: 'POST',
    body: { pickupCode: 'UC-10003' },
  });
  assert.equal(notReady.status, 409);
  assert.match(notReady.data.message, /not ready for collection/);

  const verified = await request(baseUrl, '/api/admin/orders/verify-code', {
    token: adminToken,
    method: 'POST',
    body: { pickupCode: 'uc-10004' },
  });
  assert.equal(verified.status, 200);
  assert.equal(verified.data.order._id, collectedOrder.id);

  const forbiddenConfirm = await request(
    baseUrl,
    `/api/admin/orders/${collectedOrder.id}/confirm-collection`,
    { token: studentToken, method: 'POST', body: { pickupCode: 'UC-10004' } }
  );
  assert.equal(forbiddenConfirm.status, 403, 'students must not confirm collections');

  const mismatchedCode = await request(
    baseUrl,
    `/api/admin/orders/${collectedOrder.id}/confirm-collection`,
    { token: adminToken, method: 'POST', body: { pickupCode: 'UC-99999' } }
  );
  assert.equal(mismatchedCode.status, 400);
  assert.match(mismatchedCode.data.message, /does not match this order/);

  const concurrentResults = await Promise.all([
    request(baseUrl, `/api/admin/orders/${collectedOrder.id}/confirm-collection`, {
      token: adminToken,
      method: 'POST',
      body: { pickupCode: 'UC-10004' },
    }),
    request(baseUrl, `/api/admin/orders/${collectedOrder.id}/confirm-collection`, {
      token: adminToken,
      method: 'POST',
      body: { pickupCode: 'UC-10004' },
    }),
  ]);
  assert.deepEqual(
    concurrentResults.map((result) => result.status).sort(),
    [200, 409],
    'exactly one concurrent collection confirmation must succeed'
  );

  const collectedProduct = await Product.findById(collectionProductId);
  assert.equal(collectedProduct.stockQuantity, 8);
  assert.equal(collectedProduct.reservedQuantity, 0);
  const savedOrder = await Order.findById(collectedOrder.id);
  assert.equal(savedOrder.orderStatus, 'Collected');
  assert.equal(savedOrder.statusHistory.filter((entry) => entry.status === 'Collected').length, 1);

  const verifyAfterCollection = await request(baseUrl, '/api/admin/orders/verify-code', {
    token: adminToken,
    method: 'POST',
    body: { pickupCode: 'UC-10004' },
  });
  assert.equal(verifyAfterCollection.status, 409);
  assert.match(verifyAfterCollection.data.message, /already been collected/);

  const readyResponse = await request(
    baseUrl,
    `/api/admin/orders/${packingOrder.id}/status`,
    { token: adminToken, method: 'PATCH', body: { status: 'Ready' } }
  );
  assert.equal(readyResponse.status, 200);
  const readyNotifications = await Notification.find({
    userId: studentId,
    orderId: packingOrder._id,
  });
  assert.equal(readyNotifications.length, 1);
  assert.match(readyNotifications[0].message, /ready for pickup/);

  const forbiddenNotifications = await request(baseUrl, '/api/notifications', {
    token: adminToken,
  });
  assert.equal(forbiddenNotifications.status, 403);

  const notificationList = await request(baseUrl, '/api/notifications', {
    token: studentToken,
  });
  assert.equal(notificationList.status, 200);
  assert.equal(notificationList.data.unreadCount, 1);
  const notificationId = notificationList.data.notifications[0]._id;

  const markedRead = await request(baseUrl, `/api/notifications/${notificationId}`, {
    token: studentToken,
    method: 'PATCH',
    body: { isRead: true },
  });
  assert.equal(markedRead.data.unreadCount, 0);
  const markedUnread = await request(baseUrl, `/api/notifications/${notificationId}`, {
    token: studentToken,
    method: 'PATCH',
    body: { isRead: false },
  });
  assert.equal(markedUnread.data.unreadCount, 1);
  const markedAllRead = await request(baseUrl, '/api/notifications/read-all', {
    token: studentToken,
    method: 'PATCH',
  });
  assert.equal(markedAllRead.data.unreadCount, 0);

  console.log('PASS: pickup verification errors, admin-only collection, atomic concurrency, Ready notifications, and read/unread APIs.');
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
      console.error(`Temporary Phase 7 database cleanup failed: ${error.message}`);
      process.exitCode = 1;
    }
    await mongoose.disconnect();
  }
}
