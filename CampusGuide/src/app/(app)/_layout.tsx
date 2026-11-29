import { Redirect, Stack } from 'expo-router';
import { SessionGate } from '@/components/SessionGate';
import { useSession } from '@/context/SessionContext';

export default function AuthenticatedLayout() {
  const { status } = useSession();

  if (status === 'loading') {
    return <SessionGate />;
  }
  if (status === 'guest') {
    return <Redirect href="/login" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
