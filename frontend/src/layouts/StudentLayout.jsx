import { Link, NavLink, Outlet } from 'react-router-dom';
import { Grid, Home, LogOut, PackageCheck, ShoppingCart, Store, User } from 'lucide-react';
import { NotificationBell } from '../components/shared/NotificationBell';
import { NotificationProvider } from '../context/NotificationContext';
import { useAuth } from '../hooks/useAuth';

const STUDENT_LINKS = [
  { to: '/student', label: 'Home', icon: Home, end: true },
  { to: '/student/products', label: 'Catalog', icon: Grid },
  { to: '/student/orders', label: 'Orders', icon: PackageCheck },
  { to: '/student/profile', label: 'Profile', icon: User },
];

export function StudentLayout() {
  const { user, logout } = useAuth();

  return (
    <NotificationProvider enabled={user?.role === 'student'}>
      <StudentLayoutContent user={user} logout={logout} />
    </NotificationProvider>
  );
}

function StudentLayoutContent({ user, logout }) {
  return (
    <div className="min-h-screen flex flex-col bg-surface-canvas pb-16 lg:pb-0">
      <header className="sticky top-0 z-40 border-b border-surface-border bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/student" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-navy text-white">
              <Store className="h-5 w-5" aria-hidden="true" />
            </div>
            <span className="font-display text-base font-bold text-brand-navy">UniCart</span>
          </Link>

          <nav className="hidden lg:flex items-center gap-6">
            {STUDENT_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `text-sm font-semibold transition-colors ${
                    isActive ? 'text-brand-accent' : 'text-ink-muted hover:text-brand-navy'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {user && (
              <span className="hidden sm:inline-flex rounded-full bg-brand-lavender px-3 py-1 font-mono text-xs font-semibold text-brand-navy">
                {user.usn}
              </span>
            )}
            {user?.role === 'student' && <NotificationBell />}
            <Link
              to="/student/cart"
              aria-label="Shopping Cart"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-muted text-brand-navy hover:bg-brand-lavender transition-colors"
            >
              <ShoppingCart className="h-5 w-5" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={logout}
              aria-label="Sign out"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-muted text-ink-muted hover:bg-status-red-bg hover:text-status-red transition-colors"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <Outlet />
      </main>

      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Student mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 grid h-16 grid-cols-4 border-t border-surface-border bg-white/95 backdrop-blur-md"
      >
        {STUDENT_LINKS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
                  isActive ? 'text-brand-accent' : 'text-ink-muted'
                }`
              }
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
