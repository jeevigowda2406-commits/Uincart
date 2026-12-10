import { Router } from 'express';
import {
  listNotifications,
  markAllNotificationsRead,
  notificationReadSchema,
  updateNotificationRead,
} from '../controllers/notificationController.js';
import { protect, requireRole } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';

const router = Router();

router.use(protect, requireRole('student'));

router.get('/', listNotifications);
router.patch('/read-all', markAllNotificationsRead);
router.patch('/:id', validateBody(notificationReadSchema), updateNotificationRead);

export default router;
