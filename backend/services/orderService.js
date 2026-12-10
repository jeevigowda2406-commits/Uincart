import mongoose from 'mongoose';
import { Notification } from '../models/Notification.js';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { supportsTransactions } from '../utils/transactionSupport.js';

export const ORDER_STATUSES = [
  'Placed',
  'Accepted',
  'Packing',
  'Ready',
  'Collected',
  'Cancelled',
  'Rejected',
];

const TRANSITIONS = {
  student: {
    Placed: ['Cancelled'],
    Accepted: ['Cancelled'],
  },
  admin: {
    Placed: ['Accepted', 'Rejected'],
    Accepted: ['Packing'],
    Packing: ['Ready'],
  },
};

function httpError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function orderFilter(orderId, ownerId) {
  return {
    _id: orderId,
    ...(ownerId && { userId: ownerId }),
  };
}

function assertTransitionAllowed(currentStatus, nextStatus, actorRole) {
  const allowed = TRANSITIONS[actorRole]?.[currentStatus] || [];
  if (!allowed.includes(nextStatus)) {
    throw httpError(
      `Order cannot transition from ${currentStatus} to ${nextStatus}.`,
      400
    );
  }
}

function assertReadyForCollection(order) {
  if (order.orderStatus === 'Collected') {
    throw httpError('This order has already been collected.', 409);
  }
  if (order.orderStatus !== 'Ready') {
    throw httpError(
      `Order is not ready for collection. Current status: ${order.orderStatus}.`,
      409
    );
  }
}

function assertPickupCodeMatches(order, pickupCode) {
  if (order.pickupCode !== pickupCode) {
    throw httpError('Pickup code does not match this order.', 400);
  }
}

function reservationQuantities(items) {
  const quantities = new Map();
  for (const item of items) {
    const productId = item.product?.toString();
    if (!productId || !Number.isInteger(item.quantity) || item.quantity < 1) {
      throw httpError('Order inventory data is invalid; contact the campus store.', 500);
    }
    quantities.set(productId, (quantities.get(productId) || 0) + item.quantity);
  }
  return [...quantities].map(([productId, quantity]) => ({ productId, quantity }));
}

async function createReadyNotification(order, session) {
  const notification = {
    userId: order.userId,
    orderId: order._id,
    message: `Order ${order.pickupCode} is ready for pickup at the campus counter.`,
  };
  if (session) {
    return Notification.create([notification], { session });
  }
  return Notification.create(notification);
}

async function releaseReservations(items, session, released = []) {
  for (const reservation of reservationQuantities(items)) {
    let query = Product.updateOne(
      {
        _id: reservation.productId,
        reservedQuantity: { $gte: reservation.quantity },
      },
      { $inc: { reservedQuantity: -reservation.quantity } },
      { runValidators: true }
    );
    if (session) query = query.session(session);
    const result = await query;
    if (result.modifiedCount !== 1) {
      throw httpError(
        'Unable to release the order inventory reservation; no status change was saved.',
        500
      );
    }
    released.push(reservation);
  }
  return released;
}

async function restoreReservations(released) {
  const failures = [];
  for (const reservation of released) {
    try {
      const result = await Product.updateOne(
        {
          _id: reservation.productId,
          $expr: {
            $lte: [
              { $add: ['$reservedQuantity', reservation.quantity] },
              '$stockQuantity',
            ],
          },
        },
        { $inc: { reservedQuantity: reservation.quantity } }
      );
      if (result.modifiedCount !== 1) {
        failures.push(
          new Error(`Could not restore the reservation for product ${reservation.productId}.`)
        );
      }
    } catch (error) {
      failures.push(error);
    }
  }
  return failures;
}

async function populateAdminOrder(order) {
  return order.populate([
    { path: 'userId', select: 'name usn email' },
    { path: 'statusHistory.by', select: 'name usn role' },
  ]);
}

