import { Redirect, Stack } from 'expo-router';
import { SessionGate } from '@/components/SessionGate';
import { useSession } from '@/context/SessionContext';

export default function PublicLayout() {
  const { status } = useSession();

  if (status === 'loading') {
    return <SessionGate />;
  }
  if (status === 'authenticated') {
    return <Redirect href="/home" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
