import { useState } from 'react';
import type { Metadata } from 'expo-router/server';
import { StyleSheet, View } from 'react-native';
import { AppShell } from '@/components/AppShell';
import { AsyncView, Banner, Card, InfoRow, ModalSheet, PrimaryButton, SectionTitle, SegmentButton, TeamContactContent } from '@/components/ui';
import { space } from '@/constants/theme';
import { appConfig } from '@/config/app';
import { campusDataSource } from '@/data';
import { useAsyncData } from '@/hooks/use-async-data';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useI18n } from '@/i18n/LocaleContext';
import { logEvent } from '@/utils/log';

export function generateMetadata(): Metadata {
  return { title: 'Paramètres | Settings — Campus Guide' };
}

export default function SettingsScreen() {
  const { t, locale, setLocale } = useI18n();
  const { contentMax } = useBreakpoint();
  const [teamOpen, setTeamOpen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const settingsState = useAsyncData(async () => {
    const [visibility, weekState] = await Promise.all([
      campusDataSource.getBoardVisibility(),
      campusDataSource.getWeekState(),
    ]);
    return { visibility, weekState };
  }, reloadKey);
  const hidden = settingsState.data?.visibility.hidden ?? false;
  const weekState = settingsState.data?.weekState;
  const weekLabel = weekState
    ? weekState.anchor
      ? t(weekState.current === 'A' ? 'weekA' : 'weekB')
      : t('weekNotSet')
    : '';

  const toggleHidden = async () => {
    try {
      await campusDataSource.setBoardVisibility(!hidden);
      setReloadKey((current) => current + 1);
      logEvent('settings_board_visibility_toggle');
    } catch {
      logEvent('settings_board_visibility_failed');
    }
  };

  const chooseWeek = async (value: 'A' | 'B') => {
    try {
      await campusDataSource.setWeekSelection(value);
      setReloadKey((current) => current + 1);
      logEvent(value === 'A' ? 'settings_week_a' : 'settings_week_b');
    } catch {
      logEvent('settings_week_failed');
    }
  };

  return (
    <AppShell titleKey="settingsTitle">
      <View style={[styles.centered, { maxWidth: Math.min(contentMax, 760) }]}>
        <Card>
          <SectionTitle>{t('settingsTitle')}</SectionTitle>
          <InfoRow label={t('notificationPermission')} value={t('permissionStatusPlaceholder')} />
          <AsyncView loading={settingsState.loading} error={settingsState.error}>
            <SectionTitle>{t('week')}</SectionTitle>
            <InfoRow label={t('currentWeek')} value={weekLabel} />
            <View style={styles.weekRow}>
              <SegmentButton
                active={weekState?.current === 'A'}
                label={t('weekA')}
                onPress={() => void chooseWeek('A')}
              />
              <SegmentButton
                active={weekState?.current === 'B'}
                label={t('weekB')}
                onPress={() => void chooseWeek('B')}
              />
            </View>
            <Banner text={weekState?.anchor ? t('weekAutoHint') : t('weekChooseHint')} />
            <InfoRow label={t('hideFromBoard')} value={hidden ? t('hideMe') : t('showMe')} />
            <PrimaryButton
              label={hidden ? t('showMe') : t('hideMe')}
              onPress={() => void toggleHidden()}
            />
          </AsyncView>
          <SectionTitle>{t('languageSection')}</SectionTitle>
          <View style={styles.languageRow}>
            <SegmentButton
              active={locale === 'fr'}
              label={t('french')}
              onPress={() => {
                setLocale('fr');
                logEvent('settings_locale_fr');
              }}
            />
            <SegmentButton
              active={locale === 'en'}
              label={t('english')}
              onPress={() => {
                setLocale('en');
                logEvent('settings_locale_en');
              }}
            />
          </View>
          <PrimaryButton
            label={t('changePassword')}
            onPress={() => logEvent('settings_password_blocked')}
            disabled
          />
          <Banner text={t('resetLinkPending')} tone="warning" />
        </Card>

        <Card>
          <SectionTitle>{t('about')}</SectionTitle>
          <InfoRow label={t('version')} value={appConfig.version} />
          <Banner text={t('unofficialLong')} tone="warning" />
          <InfoRow label={t('timetableSource')} value={appConfig.timetableSource} />
          <InfoRow
            label={t('timetableSourceDate')}
            value={appConfig.timetableSourceDate || t('unavailable')}
          />
          <PrimaryButton
            label={t('teamContact')}
            onPress={() => {
              setTeamOpen(true);
              logEvent('settings_team_open');
            }}
          />
          <Banner text={t('teamContactHint')} />
        </Card>
      </View>

      <ModalSheet title={t('teamContact')} visible={teamOpen} onClose={() => setTeamOpen(false)}>
        <TeamContactContent />
      </ModalSheet>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  centered: { width: '100%', alignSelf: 'center' },
  languageRow: { flexDirection: 'row', marginBottom: space.md },
  weekRow: { flexDirection: 'row', marginBottom: space.sm },
});
