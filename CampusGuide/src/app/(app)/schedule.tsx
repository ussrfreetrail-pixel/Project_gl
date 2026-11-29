import { useState } from 'react';
import { useRouter } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppShell } from '@/components/AppShell';
import { AsyncView, Banner, Card, InfoRow, ModalSheet, SecondaryButton, SegmentButton, SectionTitle } from '@/components/ui';
import { colors, radius, space } from '@/constants/theme';
import { campusDataSource } from '@/data';
import { useAsyncData } from '@/hooks/use-async-data';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useI18n } from '@/i18n/LocaleContext';
import type { TranslationKey } from '@/i18n/strings';
import type { ScheduleSession } from '@/data';
import { logEvent } from '@/utils/log';

export function generateMetadata(): Metadata {
  return { title: 'Emploi du temps | Timetable — Campus Guide' };
}

const days: ScheduleSession['day'][] = ['mon', 'tue', 'wed', 'thu', 'fri'];

const dayKeys: Record<ScheduleSession['day'], TranslationKey> = {
  mon: 'dayMon',
  tue: 'dayTue',
  wed: 'dayWed',
  thu: 'dayThu',
  fri: 'dayFri',
};

export default function ScheduleScreen() {
  const { t, localized } = useI18n();
  const router = useRouter();
  const { isPhone, isDesktop } = useBreakpoint();
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedId, setSelectedId] = useState('');
  const [detailOpen, setDetailOpen] = useState(false);
  const [gridWidth, setGridWidth] = useState(0);

  const state = useAsyncData(async () => {
    const classKey = await campusDataSource.getClassLabel();
    const [weekState, sessions, buildings] = await Promise.all([
      campusDataSource.getWeekState(),
      campusDataSource.getSchedule(classKey),
      campusDataSource.getBuildings(),
    ]);
    return { classKey, weekState, sessions, buildings };
  }, reloadKey);

  const week = state.data?.weekState.current ?? 'A';
  const visibleSessions = state.data?.sessions.filter((item) => item.week === week) ?? [];
  const selected =
    visibleSessions.find((item) => item.id === selectedId) ?? visibleSessions[0] ?? null;
  const selectedBuilding = state.data?.buildings.find((item) => item.id === selected?.buildingId);

  const changeWeek = async (value: 'A' | 'B') => {
    try {
      await campusDataSource.setWeekSelection(value);
      setSelectedId('');
      setReloadKey((current) => current + 1);
      logEvent('schedule_week_change');
    } catch {
      logEvent('schedule_week_change_failed');
    }
  };

  const dayWidth = isPhone
    ? gridWidth
    : gridWidth > 0
      ? (gridWidth - space.sm * 4) / 5
      : 120;

  const details = selected ? (
    <>
      <InfoRow label={t('type')} value={selected.type.toUpperCase()} />
      <InfoRow label={t('date')} value={selected.date} />
      <InfoRow label={t('time')} value={`${selected.start}–${selected.end}`} />
      <InfoRow label={t('room')} value={selected.roomId} />
      <InfoRow label={t('building')} value={selectedBuilding ? localized(selectedBuilding.name) : ''} />
      <InfoRow label={t('teacher')} value={selected.teacherName} />
      <InfoRow label={t('classGroup')} value={selected.classLabel} />
      <InfoRow label={t('week')} value={selected.week} />
      <InfoRow label={t('source')} value={selected.source} />
      <InfoRow label={t('importedAt')} value={selected.importedAt} />
      {selected.teacherAbsent ? <Banner text={t('teacherAbsent')} tone="warning" /> : null}
      <SecondaryButton
        label={t('openMap')}
        onPress={() => {
          logEvent('schedule_room_open_map');
          setDetailOpen(false);
          router.push({ pathname: '/map', params: { building: selected.buildingId } });
        }}
      />
    </>
  ) : null;

  return (
    <AppShell titleKey="scheduleTitle">
      <AsyncView loading={state.loading} error={state.error} empty={visibleSessions.length === 0}>
        <Card>
          <InfoRow label={t('classGroup')} value={state.data?.classKey ?? ''} />
          <View style={styles.weekSwitch}>
            <SegmentButton
              active={week === 'A'}
              label={t('weekA')}
              onPress={() => void changeWeek('A')}
            />
            <SegmentButton
              active={week === 'B'}
              label={t('weekB')}
              onPress={() => void changeWeek('B')}
            />
          </View>
        </Card>

        <View style={[styles.layout, isDesktop ? styles.layoutTwo : null]}>
          <Card style={isDesktop ? styles.gridCard : undefined}>
            <View
              style={[styles.grid, isPhone ? styles.gridPhone : null]}
              onLayout={(event) => setGridWidth(event.nativeEvent.layout.width)}
            >
              {days.map((day) => {
                const daySessions = visibleSessions.filter((item) => item.day === day);
                return (
                  <View
                    key={day}
                    style={[styles.dayColumn, { width: isPhone ? dayWidth : dayWidth }]}
                  >
                    <Text style={styles.dayHeader}>{t(dayKeys[day])}</Text>
                    {daySessions.length === 0 ? (
                      <Text style={styles.emptySlot}>—</Text>
                    ) : (
                      daySessions.map((item) => (
                        <Pressable
                          accessibilityRole="button"
                          key={item.id}
                          onPress={() => {
                            setSelectedId(item.id);
                            if (!isDesktop) {
                              setDetailOpen(true);
                            }
                            logEvent('schedule_session_selected');
                          }}
                          style={({ pressed, hovered }) => [
                            styles.sessionBlock,
                            item.type === 'lecture' ? styles.lecture : null,
                            item.type === 'td' ? styles.td : null,
                            item.type === 'tp' ? styles.tp : null,
                            selected?.id === item.id ? styles.sessionBlockSelected : null,
                            item.teacherAbsent ? styles.absentBlock : null,
                            hovered ? styles.sessionHover : null,
                            pressed ? styles.sessionPressed : null,
                          ]}
                        >
                          <Text style={styles.sessionSubject} numberOfLines={2}>
                            {localized(item.subject)}
                          </Text>
                          <Text style={styles.sessionTime}>
                            {item.start}–{item.end}
                          </Text>
                          {item.teacherAbsent ? (
                            <Text style={styles.absentText}>{t('teacherAbsent')}</Text>
                          ) : null}
                        </Pressable>
                      ))
                    )}
                  </View>
                );
              })}
            </View>
          </Card>

          {isDesktop && selected ? (
            <Card style={styles.detailsCard}>
              <SectionTitle>{t('sessionDetails')}</SectionTitle>
              {details}
            </Card>
          ) : null}
        </View>
      </AsyncView>

      <ModalSheet
        title={t('sessionDetails')}
        visible={!isDesktop && detailOpen && Boolean(selected)}
        onClose={() => setDetailOpen(false)}
      >
        {details}
      </ModalSheet>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  weekSwitch: { flexDirection: 'row', marginVertical: space.sm },
  layout: { gap: space.md, width: '100%' },
  layoutTwo: { flexDirection: 'row', alignItems: 'flex-start' },
  gridCard: { flex: 1.8, minWidth: 0, width: 'auto' },
  detailsCard: { flex: 1, minWidth: 0, width: 'auto' },
  grid: { flexDirection: 'row', gap: space.sm, width: '100%' },
  gridPhone: { flexDirection: 'column' },
  dayColumn: { minWidth: 0, paddingRight: 0 },
  dayHeader: { color: colors.navy, fontWeight: '800', textAlign: 'center', marginBottom: space.sm },
  emptySlot: { color: colors.muted, textAlign: 'center', marginTop: space.xl },
  sessionBlock: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    padding: space.sm,
    marginBottom: space.sm,
    minHeight: 84,
  },
  lecture: { backgroundColor: '#eef4fb' },
  td: { backgroundColor: '#eaf7ef' },
  tp: { backgroundColor: '#fff6e8' },
  sessionBlockSelected: { borderColor: colors.navy, borderWidth: 2 },
  absentBlock: { borderStyle: 'dashed', borderColor: colors.error },
  sessionHover: { borderColor: colors.focus },
  sessionPressed: { opacity: 0.8 },
  sessionSubject: { color: colors.ink, fontWeight: '700', fontSize: 13 },
  sessionTime: { color: colors.muted, fontSize: 12, marginTop: space.xs },
  absentText: { color: colors.error, fontSize: 11, marginTop: space.xs },
});
