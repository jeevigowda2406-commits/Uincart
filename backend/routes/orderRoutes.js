import { Router } from 'express';
import {
  cancelMyOrder,
  checkout,
  getMyOrder,
  getMyOrders,
} from '../controllers/orderController.js';
import { protect, requireRole } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/checkout', protect, requireRole('student'), checkout);
router.get('/mine', protect, requireRole('student'), getMyOrders);
router.get('/:id', protect, requireRole('student'), getMyOrder);
router.patch('/:id/cancel', protect, requireRole('student'), cancelMyOrder);

export default router;
