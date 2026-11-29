import { useState } from 'react';
import type { Metadata } from 'expo-router/server';
import { StyleSheet, View } from 'react-native';
import { AppShell } from '@/components/AppShell';
import { AsyncView, Banner, Card, FormInput, InfoRow, PrimaryButton, SectionTitle } from '@/components/ui';
import { space } from '@/constants/theme';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { campusDataSource } from '@/data';
import { useAsyncData } from '@/hooks/use-async-data';
import { useI18n } from '@/i18n/LocaleContext';
import { isIsoDate } from '@/utils/validation';
import { logEvent } from '@/utils/log';

export function generateMetadata(): Metadata {
  return { title: 'Signaler une absence | Mark absence — Campus Guide' };
}

export default function MarkAbsenceScreen() {
  const { t, localized } = useI18n();
  const { contentMax } = useBreakpoint();
  const [from, setFrom] = useState('2026-12-01');
  const [to, setTo] = useState('2026-12-05');
  const [invalidRange, setInvalidRange] = useState(false);
  const [reloadKey, setReloadKey] = useState('preview-initial');

  const state = useAsyncData(() => campusDataSource.getTeacherAbsencePreview(from, to), reloadKey);

  const refresh = () => {
    if (!isIsoDate(from) || !isIsoDate(to) || from > to) {
      setInvalidRange(true);
      return;
    }
    setInvalidRange(false);
    setReloadKey(`${from}:${to}`);
    logEvent('teacher_absence_preview');
  };

  return (
    <AppShell titleKey="markAbsenceTitle">
      <View style={[styles.centered, { maxWidth: Math.min(contentMax, 760) }]}>
        <Banner text={t('teacherOnly')} tone="warning" />
        <Banner text={t('confirmPending')} />
        <Card>
          <View style={styles.dates}>
            <View style={styles.field}>
              <FormInput label={t('from')} onChangeText={setFrom} value={from} />
            </View>
            <View style={styles.field}>
              <FormInput
                label={t('to')}
                onChangeText={setTo}
                onSubmitEditing={refresh}
                value={to}
              />
            </View>
          </View>
          <PrimaryButton label={t('search')} onPress={refresh} />
          {invalidRange ? <Banner text={t('invalidRange')} tone="warning" /> : null}
        </Card>

        <Card>
          <SectionTitle>{t('sessionsFound')}</SectionTitle>
          <AsyncView loading={state.loading} error={state.error} empty={state.data?.length === 0}>
            {state.data?.map((item) => (
              <InfoRow
                key={item.id}
                label={`${item.date} · ${localized(item.subject)}`}
                value={item.classLabel}
              />
            ))}
          </AsyncView>
          <Banner text={t('allSelectedPreview')} />
          <PrimaryButton
            label={t('confirm')}
            onPress={() => logEvent('teacher_absence_confirm_blocked')}
            disabled
          />
        </Card>
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  centered: { width: '100%', alignSelf: 'center' },
  dates: { flexDirection: 'row', gap: space.md },
  field: { flex: 1, minWidth: 0 },
});
