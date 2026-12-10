import { Link, Outlet } from 'react-router-dom';
import { LogOut, Store } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export function PublicLayout() {
  const { user, isAuthenticated, logout } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-surface-canvas">
      <header className="sticky top-0 z-40 border-b border-surface-border bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-navy text-white shadow-sm">
              <Store className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <span className="font-display text-base font-bold text-brand-navy block leading-none">
                UniCart
              </span>
              <span className="text-[11px] font-semibold text-brand-accent block mt-0.5">
                Campus Store
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-ink-muted">
            <Link to="/" className="hover:text-brand-navy transition-colors">
              Home
            </Link>
            <Link to="/student" className="hover:text-brand-navy transition-colors">
              Student Portal
            </Link>
            <Link to="/admin/login" className="hover:text-brand-navy transition-colors">
              Warehouse Admin
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            {isAuthenticated ? (
              <>
                <Link
                  to={user.role === 'admin' ? '/admin' : '/student'}
                  className="rounded-full bg-brand-lavender px-3 py-1.5 font-mono text-xs font-semibold text-brand-navy"
                >
                  {user.usn}
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold text-ink-muted hover:bg-surface-muted hover:text-brand-navy"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl px-3.5 py-2 text-sm font-semibold text-brand-navy hover:bg-brand-lavender transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="rounded-xl bg-brand-navy px-4 py-2 text-sm font-semibold text-white hover:bg-brand-accent transition-colors shadow-sm"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-surface-border bg-brand-navy py-8 text-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8 text-xs text-white/80">
          <p>© 2026 UniCart Campus Store. Counter Pickup Only — Pay at Collection Counter.</p>
          <p>Academic Block A, Ground Floor • Mon–Sat</p>
        </div>
      </footer>
    </div>
  );
}
