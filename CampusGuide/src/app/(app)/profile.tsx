import { useRouter } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { StyleSheet, View } from 'react-native';
import { AppShell } from '@/components/AppShell';
import { AsyncView, Card, InfoRow, PrimaryButton, SectionTitle, SecondaryButton } from '@/components/ui';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useSession } from '@/context/SessionContext';
import { campusDataSource } from '@/data';
import { useAsyncData } from '@/hooks/use-async-data';
import { useI18n } from '@/i18n/LocaleContext';
import { logEvent } from '@/utils/log';

export function generateMetadata(): Metadata {
  return { title: 'Profil | Profile — Campus Guide' };
}

export default function ProfileScreen() {
  const { t, localized } = useI18n();
  const router = useRouter();
  const { contentMax } = useBreakpoint();
  const { session, signOut } = useSession();

  const profileState = useAsyncData(async () => {
    const [profile, classKey] = await Promise.all([
      campusDataSource.getProfile(),
      campusDataSource.getClassLabel(),
    ]);
    return { profile, classKey };
  }, 'profile');

  return (
    <AppShell titleKey="profileTitle">
      <View style={[styles.centered, { maxWidth: Math.min(contentMax, 760) }]}>
        <AsyncView loading={profileState.loading} error={profileState.error}>
          {profileState.data && (
            <>
              <Card>
                <SectionTitle>{t('personalInfo')}</SectionTitle>
                <InfoRow label={t('name')} value={profileState.data.profile.name} />
                <InfoRow label={t('email')} value={profileState.data.profile.email} />
                <InfoRow label={t('phone')} value={profileState.data.profile.phone} />
                <InfoRow label={t('classInfo')} value={profileState.data.classKey} />
                <InfoRow
                  label={t('teacher')}
                  value={localized(profileState.data.profile.teacherLabel)}
                />
                <InfoRow label={t('accountRole')} value={t(session?.role ?? 'student')} />
              </Card>
              <Card>
                <PrimaryButton
                  label={t('editProfile')}
                  onPress={() => {
                    logEvent('profile_edit');
                    router.push('/edit-profile');
                  }}
                />
                <SecondaryButton
                  label={t('settings')}
                  onPress={() => {
                    logEvent('profile_settings');
                    router.push('/settings');
                  }}
                />
                <SecondaryButton
                  label={t('points')}
                  onPress={() => {
                    logEvent('profile_points');
                    router.push('/points');
                  }}
                />
                <SecondaryButton
                  label={t('logout')}
                  onPress={() => {
                    void signOut().then(() => router.replace('/login'));
                    logEvent('profile_logout');
                  }}
                />
              </Card>
            </>
          )}
        </AsyncView>
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  centered: { width: '100%', alignSelf: 'center' },
});
