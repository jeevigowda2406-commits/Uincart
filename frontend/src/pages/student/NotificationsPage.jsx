import { useState } from 'react';
import { Bell, CheckCheck, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, Card, EmptyState } from '../../components/ui';
import { useNotifications } from '../../context/NotificationContext';

function formatTime(value) {
  return new Date(value).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function NotificationsPage() {
  const {
    notifications,
    unreadCount,
    loading,
    error,
    refresh,
    setNotificationRead,
    markAllRead,
  } = useNotifications();
  const [updatingId, setUpdatingId] = useState('');
  const [markingAll, setMarkingAll] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  async function updateReadState(id, isRead) {
    setUpdatingId(id);
    await setNotificationRead(id, isRead);
    setUpdatingId('');
  }

  async function updateAllRead() {
    setMarkingAll(true);
    await markAllRead();
    setMarkingAll(false);
  }

  async function refreshList() {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-brand-navy">Notifications</h1>
          <p className="text-sm text-ink-muted">
            Updates about your campus-store orders.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={refreshList}
            loading={refreshing}
            aria-label="Refresh notifications"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Refresh
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={updateAllRead}
            loading={markingAll}
            disabled={!unreadCount}
          >
            <CheckCheck className="h-4 w-4" aria-hidden="true" />
            Mark all read
          </Button>
        </div>
      </div>

      <p className="sr-only" role="status" aria-atomic="true">
        {unreadCount === 1 ? '1 unread notification' : `${unreadCount} unread notifications`}
      </p>

      {error && (
        <p role="alert" className="rounded-xl bg-status-red-bg p-3 text-sm text-status-red">
          {error}
        </p>
      )}

      {loading ? (
        <Card className="animate-pulse space-y-3">
          <div className="h-4 w-1/3 rounded bg-surface-muted" />
          <div className="h-4 w-3/4 rounded bg-surface-muted" />
          <div className="h-4 w-1/2 rounded bg-surface-muted" />
        </Card>
      ) : notifications.length ? (
        <ul className="space-y-3">
          {notifications.map((notification) => (
            <li key={notification._id}>
              <Card
                className={`flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between ${
                  notification.isRead ? '' : 'border-brand-accent/30 bg-brand-lavender/30'
                }`}
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                      notification.isRead
                        ? 'bg-surface-muted text-ink-muted'
                        : 'bg-brand-lavender text-brand-accent'
                    }`}
                  >
                    <Bell className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-brand-navy">{notification.message}</p>
                    <time
                      dateTime={notification.createdAt}
                      className="mt-1 block text-xs text-ink-muted"
                    >
                      {formatTime(notification.createdAt)}
                    </time>
                    {notification.orderId && (
                      <Link
                        to={`/student/orders/${notification.orderId}`}
                        className="mt-2 inline-block text-xs font-semibold text-brand-accent hover:underline"
                      >
                        View order
                      </Link>
                    )}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  loading={updatingId === notification._id}
                  disabled={Boolean(updatingId && updatingId !== notification._id)}
                  onClick={() => updateReadState(notification._id, !notification.isRead)}
                  className="self-start sm:self-center"
                >
                  Mark {notification.isRead ? 'unread' : 'read'}
                </Button>
              </Card>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title="You are all caught up"
          description="Order updates will appear here when the warehouse is ready for you to collect."
        />
      )}
    </div>
  );
}
