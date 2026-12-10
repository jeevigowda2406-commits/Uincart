import mongoose from 'mongoose';
import { z } from 'zod';
import { createOrderFromCart } from '../services/checkoutService.js';
import {
  getAdminOrder,
  getStudentOrder,
  listAdminOrders,
  listStudentOrders,
  ORDER_STATUSES,
  findOrderByPickupCode,
  confirmOrderCollection,
  transitionOrder,
} from '../services/orderService.js';

export const adminOrderStatusSchema = z.object({
  status: z.enum(['Accepted', 'Rejected', 'Packing', 'Ready']),
});
export const pickupCodeSchema = z.object({
  pickupCode: z
    .string()
    .trim()
    .transform((pickupCode) => pickupCode.toUpperCase())
    .pipe(z.string().regex(/^UC-\d{5}$/, 'Pickup code must use the UC-##### format.')),
});

function isValidOrderId(id) {
  return mongoose.isValidObjectId(id);
}

export async function checkout(req, res, next) {
  try {
    const order = await createOrderFromCart(req.user._id);
    return res.status(201).json({ success: true, order });
  } catch (error) {
    next(error);
  }
}

export async function getMyOrders(req, res, next) {
  try {
    const orders = await listStudentOrders(req.user._id);
    return res.json({ success: true, orders });
  } catch (error) {
    next(error);
  }
}

export async function getMyOrder(req, res, next) {
  try {
    if (!isValidOrderId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid order ID.' });
    }
    const order = await getStudentOrder(req.params.id, req.user._id);
    return res.json({ success: true, order });
  } catch (error) {
    next(error);
  }
}

export async function cancelMyOrder(req, res, next) {
  try {
    if (!isValidOrderId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid order ID.' });
    }
    const order = await transitionOrder({
      orderId: req.params.id,
      nextStatus: 'Cancelled',
      actorId: req.user._id,
      actorRole: 'student',
      ownerId: req.user._id,
    });
    return res.json({ success: true, order });
  } catch (error) {
    next(error);
  }
}

export async function getAdminOrders(req, res, next) {
  try {
    const { status } = req.query;
    if (status && status !== 'all' && !ORDER_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid order status filter.' });
    }
    const orders = await listAdminOrders(status && status !== 'all' ? status : undefined);
    return res.json({ success: true, orders });
  } catch (error) {
    next(error);
  }
}

export async function getAdminOrderById(req, res, next) {
  try {
    if (!isValidOrderId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid order ID.' });
    }
    const order = await getAdminOrder(req.params.id);
    return res.json({ success: true, order });
  } catch (error) {
    next(error);
  }
}

export async function updateAdminOrderStatus(req, res, next) {
  try {
    if (!isValidOrderId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid order ID.' });
    }
    const order = await transitionOrder({
      orderId: req.params.id,
      nextStatus: req.validatedBody.status,
      actorId: req.user._id,
      actorRole: 'admin',
    });
    await order.populate([
      { path: 'userId', select: 'name usn' },
      { path: 'statusHistory.by', select: 'name usn role' },
    ]);
    return res.json({ success: true, order });
  } catch (error) {
    next(error);
  }
}

export async function verifyAdminPickupCode(req, res, next) {
  try {
    const order = await findOrderByPickupCode(req.validatedBody.pickupCode);
    return res.json({ success: true, order });
  } catch (error) {
    next(error);
  }
}

export async function confirmAdminCollection(req, res, next) {
  try {
    if (!isValidOrderId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid order ID.' });
    }
    const order = await confirmOrderCollection({
      orderId: req.params.id,
      actorId: req.user._id,
      pickupCode: req.validatedBody.pickupCode,
    });
    return res.json({ success: true, order });
  } catch (error) {
    next(error);
  }
}
