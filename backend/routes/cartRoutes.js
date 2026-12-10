import { Router } from 'express';
import {
  addCartItem,
  addCartItemSchema,
  getCart,
  removeCartItem,
  updateCartItem,
  updateCartItemSchema,
} from '../controllers/cartController.js';
import { protect, requireRole } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';

const router = Router();

router.use(protect, requireRole('student'));
router.get('/', getCart);
router.post('/items', validateBody(addCartItemSchema), addCartItem);
router.patch('/items/:productId', validateBody(updateCartItemSchema), updateCartItem);
router.delete('/items/:productId', removeCartItem);

export default router;