async function transitionWithTransaction({ orderId, nextStatus, actorId, actorRole, ownerId }) {
  const session = await mongoose.startSession();
  let updatedOrder;
  try {
    await session.withTransaction(async () => {
      updatedOrder = undefined;
      const filter = orderFilter(orderId, ownerId);
      const currentOrder = await Order.findOne(filter).session(session);
      if (!currentOrder) throw httpError('Order not found.', 404);
      assertTransitionAllowed(currentOrder.orderStatus, nextStatus, actorRole);

      if (nextStatus === 'Cancelled' || nextStatus === 'Rejected') {
        await releaseReservations(currentOrder.items, session);
      }

      updatedOrder = await Order.findOneAndUpdate(
        { ...filter, orderStatus: currentOrder.orderStatus },
        {
          $set: { orderStatus: nextStatus },
          $push: { statusHistory: { status: nextStatus, by: actorId, at: new Date() } },
        },
        { session, runValidators: true, returnDocument: 'after' }
      );
      if (!updatedOrder) {
        throw httpError('Order status changed while processing. Refresh and try again.', 409);
      }
      if (nextStatus === 'Ready') {
        await createReadyNotification(currentOrder, session);
      }
    });
    return updatedOrder;
  } finally {
    await session.endSession();
  }
}

async function transitionWithoutTransaction({
  orderId,
  nextStatus,
  actorId,
  actorRole,
  ownerId,
}) {
  const filter = orderFilter(orderId, ownerId);
  const currentOrder = await Order.findOne(filter);
  if (!currentOrder) throw httpError('Order not found.', 404);
  assertTransitionAllowed(currentOrder.orderStatus, nextStatus, actorRole);

  const updatedOrder = await Order.findOneAndUpdate(
    { ...filter, orderStatus: currentOrder.orderStatus },
    {
      $set: { orderStatus: nextStatus },
      $push: { statusHistory: { status: nextStatus, by: actorId, at: new Date() } },
    },
    { runValidators: true, returnDocument: 'after' }
  );
  if (!updatedOrder) {
    throw httpError('Order status changed while processing. Refresh and try again.', 409);
  }

  if (nextStatus === 'Ready') {
    try {
      await createReadyNotification(currentOrder);
      return updatedOrder;
    } catch (error) {
      let reverted;
      try {
        reverted = await Order.findOneAndUpdate(
          { _id: orderId, orderStatus: 'Ready' },
          {
            $set: { orderStatus: currentOrder.orderStatus },
            $pop: { statusHistory: 1 },
          },
          { returnDocument: 'after' }
        );
      } catch (rollbackError) {
        console.error('[Orders] Ready notification rollback failed.', rollbackError);
      }
      if (!reverted) {
        console.error('[Orders] Ready notification failed after the order became Ready.', error);
        throw httpError(
          'The order status was updated, but its pickup notification could not be saved. Contact the campus store.',
          500
        );
      }
      throw error;
    }
  }

  if (nextStatus !== 'Cancelled' && nextStatus !== 'Rejected') {
    return updatedOrder;
  }

  const released = [];
  try {
    await releaseReservations(currentOrder.items, undefined, released);
    return updatedOrder;
  } catch (error) {
    const failures = await restoreReservations(released);
    try {
      const reverted = await Order.findOneAndUpdate(
        { _id: orderId, orderStatus: nextStatus },
        {
          $set: { orderStatus: currentOrder.orderStatus },
          $pop: { statusHistory: 1 },
        },
        { returnDocument: 'after' }
      );
      if (!reverted) failures.push(new Error('Could not restore the order status.'));
    } catch (rollbackError) {
      failures.push(rollbackError);
    }

    if (failures.length > 0) {
      console.error('[Orders] Inventory/status rollback was incomplete.', failures);
      throw httpError(
        'Order update failed and rollback was incomplete. Contact the campus store.',
        500
      );
    }
    throw error;
  }
}

export async function transitionOrder(options) {
  if (await supportsTransactions()) {
    return transitionWithTransaction(options);
  }
  return transitionWithoutTransaction(options);
}

export async function listStudentOrders(userId) {
  return Order.find({ userId }).sort({ createdAt: -1 });
}

export async function getStudentOrder(orderId, userId) {
  const order = await Order.findOne(orderFilter(orderId, userId)).populate({
    path: 'statusHistory.by',
    select: 'name role',
  });
  if (!order) throw httpError('Order not found.', 404);
  return order;
}

export async function listAdminOrders(status) {
  const filter = status ? { orderStatus: status } : {};
  const orders = await Order.find(filter)
    .populate('userId', 'name usn')
    .sort({ createdAt: -1 });
  return orders;
}

export async function getAdminOrder(orderId) {
  const order = await Order.findById(orderId);
  if (!order) throw httpError('Order not found.', 404);
  return populateAdminOrder(order);
}

