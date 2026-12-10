import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/shared/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { PublicLayout } from './layouts/PublicLayout';
import { StudentLayout } from './layouts/StudentLayout';
import { AdminLoginPage } from './pages/auth/AdminLoginPage';
import { StudentLoginPage } from './pages/auth/StudentLoginPage';
import { StudentRegisterPage } from './pages/auth/StudentRegisterPage';
import { ForbiddenPage } from './pages/public/ForbiddenPage';
import { NotFoundPage } from './pages/public/NotFoundPage';
import { ProductDetailsPage } from './pages/student/ProductDetailsPage';
import { ProductListingPage } from './pages/student/ProductListingPage';
import { StudentHomePage } from './pages/student/StudentHomePage';
import { CartPage } from './pages/student/CartPage';
import { CheckoutPage } from './pages/student/CheckoutPage';
import { MyOrdersPage } from './pages/student/MyOrdersPage';
import { OrderTrackingPage } from './pages/student/OrderTrackingPage';
import { NotificationsPage } from './pages/student/NotificationsPage';
import { StudentProfilePage } from './pages/student/StudentProfilePage';

const LandingPage = lazy(() =>
  import('./pages/public/LandingPage').then((module) => ({ default: module.LandingPage }))
);
const AdminLayout = lazy(() =>
  import('./layouts/AdminLayout').then((module) => ({ default: module.AdminLayout }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/admin/AdminDashboardPage').then((module) => ({ default: module.AdminDashboardPage }))
);
const AdminProductsPage = lazy(() =>
  import('./pages/admin/AdminProductsPage').then((module) => ({ default: module.AdminProductsPage }))
);
const AdminCategoriesPage = lazy(() =>
  import('./pages/admin/AdminCategoriesPage').then((module) => ({ default: module.AdminCategoriesPage }))
);
const AdminInventoryPage = lazy(() =>
  import('./pages/admin/AdminInventoryPage').then((module) => ({ default: module.AdminInventoryPage }))
);
const AdminOrdersPage = lazy(() =>
  import('./pages/admin/AdminOrdersPage').then((module) => ({ default: module.AdminOrdersPage }))
);
const CollectionPage = lazy(() =>
  import('./pages/admin/CollectionPage').then((module) => ({ default: module.CollectionPage }))
);
const AdminUsersPage = lazy(() =>
  import('./pages/admin/AdminUsersPage').then((module) => ({ default: module.AdminUsersPage }))
);

function RouteLoading() {
  return (
    <div role="status" className="mx-auto flex min-h-[50vh] max-w-7xl items-center justify-center px-4 text-sm font-semibold text-brand-navy">
      Loading UniCart…
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<RouteLoading />}>
          <Routes>
            <Route path="/" element={<LandingPage />} />

            <Route element={<PublicLayout />}>
              <Route path="/login" element={<StudentLoginPage />} />
              <Route path="/register" element={<StudentRegisterPage />} />
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route path="/403" element={<ForbiddenPage />} />
              <Route path="/404" element={<NotFoundPage />} />
            </Route>

            <Route element={<ProtectedRoute allowedRoles={['student', 'admin']} redirectTo="/login" />}>
              <Route path="/student" element={<StudentLayout />}>
                <Route index element={<StudentHomePage />} />
                <Route path="products" element={<ProductListingPage />} />
                <Route path="products/:id" element={<ProductDetailsPage />} />
                <Route element={<ProtectedRoute allowedRoles={['student']} redirectTo="/403" />}>
                  <Route path="cart" element={<CartPage />} />
                  <Route path="checkout" element={<CheckoutPage />} />
                  <Route path="orders" element={<MyOrdersPage />} />
                  <Route path="orders/:id" element={<OrderTrackingPage />} />
                  <Route path="notifications" element={<NotificationsPage />} />
                  <Route path="profile" element={<StudentProfilePage />} />
                </Route>
              </Route>
            </Route>

            <Route element={<ProtectedRoute allowedRoles={['admin']} redirectTo="/admin/login" />}>
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<AdminDashboardPage />} />
                <Route path="products" element={<AdminProductsPage />} />
                <Route path="categories" element={<AdminCategoriesPage />} />
                <Route path="inventory" element={<AdminInventoryPage />} />
                <Route path="orders" element={<AdminOrdersPage />} />
                <Route path="collection" element={<CollectionPage />} />
                <Route path="users" element={<AdminUsersPage />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/404" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}
