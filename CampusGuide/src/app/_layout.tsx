import { Stack } from 'expo-router';
import '@/global.css';
import { LocaleProvider } from '@/i18n/LocaleContext';
import { NotificationsProvider } from '@/context/NotificationsContext';
import { SessionProvider } from '@/context/SessionContext';

export default function RootLayout() {
  return (
    <LocaleProvider>
      <SessionProvider>
        <NotificationsProvider>
          <Stack screenOptions={{ headerShown: false }} />
        </NotificationsProvider>
      </SessionProvider>
    </LocaleProvider>
  );
}
