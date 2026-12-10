import { Router } from 'express';
import {
  createCategory,
  deleteCategory,
  listAdminCategories,
  updateCategory,
  categorySchema,
} from '../controllers/adminCategoryController.js';
import {
  createProduct,
  createProductSchema,
  listAdminProducts,
  updateProduct,
  updateProductSchema,
  updateProductStatus,
  updateProductStatusSchema,
  updateProductStock,
  updateStockSchema,
} from '../controllers/adminProductController.js';
import {
  adminOrderStatusSchema,
  confirmAdminCollection,
  getAdminOrderById,
  getAdminOrders,
  updateAdminOrderStatus,
  pickupCodeSchema,
  verifyAdminPickupCode,
} from '../controllers/orderController.js';
import { getAdminStats } from '../controllers/statsController.js';
import {
  getAdminUserOrders,
  listAdminUsers,
  updateAdminUserStatus,
  updateUserStatusSchema,
} from '../controllers/userController.js';
import { protect, requireRole } from '../middleware/authMiddleware.js';
import { uploadSingleImage } from '../middleware/uploadMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';

const router = Router();

router.use(protect, requireRole('admin'));

router.get('/products', listAdminProducts);
router.post('/products', uploadSingleImage, validateBody(createProductSchema), createProduct);
router.put(
  '/products/:id',
  uploadSingleImage,
  validateBody(updateProductSchema),
  updateProduct
);
router.patch('/products/:id/stock', validateBody(updateStockSchema), updateProductStock);
router.patch(
  '/products/:id/status',
  validateBody(updateProductStatusSchema),
  updateProductStatus
);

router.get('/categories', listAdminCategories);
router.post('/categories', uploadSingleImage, validateBody(categorySchema), createCategory);
router.put('/categories/:id', uploadSingleImage, validateBody(categorySchema), updateCategory);
router.delete('/categories/:id', deleteCategory);

router.get('/stats', getAdminStats);
router.get('/users', listAdminUsers);
router.get('/users/:id/orders', getAdminUserOrders);
router.patch('/users/:id/status', validateBody(updateUserStatusSchema), updateAdminUserStatus);

router.post(
  '/orders/verify-code',
  validateBody(pickupCodeSchema),
  verifyAdminPickupCode
);
router.post(
  '/orders/:id/confirm-collection',
  validateBody(pickupCodeSchema),
  confirmAdminCollection
);
router.get('/orders', getAdminOrders);
router.get('/orders/:id', getAdminOrderById);
router.patch('/orders/:id/status', validateBody(adminOrderStatusSchema), updateAdminOrderStatus);

export default router;
