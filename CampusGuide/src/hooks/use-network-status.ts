import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

/**
 * The mock data layer never calls the network on native. On web, the browser's
 * online/offline events drive the structural offline banner in AppShell.
 */
export function useNetworkStatus() {
  const [online, setOnline] = useState(true);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') {
      return;
    }

    const update = () => setOnline(navigator.onLine !== false);
    update();
    window.addEventListener('online', update);
    window.addEventListener('offline', update);

    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);

  return { online, offline: !online };
}
