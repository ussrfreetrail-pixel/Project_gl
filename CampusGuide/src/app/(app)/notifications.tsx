import type { Metadata } from 'expo-router/server';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppShell } from '@/components/AppShell';
import { AsyncView, Banner, Card, InfoRow, PrimaryButton, SectionTitle } from '@/components/ui';
import { colors, radius, space } from '@/constants/theme';
import { useNotifications } from '@/context/NotificationsContext';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useI18n } from '@/i18n/LocaleContext';

export function generateMetadata(): Metadata {
  return { title: 'Notifications — Campus Guide' };
}

export default function NotificationsScreen() {
  const { t, localized } = useI18n();
  const { contentMax } = useBreakpoint();
  const { data, loading, error, unreadCount, markRead, markAllRead } = useNotifications();
  const empty = !loading && !error && data.length === 0;

  return (
    <AppShell titleKey="notificationsTitle">
      <View style={[styles.centered, { maxWidth: Math.min(contentMax, 760) }]}>
        <Banner text={t('notificationDemoNotice')} />
        {unreadCount > 0 ? (
          <PrimaryButton label={t('markAllRead')} onPress={() => void markAllRead()} />
        ) : null}
        <Card>
          <AsyncView loading={loading} error={error} empty={empty}>
            {data.map((item) => (
              <Card key={item.id} style={styles.item}>
                <SectionTitle>{localized(item.title)}</SectionTitle>
                <InfoRow label={t('date')} value={item.date} />
                <InfoRow label={t('status')} value={item.read ? t('read') : t('unreadStatus')} />
                <InfoRow label="" value={localized(item.body)} />
                {!item.read ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => void markRead(item.id)}
                    style={({ pressed, hovered }) => [
                      styles.readButton,
                      hovered ? styles.readHover : null,
                      pressed ? styles.readPressed : null,
                    ]}
                  >
                    <Text style={styles.readText}>{t('markRead')}</Text>
                  </Pressable>
                ) : null}
              </Card>
            ))}
          </AsyncView>
        </Card>
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  centered: { width: '100%', alignSelf: 'center' },
  item: { backgroundColor: colors.white },
  readButton: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: colors.navy,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: space.sm,
  },
  readHover: { backgroundColor: '#eef4fb' },
  readPressed: { opacity: 0.75 },
  readText: { color: colors.navy, fontWeight: '700' },
});
