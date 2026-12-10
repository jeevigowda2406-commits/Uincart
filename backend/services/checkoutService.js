import { randomInt, randomUUID } from 'crypto';
import mongoose from 'mongoose';
import { Cart } from '../models/Cart.js';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { supportsTransactions } from '../utils/transactionSupport.js';

const PICKUP_CODE_ATTEMPTS = 5;

function httpError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function createPickupCode() {
  return `UC-${String(randomInt(0, 100000)).padStart(5, '0')}`;
}

function isPickupCodeCollision(error) {
  if (error?.code !== 11000) return false;
  const keys = Object.keys(error.keyPattern || error.keyValue || {});
  return keys.includes('pickupCode') || /pickupCode_1/.test(error.message || '');
}

function getLines(cart) {
  const quantities = new Map();
  for (const item of cart?.items || []) {
    const productId = item.product?.toString();
    if (!productId || !Number.isInteger(item.quantity) || item.quantity < 1) {
      throw httpError('The cart contains an invalid item. Update it and try again.', 400);
    }
    quantities.set(productId, (quantities.get(productId) || 0) + item.quantity);
  }
  const lines = [...quantities].map(([productId, quantity]) => ({ productId, quantity }));
  if (lines.length === 0) throw httpError('Your cart is empty.', 400);
  return lines;
}

async function readCart(userId, session) {
  let query = Cart.findOne({ userId });
  if (session) query = query.session(session);
  return query.lean();
}

async function reserveProduct(line, session) {
  let query = Product.findOneAndUpdate(
    {
      _id: line.productId,
      isActive: true,
      $expr: {
        $gte: [{ $subtract: ['$stockQuantity', '$reservedQuantity'] }, line.quantity],
      },
    },
    { $inc: { reservedQuantity: line.quantity } },
    { returnDocument: 'after', runValidators: true }
  );
  if (session) query = query.session(session);
  const product = await query;
  if (!product) {
    throw httpError('One or more cart items are no longer available in the requested quantity.', 409);
  }
  return product;
}

function buildOrder(userId, products) {
  const items = products.map(({ product, quantity }) => ({
    product: product._id,
    name: product.name,
    priceAtOrder: product.price,
    quantity,
  }));
  const totalAmount = Math.round(
    items.reduce((total, item) => total + item.priceAtOrder * item.quantity, 0) * 100
  ) / 100;

  return {
    userId,
    items,
    totalAmount,
    orderStatus: 'Placed',
    paymentMethod: 'Pay at Counter',
    paymentStatus: 'Pending',
    statusHistory: [{ status: 'Placed', by: userId }],
  };
}

async function createOrderWithRetries(orderData) {
  for (let attempt = 0; attempt < PICKUP_CODE_ATTEMPTS; attempt += 1) {
    try {
      const [order] = await Order.create([{ ...orderData, pickupCode: createPickupCode() }]);
      return order;
    } catch (error) {
      if (!isPickupCodeCollision(error)) throw error;
    }
  }
  throw httpError('Unable to allocate a unique pickup code. Please try again.', 503);
}

async function checkoutWithTransaction(userId) {
  for (let attempt = 0; attempt < PICKUP_CODE_ATTEMPTS; attempt += 1) {
    const session = await mongoose.startSession();
    const pickupCode = createPickupCode();
    let order;
    try {
      await session.withTransaction(async () => {
        order = undefined;
        const lines = getLines(await readCart(userId, session));
        const reservedProducts = [];
        for (const line of lines) {
          reservedProducts.push({
            product: await reserveProduct(line, session),
            quantity: line.quantity,
          });
        }

        [order] = await Order.create(
          [{ ...buildOrder(userId, reservedProducts), pickupCode }],
          { session }
        );
        const deletion = await Cart.deleteOne({ userId }, { session });
        if (deletion.deletedCount !== 1) {
          throw httpError('Your cart changed during checkout. Please try again.', 409);
        }
      });
      return order;
    } catch (error) {
      if (!isPickupCodeCollision(error)) throw error;
      if (attempt === PICKUP_CODE_ATTEMPTS - 1) {
        throw httpError('Unable to allocate a unique pickup code. Please try again.', 503);
      }
    } finally {
      await session.endSession();
    }
  }
  throw httpError('Unable to allocate a unique pickup code. Please try again.', 503);
}

async function rollbackFallbackCheckout({ cart, checkoutToken, order, reservations }) {
  const failures = [];
  if (order) {
    try {
      await Order.deleteOne({ _id: order._id });
    } catch (error) {
      failures.push(error);
    }
  }

  for (const reservation of reservations) {
    try {
      const result = await Product.updateOne(
        { _id: reservation.product._id, reservedQuantity: { $gte: reservation.quantity } },
        { $inc: { reservedQuantity: -reservation.quantity } }
      );
      if (result.modifiedCount !== 1) {
        failures.push(new Error(`Could not release reservation for product ${reservation.product._id}.`));
      }
    } catch (error) {
      failures.push(error);
    }
  }

  try {
    await Cart.updateOne(
      { _id: cart._id, checkoutToken },
      { $set: { checkoutToken: null, checkoutStartedAt: null } }
    );
  } catch (error) {
    failures.push(error);
  }

  if (failures.length > 0) {
    console.error('[Checkout] Fallback rollback was incomplete.', failures);
    throw httpError('Checkout failed and inventory rollback was incomplete. Contact the campus store.', 500);
  }
}

async function checkoutWithoutTransaction(userId) {
  const checkoutToken = randomUUID();
  const cart = await Cart.findOneAndUpdate(
    {
      userId,
      'items.0': { $exists: true },
      $or: [{ checkoutToken: null }, { checkoutToken: { $exists: false } }],
    },
    { $set: { checkoutToken, checkoutStartedAt: new Date() } },
    { returnDocument: 'after' }
  ).select('+checkoutToken');

  if (!cart) {
    const existing = await Cart.findOne({ userId }).select('+checkoutToken');
    if (existing?.checkoutToken) {
      throw httpError('Checkout is already in progress. Please wait and try again.', 409);
    }
    throw httpError('Your cart is empty.', 400);
  }

  const reservations = [];
  let order;
  try {
    for (const line of getLines(cart)) {
      reservations.push({
        product: await reserveProduct(line),
        quantity: line.quantity,
      });
    }

    const orderData = buildOrder(userId, reservations);
    order = await createOrderWithRetries(orderData);
    const deletion = await Cart.deleteOne({ _id: cart._id, checkoutToken });
    if (deletion.deletedCount !== 1) {
      throw httpError('Your cart changed during checkout. Please try again.', 409);
    }
    return order;
  } catch (error) {
    await rollbackFallbackCheckout({ cart, checkoutToken, order, reservations });
    throw error;
  }
}

export async function createOrderFromCart(userId) {
  if (await supportsTransactions()) {
    return checkoutWithTransaction(userId);
  }
  return checkoutWithoutTransaction(userId);
}
