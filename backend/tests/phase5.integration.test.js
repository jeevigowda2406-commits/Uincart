import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });

const mongoUri = new URL(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/unicart');
mongoUri.pathname = `/uc_p5_${randomUUID().replace(/-/g, '').slice(0, 16)}`;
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

async function createProduct(Product, name, stockQuantity, price, reservedQuantity = 0) {
  return Product.create({
    name,
    description: '',
    category: new mongoose.Types.ObjectId(),
    price,
    image: '',
    stockQuantity,
    reservedQuantity,
    isActive: true,
  });
}

async function createCart(Cart, userId, items) {
  return Cart.create({ userId, items });
}

async function run() {
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 });
  const [{ createApp }, { User }, { Cart }, { Order }, { Product }, { signToken }] =
    await Promise.all([
      import('../server.js'),
      import('../models/User.js'),
      import('../models/Cart.js'),
      import('../models/Order.js'),
      import('../models/Product.js'),
      import('../utils/token.js'),
    ]);
  await Promise.all([User.init(), Cart.init(), Order.init(), Product.init()]);

  const [student, raceStudentOne, raceStudentTwo, rollbackStudent, admin] = await Promise.all([
    User.create({
      name: 'Phase 5 Student',
      usn: 'P5STUDENT',
      email: 'phase5-student@example.invalid',
      password: 'student-password',
      role: 'student',
    }),
    User.create({
      name: 'Phase 5 Race One',
      usn: 'P5RACE001',
      email: 'phase5-race-one@example.invalid',
      password: 'student-password',
      role: 'student',
    }),
    User.create({
      name: 'Phase 5 Race Two',
      usn: 'P5RACE002',
      email: 'phase5-race-two@example.invalid',
      password: 'student-password',
      role: 'student',
    }),
    User.create({
      name: 'Phase 5 Rollback',
      usn: 'P5ROLLBACK',
      email: 'phase5-rollback@example.invalid',
      password: 'student-password',
      role: 'student',
    }),
    User.create({
      name: 'Phase 5 Admin',
      usn: 'P5ADMIN',
      email: 'phase5-admin@example.invalid',
      password: 'admin-password',
      role: 'admin',
    }),
  ]);
  const tokenFor = (user) => signToken(user);
  const studentToken = tokenFor(student);
  const raceTokenOne = tokenFor(raceStudentOne);
  const raceTokenTwo = tokenFor(raceStudentTwo);
  const rollbackToken = tokenFor(rollbackStudent);
  const adminToken = tokenFor(admin);

  const repricedProduct = await createProduct(Product, 'Repriced Notebook', 5, 35);

  server = createApp().listen(0);
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const adminCartAccess = await request(baseUrl, '/api/cart', { token: adminToken });
  assert.equal(adminCartAccess.status, 403, 'admins must not use student cart endpoints');

  const added = await request(baseUrl, '/api/cart/items', {
    token: studentToken,
    method: 'POST',
    body: { productId: repricedProduct.id, quantity: 2 },
  });
  assert.equal(added.status, 200);
  await Product.updateOne({ _id: repricedProduct._id }, { $set: { price: 47 } });

  const checkout = await request(baseUrl, '/api/orders/checkout', {
    token: studentToken,
    method: 'POST',
  });
  assert.equal(checkout.status, 201);
  assert.equal(checkout.data.order.totalAmount, 94, 'checkout must use the current database price');
  assert.equal(checkout.data.order.items[0].priceAtOrder, 47);
  assert.equal(checkout.data.order.paymentMethod, 'Pay at Counter');
  assert.equal(checkout.data.order.paymentStatus, 'Pending');
  const repricedAfterCheckout = await Product.findById(repricedProduct._id);
  assert.equal(repricedAfterCheckout.stockQuantity, 5);
  assert.equal(repricedAfterCheckout.reservedQuantity, 2);
  const clearedCart = await request(baseUrl, '/api/cart', { token: studentToken });
  assert.deepEqual(clearedCart.data.cart.items, []);

  const contestedProduct = await createProduct(Product, 'Contested Stock', 3, 25);
  for (const token of [raceTokenOne, raceTokenTwo]) {
    const result = await request(baseUrl, '/api/cart/items', {
      token,
      method: 'POST',
      body: { productId: contestedProduct.id, quantity: 2 },
    });
    assert.equal(result.status, 200);
  }
  const concurrentCheckouts = await Promise.all([
    request(baseUrl, '/api/orders/checkout', { token: raceTokenOne, method: 'POST' }),
    request(baseUrl, '/api/orders/checkout', { token: raceTokenTwo, method: 'POST' }),
  ]);
  assert.deepEqual(
    concurrentCheckouts.map((result) => result.status).sort(),
    [201, 409],
    'only one checkout may reserve the available stock'
  );
  const contestedAfterCheckout = await Product.findById(contestedProduct._id);
  assert.equal(contestedAfterCheckout.stockQuantity, 3);
  assert.equal(contestedAfterCheckout.reservedQuantity, 2);
  assert.equal(
    await Order.countDocuments({ 'items.product': contestedProduct._id }),
    1,
    'the losing concurrent checkout must not create an order'
  );

  const rollbackProduct = await createProduct(Product, 'Rollback First Line', 5, 10);
  const unavailableProduct = await createProduct(Product, 'Rollback Unavailable Line', 1, 10);
  await createCart(Cart, rollbackStudent._id, [
    { product: rollbackProduct._id, quantity: 2 },
    { product: unavailableProduct._id, quantity: 2 },
  ]);
  const failedCheckout = await request(baseUrl, '/api/orders/checkout', {
    token: rollbackToken,
    method: 'POST',
  });
  assert.equal(failedCheckout.status, 409);
  assert.equal((await Product.findById(rollbackProduct._id)).reservedQuantity, 0);
  assert.equal((await Product.findById(unavailableProduct._id)).reservedQuantity, 0);
  assert.equal(await Order.countDocuments({ userId: rollbackStudent._id }), 0);
  assert.equal((await Cart.findOne({ userId: rollbackStudent._id })).items.length, 2);

  console.log(
    'PASS: student-only cart access, database-priced checkout, counter payment, stock reservation, concurrent no-oversell, and multi-item rollback.'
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
      console.error(`Temporary Phase 5 database cleanup failed: ${error.message}`);
      process.exitCode = 1;
    }
    await mongoose.disconnect();
  }
}
