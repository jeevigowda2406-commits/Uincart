# UniCart Backend

Express + MongoDB REST API for **UniCart – Smart Campus Store & Warehouse Management System**.

## Structure

- `config/` — Environment validation & MongoDB connection
- `controllers/` — Route handlers
- `middleware/` — Auth, role-check, validation, rate-limit, error handling
- `models/` — Mongoose schemas (`User`, `Category`, `Product`, `Cart`, `Order`, `Notification`)
- `routes/` — REST endpoints under `/api`
- `services/` — Business logic & atomic stock reservation
- `utils/` — Helpers (pickup codes, token signing, upload fallback)
- `seed/` — Database seed script (`npm run seed`)
- `uploads/` — Local image upload fallback when Cloudinary env keys are absent

## Setup

1. Copy `.env.example` to `.env`, set `MONGO_URI` and `ADMIN_PASSWORD`, and replace `JWT_SECRET`
   with a random value of at least 32 characters.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run development server:
   ```bash
   npm run dev
   ```
4. Health check: `GET http://localhost:5001/api/health`

## Admin catalog endpoints

These endpoints require an admin Bearer token:

- `GET /api/admin/products` — list products, including archived items
- `POST /api/admin/products` and `PUT /api/admin/products/:id` — create or update a product
- `PATCH /api/admin/products/:id/stock` — set on-hand stock, not below reserved quantity
- `PATCH /api/admin/products/:id/status` — archive or restore a product
- `GET /api/admin/categories` — list categories with linked product counts
- `POST /api/admin/categories` and `PUT /api/admin/categories/:id` — create or update a category
- `DELETE /api/admin/categories/:id` — delete a category only when it has no linked products

Product and category create/update requests use `multipart/form-data` when uploading an optional
`image` field. JPEG, PNG, and WebP files up to 5 MB are accepted.

## Student cart and checkout

These endpoints require a student Bearer token:

- `GET /api/cart` — return the student's cart with current active product details
- `POST /api/cart/items` — add `{ "productId": "...", "quantity": 1 }`
- `PATCH /api/cart/items/:productId` — set `{ "quantity": 2 }`
- `DELETE /api/cart/items/:productId` — remove a cart item
- `POST /api/orders/checkout` — atomically reserve available stock, create a counter-payment
  order, and clear the cart

Cart edits do not reserve inventory. Checkout recalculates prices from MongoDB and uses conditional
stock updates to prevent overselling. Replica-set deployments use a MongoDB transaction; standalone
MongoDB uses guarded reservations and compensating rollback if checkout fails.

## Order workflow

Student Bearer token:

- `GET /api/orders/mine` — list the student's orders
- `GET /api/orders/:id` — retrieve an order owned by the student
- `PATCH /api/orders/:id/cancel` — cancel a Placed or Accepted order and release its reservation

Admin Bearer token:

- `GET /api/admin/orders?status=Placed` — list orders, optionally filtered by status
- `GET /api/admin/orders/:id` — order detail and status history
- `PATCH /api/admin/orders/:id/status` — advance Placed to Accepted/Rejected, Accepted to Packing,
  or Packing to Ready
- `POST /api/admin/orders/verify-code` with `{ "pickupCode": "UC-12345" }` — verify that a pickup
  code belongs to an order that is Ready
- `POST /api/admin/orders/:id/confirm-collection` with `{ "pickupCode": "UC-12345" }` — confirm
  the code again and mark the Ready order Collected

Invalid transitions return HTTP 400. Rejected and student-cancelled orders release reserved
inventory. Pickup-code errors distinguish malformed codes, unknown codes, already-collected orders,
and orders that are not Ready. Collection is admin-only and decrements `stockQuantity` and
`reservedQuantity` together. Replica-set deployments use a transaction; standalone MongoDB uses a
conditional Ready-to-Collected claim and compensating rollback.

## Student notifications

These endpoints require a student Bearer token:

- `GET /api/notifications` — list notifications newest first and return the unread count
- `PATCH /api/notifications/:id` with `{ "isRead": true }` — mark one notification read or unread
- `PATCH /api/notifications/read-all` — mark all the student's notifications read

An in-app notification is created when an order becomes Ready. The student app refreshes the bell
and notification list every 20 seconds.

## Admin analytics and student accounts

Admin Bearer token:

- `GET /api/admin/stats` — server-aggregated order totals, status counts, popular products,
  collected-only sales for the last seven days, recent orders, and low-stock inventory
- `GET /api/admin/users?q=...` — search students by name or USN
- `GET /api/admin/users/:id/orders` — view a student's recent order history
- `PATCH /api/admin/users/:id/status` with `{ "isActive": false }` — activate or deactivate a
  student; deactivation blocks their existing token on its next protected request

Student Bearer token:

- `GET /api/users/profile` and `PUT /api/users/profile` — view and update name and phone
- `POST /api/users/profile/avatar` — upload a JPEG, PNG, or WebP avatar up to 5 MB
- `GET /api/users/profile/orders` — view personal order history
- `PUT /api/auth/change-password` — change password after providing the current password

## Integration tests

With MongoDB available through `MONGO_URI` (or the local default), run the complete integration
suite with:

```bash
npm test
```

The runner executes Phase 5 through Phase 8 sequentially and stops on the first failure. Each
integration test uses a unique temporary database and drops it on completion. The individual
Phase 5-8 suites can also be run with `npm run test:phase5`, `npm run test:phase6`,
`npm run test:phase7`, and `npm run test:phase8`.
