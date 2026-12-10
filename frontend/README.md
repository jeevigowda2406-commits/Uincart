# UniCart Frontend

React + Vite + Tailwind CSS client for **UniCart – Smart Campus Store & Warehouse Management System**.

## Structure

- `src/assets/` — Static assets
- `src/components/ui/` — Reusable design-system primitives (`Button`, `Input`, `Select`, `Modal`, `Drawer`, `Toast`, `Badge`, `Card`, `Table`, `Pagination`, `Stepper`, `Skeleton`, `EmptyState`, `ConfirmDialog`)
- `src/components/layout/` — Navigation bars, sidebars, and footers
- `src/components/shared/` — Domain-shared widgets
- `src/layouts/` — `PublicLayout`, `StudentLayout`, `AdminLayout`
- `src/pages/` — `public/`, `auth/`, `student/`, `admin/`
- `src/context/` — React Context providers
- `src/hooks/` — Custom hooks
- `src/services/` — Axios API client & service modules
- `src/utils/` — Formatters & helpers

## Setup

1. Copy `.env.example` to `.env` and configure `VITE_API_URL` if the API is not at
   `http://localhost:5001/api`.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run dev server:
   ```bash
   npm run dev
   ```
4. Build production bundle:
   ```bash
   npm run build
   ```
5. Run the focused auth error-message tests:
   ```bash
   npm test
   ```
