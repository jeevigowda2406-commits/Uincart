import mongoose from 'mongoose';
import { z } from 'zod';
import { Order } from '../models/Order.js';
import { User } from '../models/User.js';
import { saveUploadedImage } from '../services/uploadService.js';

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(80),
  phone: z.string().trim().max(20).optional().default(''),
});

export const updateUserStatusSchema = z.object({
  isActive: z.boolean(),
});

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function orderHistoryQuery(query) {
  return Order.find(query)
    .sort({ createdAt: -1 })
    .limit(50)
    .select('items totalAmount orderStatus paymentStatus createdAt updatedAt pickupCode');
}

export async function getProfile(req, res) {
  return res.json({ success: true, user: req.user.toSafeObject() });
}

export async function updateProfile(req, res, next) {
  try {
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: req.validatedBody },
      { returnDocument: 'after', runValidators: true }
    );
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    return res.json({ success: true, user: user.toSafeObject() });
  } catch (error) {
    next(error);
  }
}

export async function uploadProfileAvatar(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Choose a JPEG, PNG, or WebP image.' });
    }
    const profileImage = await saveUploadedImage(req.file);
    if (!profileImage) {
      return res.status(500).json({ success: false, message: 'Avatar upload did not return an image.' });
    }
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { profileImage } },
      { returnDocument: 'after', runValidators: true }
    );
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    return res.json({ success: true, user: user.toSafeObject() });
  } catch (error) {
    next(error);
  }
}

export async function getProfileOrderHistory(req, res, next) {
  try {
    const orders = await orderHistoryQuery({ userId: req.user._id });
    return res.json({ success: true, orders });
  } catch (error) {
    next(error);
  }
}

export async function listAdminUsers(req, res, next) {
  try {
    const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const filter = { role: 'student' };
    if (query) {
      const search = new RegExp(escapeRegex(query), 'i');
      filter.$or = [{ name: search }, { usn: search }];
    }
    const users = await User.find(filter)
      .select('name usn email phone profileImage isActive createdAt')
      .sort({ name: 1 })
      .limit(100);
    return res.json({ success: true, users });
  } catch (error) {
    next(error);
  }
}

export async function getAdminUserOrders(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID.' });
    }
    const user = await User.findOne({ _id: req.params.id, role: 'student' }).select('_id');
    if (!user) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }
    const orders = await orderHistoryQuery({ userId: user._id });
    return res.json({ success: true, orders });
  } catch (error) {
    next(error);
  }
}

export async function updateAdminUserStatus(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID.' });
    }
    if (req.params.id === req.user._id.toString() && !req.validatedBody.isActive) {
      return res.status(400).json({
        success: false,
        message: 'You cannot deactivate your own account.',
      });
    }

    const user = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'student' },
      { $set: { isActive: req.validatedBody.isActive } },
      { returnDocument: 'after', runValidators: true }
    ).select('name usn email phone profileImage isActive createdAt');
    if (!user) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }
    return res.json({ success: true, user });
  } catch (error) {
    next(error);
  }
}
