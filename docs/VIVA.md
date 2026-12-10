# UniCart Viva Notes

## Architecture

UniCart is split into two applications:

- `frontend/`: React + Vite, React Router, Tailwind CSS, Axios, Context API, Lucide icons, Recharts,
  Framer Motion, and a landing-page-only Lenis/GSAP integration.
- `backend/`: Node.js + Express REST API, Mongoose models, MongoDB persistence, JWT authentication,
  bcrypt password hashing, Zod request validation, Multer image upload, Helmet, CORS, and API rate
  limiting.

The browser calls `/api` endpoints through the frontend service modules. Express routes validate
requests and enforce authentication/roles, controllers translate requests to responses, and
services implement the multi-document order and inventory workflows. The main entry points are
`frontend/src/App.jsx` and `backend/server.js`.

## Data models

| Model | Purpose |
| --- | --- |
| `User` | Student/admin identity, unique USN and email, hashed password, active state, and profile image. |
| `Category` | Unique catalog category and its description/image. |
| `Product` | Category reference, price, on-hand and reserved quantities, active/featured flags, and virtual available stock/status. |
| `Cart` | One cart per student, containing product references and requested quantities. |
| `Order` | Student reference, immutable ordered item names/prices/quantities, total, pickup code, payment state, workflow state, and status history. |
| `Notification` | Student/order reference, message, read state, and creation time. |

The model definitions and their validation/indexes are in `backend/models/`.

## Order lifecycle

```text
Placed → Accepted → Packing → Ready → Collected
   ├──────────────→ Cancelled (student, while allowed)
   └──────────────→ Rejected (admin)
```

Only the transitions declared in `backend/services/orderService.js` are accepted. Student
cancellation is allowed from Placed or Accepted; the warehouse can reject a Placed order. Packing
must be completed before Ready, and only an administrator can confirm collection after verifying
the pickup code.

Checkout stores the current database price in `priceAtOrder`, calculates the total on the server,
sets `paymentMethod` to `Pay at Counter`, and leaves payment pending until the in-person handover.
Online payment and home delivery are not part of this application.

## How overselling is prevented

`createOrderFromCart()` in `backend/services/checkoutService.js` re-reads the cart and conditionally
reserves each product. `reserveProduct()` uses a MongoDB update filter that requires
`stockQuantity - reservedQuantity >= requested quantity`, then increments `reservedQuantity`
atomically. The database condition—not a client-provided quantity check—is the final guard.

When MongoDB supports transactions, checkout reserves all items, creates the order, and deletes the
cart in a transaction. On standalone MongoDB, the service locks checkout for that student's cart,
uses the same conditional reservations, and compensates by restoring earlier reservations and
unlocking the cart if any later line or order creation fails. The Phase 5 integration test covers
server-priced checkout, a concurrent no-oversell race, and multi-item rollback.

Cancellation and rejection release reservations. Collection conditionally decrements
`stockQuantity` and `reservedQuantity` together. The non-transaction fallback claims Ready→Collected
once and restores inventory/status if the inventory update fails.

## Pickup codes and collection

`createPickupCode()` in `backend/services/checkoutService.js` generates a random code in the
`UC-#####` format. The unique `pickupCode` index on `Order` prevents duplicate persisted codes;
order creation retries collisions up to the configured attempt limit.

Warehouse staff submit the code to `POST /api/admin/orders/verify-code`. The backend distinguishes
malformed/unknown codes, already-collected orders, and orders that are not Ready. A successful
verification returns the order summary; `POST /api/admin/orders/:id/confirm-collection` validates
the code again and atomically completes collection. The code check and stock update are implemented
by `findOrderByPickupCode()` and `confirmOrderCollection()` in
`backend/services/orderService.js`.

## Role-based access

`protect()` in `backend/middleware/authMiddleware.js` verifies the JWT and reloads the User record
on each protected request. This means a deactivated account's existing token is rejected on its
next request. `requireRole()` blocks requests outside the route's allowed role with HTTP 403.
`backend/routes/adminRoutes.js` applies both checks to all admin endpoints; cart, order, profile,
and notification routes require the student role. `ProtectedRoute` in
`frontend/src/components/shared/ProtectedRoute.jsx` provides the matching client-side route guard
and sends role mismatches to the 403 page.

## Business-rule enforcement map

| Rule | Enforcement point |
| --- | --- |
| Only students order; admin APIs are blocked for students | `backend/routes/cartRoutes.js`, `backend/routes/orderRoutes.js`, `backend/routes/adminRoutes.js`, `protect()` / `requireRole()` in `backend/middleware/authMiddleware.js`, and `ProtectedRoute` in the frontend |
| Server computes prices and totals | `buildOrder()` and `createOrderFromCart()` in `backend/services/checkoutService.js` |
| Atomic stock reservation; rollback all items on failure | `reserveProduct()`, `checkoutWithTransaction()`, `checkoutWithoutTransaction()`, and `rollbackFallbackCheckout()` in `backend/services/checkoutService.js` |
| Cancel/reject release stock; collection decrements on-hand and reserved stock | `transitionOrder()`, `releaseReservations()`, and `confirmOrderCollection()` in `backend/services/orderService.js` |
| Only legal order transitions are allowed | `TRANSITIONS`, `assertTransitionAllowed()`, and `transitionOrder()` in `backend/services/orderService.js` |
| Ready creates an in-app notification | `createReadyNotification()` and the Ready handling in `transitionOrder()` in `backend/services/orderService.js` |
| Admin verifies pickup code before collection; code is unique | `createPickupCode()` / `createOrderWithRetries()` in `backend/services/checkoutService.js`; `findOrderByPickupCode()` / `confirmOrderCollection()` in `backend/services/orderService.js`; admin endpoints in `backend/routes/adminRoutes.js` |
| Inactive users are blocked; inactive products are hidden | `protect()` in `backend/middleware/authMiddleware.js`, login in `backend/controllers/authController.js`, and public catalog filtering in `backend/controllers/productController.js` |
| Passwords are hashed and not returned | `pre('save')`, `select: false`, and `toSafeObject()` in `backend/models/User.js`; login/profile response paths in `backend/controllers/authController.js` and `backend/controllers/userController.js` |

## Verification commands

```powershell
Set-Location backend
npm test
```

The four integration suites create and clean up isolated MongoDB databases. See the root
[README](../README.md) for local setup, environment templates, demo logins, and screenshots.
