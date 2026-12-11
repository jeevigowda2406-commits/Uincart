# UniCart — Smart Campus Store & Warehouse Management System

UniCart is a college-exclusive store workflow: students order online, warehouse staff pack the
order, and the student collects it at the college counter using a unique pickup code. Payment is
made at the counter. UniCart does not provide home delivery, online payment, marketplace listings,
or prescription medicine.

## Requirements

- Node.js 20.19 or newer
- MongoDB (local MongoDB or a MongoDB connection string)
- npm

## Run locally

### Backend

```powershell
Set-Location backend
Copy-Item .env.example .env
npm install
npm run seed
npm run dev
```

The API listens on `http://localhost:5001` by default. Set `MONGO_URI` and replace the
`JWT_SECRET` placeholder in `backend/.env` with a random value of at least 32 characters before
starting the service.

### Frontend

In a second terminal:

```powershell
Set-Location frontend
Copy-Item .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`. The default `VITE_API_URL` is
`/api`; Vite proxies API and upload requests to `http://127.0.0.1:5001` during local development.
For a different backend address, set `VITE_API_URL` in `frontend/.env`.

For production builds, run `npm run build` in `frontend`; run the API with `npm start` in
`backend`.

## Environment variables

The complete templates are [backend/.env.example](backend/.env.example) and
[frontend/.env.example](frontend/.env.example).

Backend variables:

| Variable | Purpose |
| --- | --- |
| `PORT` | Express listening port |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | JWT signing secret and lifetime |
| `CLIENT_URL` | Allowed frontend origin for CORS |
| `SEED_DATABASE_ON_START` | Run the idempotent sample-data seed before accepting API requests |
| `LOW_STOCK_THRESHOLD` | Available-stock quantity at or below which an item is low |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Optional image hosting; local `/uploads` is used when these are empty |
| `ADMIN_NAME`, `ADMIN_USN`, `ADMIN_EMAIL`, `ADMIN_PHONE`, `ADMIN_PASSWORD` | Admin account created by the seed script; `ADMIN_PASSWORD` must be set explicitly |
| `NODE_ENV` | Runtime environment |

Frontend variables:

| Variable | Purpose |
| --- | --- |
| `VITE_API_URL` | Backend API base URL |

Never commit `.env` files. The repository ignores them while keeping `.env.example` files tracked.

## Seeded demo accounts

`npm run seed` idempotently adds the five categories, 42 products, three sample students, configured
demo accounts, and sample orders across the Placed, Packing, and Ready states. It does not delete
existing users, products, categories, or orders and does not print passwords or connection strings.

## Production frontend and API

`netlify.toml` builds the frontend from `frontend/` and sets its API URL to the existing Render
backend. Render must have `CLIENT_URL=https://uni-cart-x.netlify.app`, valid `MONGO_URI` and
`JWT_SECRET` values, and the admin/demo-student seed credentials configured as service environment
variables. `SEED_DATABASE_ON_START=true` runs the same idempotent seed before the API starts; leave
it enabled to restore missing demo records safely on future deploys. Never commit those values.

Default demo logins:

| Portal | Identifier | Password |
| --- | --- | --- |
| Student | `1MS22CS042` or `aarav.mehta@campus.edu` | `Student@2026` |
| Warehouse admin | `admin@campus-unicart.edu` or `ADMIN001` | Value configured as `ADMIN_PASSWORD` |

These are development-only credentials. Change the admin seed variables and `JWT_SECRET` before
using a non-disposable database.

## Tests and API requests

With MongoDB available through `backend/.env` (or the local default), run the Phase 5–8 integration
suite:

```powershell
Set-Location backend
npm test
```

The runner executes the isolated Phase 5, 6, 7, and 8 integration tests sequentially. Each test
uses a unique temporary database and removes it when finished. Individual suites are available as
`npm run test:phase5` through `npm run test:phase8`.

Import [postman/UniCart-API.postman_collection.json](postman/UniCart-API.postman_collection.json)
into Postman. Set or override the collection variables for the API URL and demo credentials, then
run the folders in order to exercise registration/login, products, cart/checkout, status changes,
pickup verification/collection, and notifications.

Additional backend endpoint and workflow notes are in [backend/README.md](backend/README.md).

Run the frontend checks from `frontend/`:

```powershell
npm test
npm run lint
npm run build
```

## Key screens

Representative screen captures from the live seeded application:

| Landing page | Student catalog | Student order tracking | Admin dashboard |
| --- | --- | --- | --- |
| ![UniCart landing page](docs/screenshots/landing-page.png) | ![Student product catalog](docs/screenshots/student-catalog.png) | ![Student order tracking](docs/screenshots/student-order-tracking.png) | ![Warehouse dashboard](docs/screenshots/admin-dashboard.png) |

## Viva and final audit

- [Viva notes](docs/VIVA.md): architecture, models, order lifecycle, stock reservations, pickup
  codes, role access, and business-rule enforcement.
- [Final feature checklist](docs/FINAL-CHECKLIST.md): page, feature, and business-rule status with
  implementing files.
