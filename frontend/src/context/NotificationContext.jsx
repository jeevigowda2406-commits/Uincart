import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { notificationService } from '../services/notificationService';

const NotificationContext = createContext(null);

function getErrorMessage(error) {
  return error.response?.data?.message || 'Unable to load notifications. Please retry.';
}

export function NotificationProvider({ children, enabled }) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async ({ showLoading = false } = {}) => {
    if (showLoading) setLoading(true);
    try {
      const result = await notificationService.getNotifications();
      setNotifications(result.notifications);
      setUnreadCount(result.unreadCount);
      setError('');
      return true;
    } catch (loadError) {
      setError(getErrorMessage(loadError));
      return false;
    } finally {
      if (showLoading) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      setNotifications([]);
      setUnreadCount(0);
      setError('');
      return undefined;
    }

    loadNotifications({ showLoading: true });
    const intervalId = window.setInterval(() => loadNotifications(), 20_000);
    return () => window.clearInterval(intervalId);
  }, [enabled, loadNotifications]);

  const setNotificationRead = useCallback(async (id, isRead) => {
    try {
      const result = await notificationService.setRead(id, isRead);
      setNotifications((current) =>
        current.map((notification) =>
          notification._id === id ? result.notification : notification
        )
      );
      setUnreadCount(result.unreadCount);
      setError('');
      return true;
    } catch (updateError) {
      setError(getErrorMessage(updateError));
      return false;
    }
  }, []);

  const markAllRead = useCallback(async () => {
    try {
      const result = await notificationService.markAllRead();
      setNotifications((current) =>
        current.map((notification) => ({ ...notification, isRead: true }))
      );
      setUnreadCount(result.unreadCount);
      setError('');
      return true;
    } catch (updateError) {
      setError(getErrorMessage(updateError));
      return false;
    }
  }, []);

  const refresh = useCallback(
    () => loadNotifications({ showLoading: true }),
    [loadNotifications]
  );

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,
      loading,
      error,
      refresh,
      setNotificationRead,
      markAllRead,
    }),
    [notifications, unreadCount, loading, error, refresh, setNotificationRead, markAllRead]
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used inside a NotificationProvider');
  }
  return context;
}
