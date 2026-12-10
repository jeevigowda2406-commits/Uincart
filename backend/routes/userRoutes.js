import { Router } from 'express';
import {
  getProfile,
  getProfileOrderHistory,
  updateProfile,
  updateProfileSchema,
  uploadProfileAvatar,
} from '../controllers/userController.js';
import { protect, requireRole } from '../middleware/authMiddleware.js';
import { uploadSingleImage } from '../middleware/uploadMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';

const router = Router();

router.use(protect, requireRole('student'));

router.get('/profile', getProfile);
router.put('/profile', validateBody(updateProfileSchema), updateProfile);
router.post('/profile/avatar', uploadSingleImage, uploadProfileAvatar);
router.get('/profile/orders', getProfileOrderHistory);

export default router;
