import { useState } from 'react';
import { useRouter } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppShell } from '@/components/AppShell';
import { AsyncView, Banner, Card, InfoRow, SectionTitle } from '@/components/ui';
import { appConfig } from '@/config/app';
import { colors, radius, space } from '@/constants/theme';
import { useNotifications } from '@/context/NotificationsContext';
import { campusDataSource } from '@/data';
import { useAsyncData } from '@/hooks/use-async-data';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useI18n } from '@/i18n/LocaleContext';
import type { TranslationKey } from '@/i18n/strings';
import { logEvent } from '@/utils/log';

export function generateMetadata(): Metadata {
  return { title: 'Accueil | Home — Campus Guide' };
}

const shortcuts: {
  labelKey: TranslationKey;
  path: '/schedule' | '/map' | '/resources' | '/points' | '/notifications';
}[] = [
  { labelKey: 'schedule', path: '/schedule' },
  { labelKey: 'map', path: '/map' },
  { labelKey: 'resources', path: '/resources' },
  { labelKey: 'points', path: '/points' },
  { labelKey: 'notifications', path: '/notifications' },
];

export default function HomeScreen() {
  const { t, localized } = useI18n();
  const router = useRouter();
  const { isPhone, isTablet } = useBreakpoint();
  const { unreadCount } = useNotifications();
  const [gridWidth, setGridWidth] = useState(0);
  const columns = isPhone ? 2 : isTablet ? 3 : 5;
  const tileWidth = gridWidth > 0 ? (gridWidth - space.sm * (columns - 1)) / columns : 150;

  const snapshot = useAsyncData(async () => {
    const [profile, classKey, sessions] = await Promise.all([
      campusDataSource.getProfile(),
      campusDataSource.getClassLabel(),
      campusDataSource.getSchedule(await campusDataSource.getClassLabel()),
    ]);
    return { profile, classKey, sessions };
  }, 'home');

  return (
    <AppShell titleKey="homeTitle">
      <AsyncView loading={snapshot.loading} error={snapshot.error}>
        {snapshot.data && (
          <>
            <Card>
              <Text style={styles.greeting}>
                {t('greeting')}, {snapshot.data.profile.name}
              </Text>
              <InfoRow label={t('classInfo')} value={snapshot.data.classKey} />
              <InfoRow label={t('role')} value={t('student')} />
            </Card>

            <Card>
              <SectionTitle>{t('nextSession')}</SectionTitle>
              {snapshot.data.sessions.length > 0 ? (
                <>
                  <Text style={styles.sessionTitle}>
                    {localized(snapshot.data.sessions[0].subject)}
                  </Text>
                  <InfoRow label={t('date')} value={snapshot.data.sessions[0].date} />
                  <InfoRow
                    label={t('time')}
                    value={`${snapshot.data.sessions[0].start}–${snapshot.data.sessions[0].end}`}
                  />
                  <InfoRow label={t('room')} value={snapshot.data.sessions[0].roomId} />
                  <InfoRow
                    label={t('teacher')}
                    value={
                      snapshot.data.sessions[0].teacherAbsent
                        ? `${snapshot.data.sessions[0].teacherName} — ${t('teacherAbsent')}`
                        : snapshot.data.sessions[0].teacherName
                    }
                  />
                </>
              ) : (
                <Banner text={t('noSessions')} />
              )}
            </Card>

            <Card>
              <SectionTitle>{t('shortcuts')}</SectionTitle>
              <View
                style={styles.shortcutGrid}
                onLayout={(event) => setGridWidth(event.nativeEvent.layout.width)}
              >
                {shortcuts.map((item) => (
                  <Pressable
                    accessibilityRole="button"
                    key={item.path}
                    onPress={() => {
                      logEvent('home_shortcut');
                      router.push(item.path);
                    }}
                    style={({ pressed, hovered }) => [
                      styles.shortcut,
                      { width: tileWidth },
                      hovered ? styles.shortcutHover : null,
                      pressed ? styles.shortcutPressed : null,
                    ]}
                  >
                    <Text style={styles.shortcutText}>{t(item.labelKey)}</Text>
                  </Pressable>
                ))}
              </View>
            </Card>

            <Banner
              text={`${t('lastUpdate')} : ${appConfig.timetableSource} — ${
                appConfig.timetableSourceDate || t('unavailable')
              }`}
            />
            <Banner text={`${unreadCount} ${t('unread')}`} tone="success" />
          </>
        )}
      </AsyncView>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  greeting: { color: colors.navy, fontSize: 20, fontWeight: '800', marginBottom: space.sm },
  sessionTitle: { color: colors.ink, fontSize: 17, fontWeight: '700', marginBottom: space.sm },
  shortcutGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, width: '100%' },
  shortcut: {
    minHeight: 64,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.md,
  },
  shortcutHover: { backgroundColor: '#eef4fb', borderColor: colors.navy },
  shortcutPressed: { backgroundColor: colors.card },
  shortcutText: { color: colors.navy, fontWeight: '700', textAlign: 'center' },
});
