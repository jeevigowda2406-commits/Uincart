import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.startsWith('replace_with_')) {
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
}

const mongoUri = new URL(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/unicart');
mongoUri.pathname = `/uc_auth_${randomUUID().replace(/-/g, '').slice(0, 16)}`;
process.env.MONGO_URI = mongoUri.toString();

async function request(baseUrl, route, { method = 'GET', body, token } = {}) {
  const response = await fetch(`${baseUrl}${route}`, {
    method,
    headers: {
      ...(body && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    ...(body && { body: JSON.stringify(body) }),
  });
  return { status: response.status, data: await response.json() };
}

async function run() {
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 });
  const [{ createApp }, { Category }, { Product }, { User }] = await Promise.all([
    import('../server.js'),
    import('../models/Category.js'),
    import('../models/Product.js'),
    import('../models/User.js'),
  ]);
  await Promise.all([Category.init(), Product.init(), User.init()]);

  const category = await Category.create({ name: 'API Route Fixture' });
  await Product.create({
    name: 'API Route Product Fixture',
    category: category._id,
    price: 10,
    stockQuantity: 3,
    isFeatured: true,
  });

  const server = createApp().listen(0);
  try {
    await new Promise((resolve, reject) => {
      server.once('listening', resolve);
      server.once('error', reject);
    });
    const baseUrl = `http://127.0.0.1:${server.address().port}`;

    const categories = await request(baseUrl, '/api/categories');
    assert.equal(categories.status, 200);
    assert.equal(categories.data.categories[0].name, 'API Route Fixture');
    assert.equal(categories.data.categories[0].productCount, 1);

    const products = await request(
      baseUrl,
      '/api/products?featured=true&sort=newest&limit=4'
    );
    assert.equal(products.status, 200);
    assert.equal(products.data.products[0].name, 'API Route Product Fixture');

    const credentials = {
      name: 'Auth Route Student',
      usn: 'AT00001',
      email: 'auth-route-student@example.invalid',
      password: 'SafeTestPassword2026',
    };
    const registration = await request(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: credentials,
    });
    assert.equal(registration.status, 201);
    assert.ok(registration.data.token);
    assert.equal('password' in registration.data.user, false);

    const storedUser = await User.findOne({ email: credentials.email }).select('+password');
    assert.notEqual(storedUser.password, credentials.password);
    assert.equal(await storedUser.comparePassword(credentials.password), true);

    const login = await request(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { identifier: credentials.usn.toLowerCase(), password: credentials.password },
    });
    assert.equal(login.status, 200);
    assert.ok(login.data.token);

    const invalidLogin = await request(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { identifier: credentials.email, password: 'incorrect-password' },
    });
    assert.equal(invalidLogin.status, 401);
    assert.equal(invalidLogin.data.message, 'Invalid credentials.');

    const emptyLogin = await request(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { identifier: '', password: '' },
    });
    assert.equal(emptyLogin.status, 400);

    const me = await request(baseUrl, '/api/auth/me', { token: login.data.token });
    assert.equal(me.status, 200);
    assert.equal(me.data.user.usn, credentials.usn);

    const logout = await request(baseUrl, '/api/auth/logout', {
      method: 'POST',
      token: login.data.token,
    });
    assert.equal(logout.status, 200);

    console.log('PASS: catalog routes, registration, password hashing, login validation, JWT session, and logout.');
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
