import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  Boxes,
  ClipboardList,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  QrCode,
  Store,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const ADMIN_LINKS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree },
  { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
  { to: '/admin/orders', label: 'Orders', icon: ClipboardList },
  { to: '/admin/collection', label: 'Counter Pickup', icon: QrCode },
  { to: '/admin/users', label: 'Users', icon: Users },
];

export function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen flex bg-surface-canvas">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col bg-brand-navy text-white shrink-0">
        <div className="flex h-16 items-center gap-2.5 px-6 border-b border-white/10">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-accent text-white">
            <Store className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <span className="font-display text-base font-bold block leading-none">UniCart</span>
            <span className="text-[11px] text-brand-accent-soft block mt-0.5">
              Warehouse Portal
            </span>
          </div>
        </div>
        <nav className="flex-1 space-y-1 p-4">
          {ADMIN_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-brand-accent text-white'
                      : 'text-white/75 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
        <div className="p-4 border-t border-white/10 space-y-2">
          <Link
            to="/"
            className="block rounded-xl bg-white/10 px-3.5 py-2 text-center text-xs font-semibold text-white hover:bg-white/20"
          >
            View Public Storefront
          </Link>
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-status-red/20 px-3.5 py-2 text-xs font-semibold text-status-red-bg hover:bg-status-red/30"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden bg-brand-navy/50 backdrop-blur-sm">
          <aside className="w-64 bg-brand-navy text-white h-full flex flex-col">
            <div className="flex h-16 items-center justify-between px-5 border-b border-white/10">
              <span className="font-display font-bold">Warehouse Portal</span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close sidebar"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-4">
              {ADMIN_LINKS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                        isActive ? 'bg-brand-accent text-white' : 'text-white/75'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </aside>
          <div className="flex-1" onClick={() => setSidebarOpen(false)} aria-hidden="true" />
        </div>
      )}

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-surface-border bg-white/90 backdrop-blur-md px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
              className="lg:hidden rounded-xl p-2 text-brand-navy hover:bg-brand-lavender"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <h1 className="min-w-0 truncate font-display text-sm font-bold text-brand-navy sm:text-base">
              Campus Warehouse Command Center
            </h1>
          </div>
          <div className="flex items-center gap-2">
            {user && (
              <span className="hidden sm:inline-flex rounded-full bg-surface-muted px-3 py-1 text-xs font-semibold text-brand-navy">
                {user.name}
              </span>
            )}
            <span className="hidden rounded-full bg-brand-lavender px-3 py-1 text-xs font-semibold text-brand-accent sm:inline-flex">
              Counter Pickup Only
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
