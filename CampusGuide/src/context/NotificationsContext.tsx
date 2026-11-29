import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { campusDataSource, type NotificationItem } from '@/data';
import { useSession } from '@/context/SessionContext';
import { logEvent } from '@/utils/log';

type NotificationState = {
  data: NotificationItem[];
  loading: boolean;
  error: string | null;
  unreadCount: number;
  refresh: () => Promise<void>;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
};

const NotificationsContext = createContext<NotificationState | null>(null);

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { status } = useSession();
  const [data, setData] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const items = await campusDataSource.getNotifications();
      setData(items);
      setError(null);
      setLoading(false);
    } catch {
      setError('load_error');
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (status !== 'authenticated') {
      return;
    }
    void Promise.resolve().then(() => {
      void refresh();
    });
  }, [status, refresh]);

  const markRead = useCallback(
    async (id: string) => {
      try {
        await campusDataSource.markNotificationRead(id);
        logEvent('notification_mark_read');
        await refresh();
      } catch {
        setError('load_error');
      }
    },
    [refresh],
  );

  const markAllRead = useCallback(async () => {
    try {
      await campusDataSource.markAllNotificationsRead();
      logEvent('notification_mark_all_read');
      await refresh();
    } catch {
      setError('load_error');
    }
  }, [refresh]);

  const value = useMemo<NotificationState>(() => {
    const activeData = status === 'authenticated' ? data : [];
    return {
      data: activeData,
      loading: status === 'authenticated' ? loading : status === 'loading',
      error: status === 'authenticated' ? error : null,
      unreadCount: activeData.filter((item) => !item.read).length,
      refresh,
      markRead,
      markAllRead,
    };
  }, [status, data, loading, error, refresh, markRead, markAllRead]);

  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>;
}

export function useNotifications(): NotificationState {
  const value = useContext(NotificationsContext);
  if (!value) {
    throw new Error('useNotifications must be used inside NotificationsProvider');
  }
  return value;
}