export async function findOrderByPickupCode(pickupCode) {
  const order = await Order.findOne({ pickupCode }).populate('userId', 'name usn');
  if (!order) throw httpError('No order was found for this pickup code.', 404);
  assertReadyForCollection(order);
  return order;
}

async function decrementCollectedInventory(items, session, decremented = []) {
  for (const reservation of reservationQuantities(items)) {
    let query = Product.updateOne(
      {
        _id: reservation.productId,
        stockQuantity: { $gte: reservation.quantity },
        reservedQuantity: { $gte: reservation.quantity },
      },
      {
        $inc: {
          stockQuantity: -reservation.quantity,
          reservedQuantity: -reservation.quantity,
        },
      },
      { runValidators: true }
    );
    if (session) query = query.session(session);
    const result = await query;
    if (result.modifiedCount !== 1) {
      throw httpError(
        'Reserved inventory is unavailable for this order; collection was not completed.',
        409
      );
    }
    decremented.push(reservation);
  }
  return decremented;
}

async function restoreCollectedInventory(decremented) {
  const failures = [];
  for (const reservation of decremented) {
    try {
      const result = await Product.updateOne(
        { _id: reservation.productId },
        {
          $inc: {
            stockQuantity: reservation.quantity,
            reservedQuantity: reservation.quantity,
          },
        }
      );
      if (result.modifiedCount !== 1) {
        failures.push(
          new Error(`Could not restore collected inventory for product ${reservation.productId}.`)
        );
      }
    } catch (error) {
      failures.push(error);
    }
  }
  return failures;
}

async function collectWithTransaction({ orderId, actorId, pickupCode }) {
  const session = await mongoose.startSession();
  let updatedOrder;
  try {
    await session.withTransaction(async () => {
      updatedOrder = undefined;
      const order = await Order.findById(orderId).session(session);
      if (!order) throw httpError('Order not found.', 404);
      assertPickupCodeMatches(order, pickupCode);
      assertReadyForCollection(order);

      await decrementCollectedInventory(order.items, session);
      updatedOrder = await Order.findOneAndUpdate(
        { _id: orderId, orderStatus: 'Ready' },
        {
          $set: { orderStatus: 'Collected' },
          $push: { statusHistory: { status: 'Collected', by: actorId, at: new Date() } },
        },
        { session, runValidators: true, returnDocument: 'after' }
      );
      if (!updatedOrder) {
        throw httpError('Collection state changed while processing. Refresh and try again.', 409);
      }
    });
    return populateAdminOrder(updatedOrder);
  } finally {
    await session.endSession();
  }
}

async function collectWithoutTransaction({ orderId, actorId, pickupCode }) {
  const order = await Order.findById(orderId);
  if (!order) throw httpError('Order not found.', 404);
  assertPickupCodeMatches(order, pickupCode);
  assertReadyForCollection(order);

  const claimedOrder = await Order.findOneAndUpdate(
    { _id: orderId, orderStatus: 'Ready' },
    {
      $set: { orderStatus: 'Collected' },
      $push: { statusHistory: { status: 'Collected', by: actorId, at: new Date() } },
    },
    { runValidators: true, returnDocument: 'after' }
  );
  if (!claimedOrder) {
    const latestOrder = await Order.findById(orderId);
    if (!latestOrder) throw httpError('Order not found.', 404);
    assertReadyForCollection(latestOrder);
    throw httpError('Collection state changed while processing. Refresh and try again.', 409);
  }

  const decremented = [];
  try {
    await decrementCollectedInventory(order.items, undefined, decremented);
    return populateAdminOrder(claimedOrder);
  } catch (error) {
    const failures = await restoreCollectedInventory(decremented);
    try {
      const reverted = await Order.findOneAndUpdate(
        { _id: orderId, orderStatus: 'Collected' },
        {
          $set: { orderStatus: 'Ready' },
          $pop: { statusHistory: 1 },
        },
        { returnDocument: 'after' }
      );
      if (!reverted) failures.push(new Error('Could not restore the order to Ready.'));
    } catch (rollbackError) {
      failures.push(rollbackError);
    }

    if (failures.length > 0) {
      console.error('[Orders] Collection inventory/status rollback was incomplete.', failures);
      throw httpError(
        'Collection failed and rollback was incomplete. Contact the campus store.',
        500
      );
    }
    throw error;
  }
}

export async function confirmOrderCollection(options) {
  if (await supportsTransactions()) {
    return collectWithTransaction(options);
  }
  return collectWithoutTransaction(options);
}
