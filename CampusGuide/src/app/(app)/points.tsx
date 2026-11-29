import { useState } from 'react';
import type { Metadata } from 'expo-router/server';
import { StyleSheet, View } from 'react-native';
import { AppShell } from '@/components/AppShell';
import { AsyncView, Banner, Card, InfoRow, PrimaryButton, SectionTitle, SegmentButton } from '@/components/ui';
import { space } from '@/constants/theme';
import { campusDataSource } from '@/data';
import { useAsyncData } from '@/hooks/use-async-data';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useI18n } from '@/i18n/LocaleContext';
import { logEvent } from '@/utils/log';

export function generateMetadata(): Metadata {
  return { title: 'Points — Campus Guide' };
}

export default function PointsScreen() {
  const { t, localized } = useI18n();
  const { isDesktop } = useBreakpoint();
  const [tab, setTab] = useState<'mine' | 'board'>('mine');
  const [reloadKey, setReloadKey] = useState(0);

  const state = useAsyncData(async () => {
    const [snapshot, board, visibility] = await Promise.all([
      campusDataSource.getPointSnapshot(),
      campusDataSource.getBoardSnapshot(),
      campusDataSource.getBoardVisibility(),
    ]);
    return { snapshot, board, visibility };
  }, reloadKey);

  const hidden = state.data?.visibility.hidden ?? false;
  const board = hidden
    ? (state.data?.board.filter((item) => !item.isCurrentUser) ?? [])
    : (state.data?.board ?? []);

  const toggleHidden = async () => {
    try {
      await campusDataSource.setBoardVisibility(!hidden);
      setReloadKey((current) => current + 1);
      logEvent('board_visibility_toggle');
    } catch {
      logEvent('board_visibility_failed');
    }
  };

  const rulesCard = (
    <Card>
      <SectionTitle>{t('rules')}</SectionTitle>
      <InfoRow label="" value={t('addResourceRule')} />
      <InfoRow label="" value={t('upvoteRule')} />
      <InfoRow label="" value={t('loginRule')} />
      <InfoRow label="" value={t('dailyCapRule')} />
    </Card>
  );

  const boardCard = (
    <Card>
      <SectionTitle>{t('board')}</SectionTitle>
      <Banner text={hidden ? t('hiddenNotice') : t('visibleNotice')} tone={hidden ? 'warning' : 'success'} />
      <PrimaryButton label={hidden ? t('showMe') : t('hideMe')} onPress={() => void toggleHidden()} />
      <AsyncView loading={false} error={null} empty={board.length === 0}>
        {board.map((entry) => (
          <InfoRow
            key={entry.rank}
            label={`${entry.rank}. ${entry.displayName}${entry.isCurrentUser ? ' · ' + t('yourRank') : ''}`}
            value={String(entry.points)}
          />
        ))}
      </AsyncView>
    </Card>
  );

  const mineCard = (
    <Card>
      <SectionTitle>{t('myPoints')}</SectionTitle>
      <InfoRow label={t('balance')} value={String(state.data?.snapshot.balance ?? 0)} />
      <SectionTitle>{t('events')}</SectionTitle>
      <AsyncView
        loading={false}
        error={null}
        empty={(state.data?.snapshot.events.length ?? 0) === 0}
      >
        {state.data?.snapshot.events.map((event) => (
          <InfoRow
            key={event.id}
            label={`${event.date} · ${localized(event.label)}`}
            value={`+${event.points}`}
          />
        ))}
      </AsyncView>
    </Card>
  );

  return (
    <AppShell titleKey="pointsTitle">
      <Banner text={t('gameNotice')} tone="warning" />
      {!isDesktop ? (
        <Card>
          <View style={styles.tabs}>
            <SegmentButton
              active={tab === 'mine'}
              label={t('myPoints')}
              onPress={() => {
                setTab('mine');
                logEvent('points_tab_change');
              }}
            />
            <SegmentButton
              active={tab === 'board'}
              label={t('board')}
              onPress={() => {
                setTab('board');
                logEvent('points_tab_change');
              }}
            />
          </View>
        </Card>
      ) : null}

      <AsyncView loading={state.loading} error={state.error}>
        {isDesktop ? (
          <View style={styles.layoutTwo}>
            <View style={styles.column}>{mineCard}{rulesCard}</View>
            <View style={styles.column}>{boardCard}</View>
          </View>
        ) : tab === 'mine' ? (
          <View style={styles.stack}>
            {mineCard}
            {rulesCard}
          </View>
        ) : (
          boardCard
        )}
      </AsyncView>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row' },
  layoutTwo: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md, width: '100%' },
  column: { flex: 1, minWidth: 0 },
  stack: { width: '100%' },
});
