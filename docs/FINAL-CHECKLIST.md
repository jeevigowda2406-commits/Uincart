# UniCart Final Feature Checklist

Statuses are based on the implemented route/page inventory and Phase 10 integration/browser
verification. Admin and student routes were checked at 1440, 1024, 768, and 375 CSS pixels.

| Item | Status | Implementing file(s) |
| --- | --- | --- |
| Public landing page, sections, live catalog feeds, counter-payment/collection messaging | done | [LandingPage.jsx](../frontend/src/pages/public/LandingPage.jsx), [LandingPage.css](../frontend/src/pages/public/LandingPage.css) |
| Landing-only Lenis/GSAP lifecycle, reduced-motion support, lazy landing/admin routes | done | [LandingPage.jsx](../frontend/src/pages/public/LandingPage.jsx), [LandingPage.css](../frontend/src/pages/public/LandingPage.css), [App.jsx](../frontend/src/App.jsx) |
| Student registration | done | [StudentRegisterPage.jsx](../frontend/src/pages/auth/StudentRegisterPage.jsx), [authController.js](../backend/controllers/authController.js) |
| Student login | done | [StudentLoginPage.jsx](../frontend/src/pages/auth/StudentLoginPage.jsx), [authController.js](../backend/controllers/authController.js) |
| Separate warehouse admin login | done | [AdminLoginPage.jsx](../frontend/src/pages/auth/AdminLoginPage.jsx), [authController.js](../backend/controllers/authController.js) |
| Forbidden (403) and not-found (404) pages | done | [ForbiddenPage.jsx](../frontend/src/pages/public/ForbiddenPage.jsx), [NotFoundPage.jsx](../frontend/src/pages/public/NotFoundPage.jsx) |
| Student home with live categories and products | done | [StudentHomePage.jsx](../frontend/src/pages/student/StudentHomePage.jsx) |
| Product listing: search, category/availability filters, sort, pagination, empty state | done | [ProductListingPage.jsx](../frontend/src/pages/student/ProductListingPage.jsx), [productController.js](../backend/controllers/productController.js) |
| Product details, related products, available-stock quantity cap | done | [ProductDetailsPage.jsx](../frontend/src/pages/student/ProductDetailsPage.jsx) |
| Student cart with quantity changes/removal and stock feedback | done | [CartPage.jsx](../frontend/src/pages/student/CartPage.jsx), [cartController.js](../backend/controllers/cartController.js) |
| Checkout, server total, reservation, counter payment, order/pickup-code success | done | [CheckoutPage.jsx](../frontend/src/pages/student/CheckoutPage.jsx), [checkoutService.js](../backend/services/checkoutService.js) |
| Student My Orders | done | [MyOrdersPage.jsx](../frontend/src/pages/student/MyOrdersPage.jsx), [orderService.js](../backend/services/orderService.js) |
| Student tracking stepper, pickup code, cancellation and terminal states | done | [OrderTrackingPage.jsx](../frontend/src/pages/student/OrderTrackingPage.jsx), [Stepper.jsx](../frontend/src/components/ui/Stepper.jsx) |
| Notifications page, bell dropdown, read/unread, polling | done | [NotificationsPage.jsx](../frontend/src/pages/student/NotificationsPage.jsx), [NotificationBell.jsx](../frontend/src/components/shared/NotificationBell.jsx), [NotificationContext.jsx](../frontend/src/context/NotificationContext.jsx) |
| Student profile, edit details, avatar, password change, order-history tab | done | [StudentProfilePage.jsx](../frontend/src/pages/student/StudentProfilePage.jsx), [userController.js](../backend/controllers/userController.js), [authController.js](../backend/controllers/authController.js) |
| Admin responsive layout and collapsible sidebar | done | [AdminLayout.jsx](../frontend/src/layouts/AdminLayout.jsx) |
| Admin dashboard: six summary cards, three charts, recent orders, low stock | done | [AdminDashboardPage.jsx](../frontend/src/pages/admin/AdminDashboardPage.jsx), [statsController.js](../backend/controllers/statsController.js) |
| Product management, image upload, active toggle and confirmation | done | [AdminProductsPage.jsx](../frontend/src/pages/admin/AdminProductsPage.jsx), [adminProductController.js](../backend/controllers/adminProductController.js) |
| Category management CRUD | done | [AdminCategoriesPage.jsx](../frontend/src/pages/admin/AdminCategoriesPage.jsx), [adminCategoryController.js](../backend/controllers/adminCategoryController.js) |
| Inventory quantities, status, filters and quick stock update | done | [AdminInventoryPage.jsx](../frontend/src/pages/admin/AdminInventoryPage.jsx), [adminProductController.js](../backend/controllers/adminProductController.js) |
| Admin order list/filter, details, packing checklist and transitions | done | [AdminOrdersPage.jsx](../frontend/src/pages/admin/AdminOrdersPage.jsx), [orderService.js](../backend/services/orderService.js) |
| Collection code verification, distinct error states and waiting list | done | [CollectionPage.jsx](../frontend/src/pages/admin/CollectionPage.jsx), [orderService.js](../backend/services/orderService.js) |
| Admin user search, student order history, activate/deactivate | done | [AdminUsersPage.jsx](../frontend/src/pages/admin/AdminUsersPage.jsx), [userController.js](../backend/controllers/userController.js) |
| Student mobile bottom navigation | done | [StudentLayout.jsx](../frontend/src/layouts/StudentLayout.jsx) |
| Admin tables scroll within their own container at narrow widths | done | [Table.jsx](../frontend/src/components/ui/Table.jsx); admin list pages |
| Responsive student/admin layouts and four-width browser pass | done | [StudentLayout.jsx](../frontend/src/layouts/StudentLayout.jsx), [AdminLayout.jsx](../frontend/src/layouts/AdminLayout.jsx), [Table.jsx](../frontend/src/components/ui/Table.jsx) |
| Reusable UI library: Button, Input, Select, Modal, Drawer, Toast, Badge, Card, Table, Pagination, Stepper, Skeleton, EmptyState, ConfirmDialog | done | [components/ui/index.js](../frontend/src/components/ui/index.js) |
| Seeded admin, students, five categories, 42 products and sample orders | done | [seedData.js](../backend/seed/seedData.js) |
| API auth, catalog, cart, order, user, notification and admin routes | done | [routes/](../backend/routes), [server.js](../backend/server.js) |
| Rule 1: student-only ordering and admin role enforcement | done | [authMiddleware.js](../backend/middleware/authMiddleware.js), [adminRoutes.js](../backend/routes/adminRoutes.js), [cartRoutes.js](../backend/routes/cartRoutes.js), [orderRoutes.js](../backend/routes/orderRoutes.js) |
| Rule 2: prices/totals computed from database products | done | [checkoutService.js](../backend/services/checkoutService.js) |
| Rule 3: conditional atomic stock reservation and multi-item rollback | done | [checkoutService.js](../backend/services/checkoutService.js), [phase5.integration.test.js](../backend/tests/phase5.integration.test.js) |
| Rule 4: cancel/reject release reservations; collection decrements stock and reservation | done | [orderService.js](../backend/services/orderService.js), [phase6.integration.test.js](../backend/tests/phase6.integration.test.js), [phase7.integration.test.js](../backend/tests/phase7.integration.test.js) |
| Rule 5: only permitted order-status transitions | done | [orderService.js](../backend/services/orderService.js), [phase6.integration.test.js](../backend/tests/phase6.integration.test.js) |
| Rule 6: Ready state creates an in-app student notification | done | [orderService.js](../backend/services/orderService.js), [phase7.integration.test.js](../backend/tests/phase7.integration.test.js) |
| Rule 7: unique pickup codes and admin-only verified collection | done | [checkoutService.js](../backend/services/checkoutService.js), [orderService.js](../backend/services/orderService.js), [phase7.integration.test.js](../backend/tests/phase7.integration.test.js) |
| Rule 8: inactive users/tokens and inactive catalog products are blocked | done | [authMiddleware.js](../backend/middleware/authMiddleware.js), [productController.js](../backend/controllers/productController.js), [phase8.integration.test.js](../backend/tests/phase8.integration.test.js) |
| Rule 9: bcrypt-hashed passwords and safe user responses | done | [User.js](../backend/models/User.js), [authController.js](../backend/controllers/authController.js), [seedData.js](../backend/seed/seedData.js) |
| Phase 5–8 integration suites run from one `npm test` command | done | [package.json](../backend/package.json), [run-integration.js](../backend/tests/run-integration.js) |
| Postman collection for auth, products, cart/checkout, order status, collection and notifications | done | [UniCart-API.postman_collection.json](../postman/UniCart-API.postman_collection.json) |
| Setup instructions, env examples, demo logins and screenshots | done | [README.md](../README.md), [backend/.env.example](../backend/.env.example), [frontend/.env.example](../frontend/.env.example), [screenshots/](./screenshots) |
| Viva notes and exact business-rule enforcement map | done | [VIVA.md](./VIVA.md) |
