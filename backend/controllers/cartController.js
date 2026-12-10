import mongoose from 'mongoose';
import { z } from 'zod';
import { Cart } from '../models/Cart.js';
import { Product } from '../models/Product.js';

export const addCartItemSchema = z.object({
  productId: z.string().refine(mongoose.isValidObjectId, 'Invalid product ID.'),
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1.'),
});

export const updateCartItemSchema = z.object({
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1.'),
});

function httpError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

async function getOrCreateCart(userId) {
  try {
    return await Cart.findOneAndUpdate(
      { userId },
      { $setOnInsert: { userId, items: [], checkoutToken: null } },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    );
  } catch (error) {
    if (error?.code !== 11000) throw error;
    const cart = await Cart.findOne({ userId });
    if (!cart) throw error;
    return cart;
  }
}

async function getCartResponse(userId) {
  const cart = await Cart.findOne({ userId });
  if (!cart) return { items: [] };
  const productIds = cart.items.map((item) => item.product.toString());
  await cart.populate({
    path: 'items.product',
    match: { isActive: true },
    select: 'name description image price stockQuantity reservedQuantity isActive',
  });
  return {
    items: cart.items.map((item, index) => ({
      ...item.toObject(),
      productId: productIds[index],
      product: item.product || null,
    })),
  };
}

async function rejectIfCheckoutLocked(userId) {
  const cart = await Cart.findOne({ userId }).select('+checkoutToken');
  if (cart?.checkoutToken) {
    throw httpError('Checkout is in progress. Try again after it completes.', 409);
  }
}

export async function getCart(req, res, next) {
  try {
    const cart = await getCartResponse(req.user._id);
    return res.json({ success: true, cart });
  } catch (error) {
    next(error);
  }
}

export async function addCartItem(req, res, next) {
  try {
    const { productId, quantity } = req.validatedBody;
    const product = await Product.findOne({ _id: productId, isActive: true });
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product is unavailable.' });
    }

    const available = Math.max(0, product.stockQuantity - product.reservedQuantity);
    if (quantity > available) {
      return res.status(409).json({
        success: false,
        message: `Only ${available} of this product are currently available.`,
      });
    }

    const cart = await getOrCreateCart(req.user._id);
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const current = await Cart.findById(cart._id);
      if (!current) throw httpError('Cart was not found. Please try again.', 409);
      const existing = current.items.find((item) => item.product.toString() === productId);

      if (existing) {
        const nextQuantity = existing.quantity + quantity;
        if (nextQuantity > available) {
          return res.status(409).json({
            success: false,
            message: `Only ${available} of this product are currently available.`,
          });
        }
        const updated = await Cart.updateOne(
          {
            _id: current._id,
            checkoutToken: null,
            items: { $elemMatch: { product: productId, quantity: existing.quantity } },
          },
          { $inc: { 'items.$.quantity': quantity } }
        );
        if (updated.modifiedCount === 1) {
          return res.json({ success: true, cart: await getCartResponse(req.user._id) });
        }
      } else {
        const updated = await Cart.updateOne(
          { _id: current._id, checkoutToken: null, 'items.product': { $ne: productId } },
          { $push: { items: { product: productId, quantity } } }
        );
        if (updated.modifiedCount === 1) {
          return res.json({ success: true, cart: await getCartResponse(req.user._id) });
        }
      }

      await rejectIfCheckoutLocked(req.user._id);
    }

    return res.status(409).json({
      success: false,
      message: 'The cart changed while you were updating it. Please try again.',
    });
  } catch (error) {
    next(error);
  }
}

export async function updateCartItem(req, res, next) {
  try {
    const { productId } = req.params;
    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID.' });
    }

    const product = await Product.findOne({ _id: productId, isActive: true });
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product is unavailable.' });
    }
    const available = Math.max(0, product.stockQuantity - product.reservedQuantity);
    if (req.validatedBody.quantity > available) {
      return res.status(409).json({
        success: false,
        message: `Only ${available} of this product are currently available.`,
      });
    }

    const updated = await Cart.updateOne(
      { userId: req.user._id, checkoutToken: null, 'items.product': product._id },
      { $set: { 'items.$.quantity': req.validatedBody.quantity } }
    );
    if (updated.matchedCount === 0) {
      await rejectIfCheckoutLocked(req.user._id);
      return res.status(404).json({ success: false, message: 'Cart item not found.' });
    }
    return res.json({ success: true, cart: await getCartResponse(req.user._id) });
  } catch (error) {
    next(error);
  }
}

export async function removeCartItem(req, res, next) {
  try {
    const { productId } = req.params;
    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID.' });
    }

    const updated = await Cart.updateOne(
      { userId: req.user._id, checkoutToken: null },
      { $pull: { items: { product: productId } } }
    );
    if (updated.matchedCount === 0) {
      await rejectIfCheckoutLocked(req.user._id);
    }
    return res.json({ success: true, cart: await getCartResponse(req.user._id) });
  } catch (error) {
    next(error);
  }
}
