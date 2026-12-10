import { useState } from 'react';
import { Bell } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useNotifications } from '../../context/NotificationContext';

function formatTime(value) {
  return new Date(value).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const { notifications, unreadCount, loading, error, setNotificationRead } = useNotifications();
  const recentNotifications = notifications.slice(0, 5);

  async function openNotification(notification) {
    if (!notification.isRead) {
      await setNotificationRead(notification._id, true);
    }
    setOpen(false);
  }

  return (
    <div className="relative">
      <button
        type="button"
        aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="notification-bell-panel"
        onClick={() => setOpen((current) => !current)}
        className="relative flex h-10 w-10 items-center justify-center rounded-full bg-surface-muted text-brand-navy transition-colors hover:bg-brand-lavender focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
      >
        <Bell className="h-5 w-5" aria-hidden="true" />
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute -right-1 -top-1 min-w-5 rounded-full bg-status-red px-1 text-center text-[10px] font-bold leading-5 text-white"
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>
      <span className="sr-only" role="status" aria-atomic="true">
        {unreadCount === 1 ? '1 unread notification' : `${unreadCount} unread notifications`}
      </span>

      {open && (
        <section
          id="notification-bell-panel"
          role="dialog"
          aria-label="Recent notifications"
          className="absolute right-0 z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-surface-border bg-white shadow-xl"
        >
          <div className="flex items-center justify-between border-b border-surface-border px-4 py-3">
            <h2 className="font-display text-sm font-bold text-brand-navy">Notifications</h2>
            <span className="text-xs text-ink-muted">
              {unreadCount ? `${unreadCount} unread` : 'All caught up'}
            </span>
          </div>
          {error && (
            <p role="alert" className="px-4 py-3 text-xs text-status-red">
              {error}
            </p>
          )}
          {loading ? (
            <p className="px-4 py-6 text-center text-sm text-ink-muted">
              Loading notifications...
            </p>
          ) : recentNotifications.length ? (
            <ul className="max-h-80 overflow-y-auto divide-y divide-surface-border">
              {recentNotifications.map((notification) => (
                <li key={notification._id}>
                  <Link
                    to={
                      notification.orderId
                        ? `/student/orders/${notification.orderId}`
                        : '/student/notifications'
                    }
                    onClick={() => openNotification(notification)}
                    className={`block px-4 py-3 transition-colors hover:bg-surface-muted ${
                      notification.isRead ? 'bg-white' : 'bg-brand-lavender/50'
                    }`}
                  >
                    <span className="flex items-start gap-2">
                      {!notification.isRead && (
                        <span
                          aria-label="Unread"
                          className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-accent"
                        />
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium text-brand-navy">
                          {notification.message}
                        </span>
                        <time
                          dateTime={notification.createdAt}
                          className="mt-1 block text-xs text-ink-muted"
                        >
                          {formatTime(notification.createdAt)}
                        </time>
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-6 text-center text-sm text-ink-muted">
              You do not have any notifications yet.
            </p>
          )}
          <Link
            to="/student/notifications"
            onClick={() => setOpen(false)}
            className="block border-t border-surface-border px-4 py-3 text-center text-sm font-semibold text-brand-accent hover:bg-brand-lavender"
          >
            View all notifications
          </Link>
        </section>
      )}
    </div>
  );
}
