import mongoose from 'mongoose';
import { z } from 'zod';
import { Notification } from '../models/Notification.js';

export const notificationReadSchema = z.object({
  isRead: z.boolean(),
});

export async function listNotifications(req, res, next) {
  try {
    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ userId: req.user._id }).sort({ createdAt: -1 }),
      Notification.countDocuments({ userId: req.user._id, isRead: false }),
    ]);
    return res.json({ success: true, notifications, unreadCount });
  } catch (error) {
    next(error);
  }
}

export async function updateNotificationRead(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid notification ID.' });
    }

    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { $set: { isRead: req.validatedBody.isRead } },
      { runValidators: true, returnDocument: 'after' }
    );
    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }

    const unreadCount = await Notification.countDocuments({
      userId: req.user._id,
      isRead: false,
    });
    return res.json({ success: true, notification, unreadCount });
  } catch (error) {
    next(error);
  }
}

export async function markAllNotificationsRead(req, res, next) {
  try {
    const result = await Notification.updateMany(
      { userId: req.user._id, isRead: false },
      { $set: { isRead: true } }
    );
    return res.json({
      success: true,
      updatedCount: result.modifiedCount,
      unreadCount: 0,
    });
  } catch (error) {
    next(error);
  }
}
