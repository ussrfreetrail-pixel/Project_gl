import type { Metadata } from 'expo-router/server';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { AppShell } from '@/components/AppShell';
import { Banner, Card, InfoRow, PrimaryButton, SecondaryButton, SectionTitle, SegmentButton, TeamContactContent } from '@/components/ui';
import { colors, space } from '@/constants/theme';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useI18n } from '@/i18n/LocaleContext';
import { logEvent } from '@/utils/log';

export function generateMetadata(): Metadata {
  return {
    title: 'Bienvenue | Welcome — Campus Guide',
    description: 'Unofficial FSM student campus guide.',
  };
}

export default function WelcomeScreen() {
  const { t, locale, setLocale } = useI18n();
  const router = useRouter();
  const { twoColumn } = useBreakpoint();

  return (
    <AppShell titleKey="welcomeTitle" variant="public">
      <View style={[styles.grid, twoColumn ? styles.gridTwo : null]}>
        <View style={styles.column}>
          <Card>
            <Text style={styles.subtitle}>{t('welcomeSubtitle')}</Text>
            <Text style={styles.description}>{t('welcomeDescription')}</Text>
            <Banner text={t('unofficialLong')} tone="warning" />
            <Banner text={t('demoNotice')} />
            <SectionTitle>{t('languageSection')}</SectionTitle>
            <View style={styles.languageRow}>
              <SegmentButton
                active={locale === 'fr'}
                label={t('french')}
                minWidth={96}
                onPress={() => {
                  setLocale('fr');
                  logEvent('welcome_locale_fr');
                }}
              />
              <SegmentButton
                active={locale === 'en'}
                label={t('english')}
                minWidth={96}
                onPress={() => {
                  setLocale('en');
                  logEvent('welcome_locale_en');
                }}
              />
            </View>
            <PrimaryButton
              label={t('login')}
              onPress={() => {
                logEvent('welcome_login');
                router.push('/login');
              }}
            />
            <SecondaryButton
              label={t('register')}
              onPress={() => {
                logEvent('welcome_register');
                router.push('/register');
              }}
            />
          </Card>
        </View>

        <View style={styles.column}>
          <Card>
            <TeamContactContent />
            <SectionTitle>{t('roles')}</SectionTitle>
            <InfoRow label={t('student')} value={t('studentAccess')} />
            <InfoRow label={t('teacher')} value={t('teacherAccess')} />
            <InfoRow label={t('admin')} value={t('adminAccess')} />
          </Card>
        </View>
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  grid: { gap: space.md, width: '100%' },
  gridTwo: { flexDirection: 'row', alignItems: 'flex-start' },
  column: { flex: 1, minWidth: 0 },
  subtitle: { color: colors.navy, fontSize: 22, fontWeight: '800', marginBottom: space.sm },
  description: { color: colors.ink, fontSize: 16, lineHeight: 24, marginBottom: space.md },
  languageRow: { flexDirection: 'row', marginBottom: space.md },
});
