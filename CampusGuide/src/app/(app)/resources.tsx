import { useState } from 'react';
import type { Metadata } from 'expo-router/server';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppShell } from '@/components/AppShell';
import { AsyncView, Banner, Card, Chip, FormInput, InfoRow, ModalSheet, PrimaryButton, SectionTitle, SegmentButton } from '@/components/ui';
import { colors, radius, space } from '@/constants/theme';
import { campusDataSource, type ResourceVisibility } from '@/data';
import { useAsyncData } from '@/hooks/use-async-data';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useI18n } from '@/i18n/LocaleContext';
import type { TranslationKey } from '@/i18n/strings';
import { isNonBlank } from '@/utils/validation';
import { copyText } from '@/utils/clipboard';
import { logEvent } from '@/utils/log';

export function generateMetadata(): Metadata {
  return { title: 'Ressources | Resources — Campus Guide' };
}

const visibilityKeys: Record<ResourceVisibility, TranslationKey> = {
  myGroup: 'myGroup',
  myClass: 'myClass',
  everyone: 'everyone',
};

export default function ResourcesScreen() {
  const { t, localized } = useI18n();
  const { isPhone, isTablet } = useBreakpoint();
  const [sort, setSort] = useState<'top' | 'new'>('top');
  const [reloadKey, setReloadKey] = useState(0);
  const [notice, setNotice] = useState('');
  const [noticeTone, setNoticeTone] = useState<'info' | 'warning' | 'success'>('info');
  const [addOpen, setAddOpen] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftCode, setDraftCode] = useState('');
  const [draftNote, setDraftNote] = useState('');
  const [draftVisibility, setDraftVisibility] = useState<ResourceVisibility>('everyone');
  const [gridWidth, setGridWidth] = useState(0);
  const state = useAsyncData(() => campusDataSource.getResources(), reloadKey);

  const columns = isPhone ? 1 : isTablet ? 2 : 3;
  const cardWidth = gridWidth > 0 ? (gridWidth - space.md * (columns - 1)) / columns : undefined;
  const resources = [...(state.data ?? [])].sort((a, b) =>
    sort === 'top' ? b.score - a.score : b.createdAt.localeCompare(a.createdAt),
  );

  const reload = () => setReloadKey((current) => current + 1);

  const vote = async (id: string, direction: 'up' | 'down') => {
    try {
      await campusDataSource.voteResource(id, direction);
      logEvent('resource_vote');
      reload();
    } catch {
      setNotice(t('error'));
      setNoticeTone('warning');
    }
  };

  const report = async (id: string) => {
    try {
      await campusDataSource.reportResource(id);
      logEvent('resource_report');
      reload();
    } catch {
      setNotice(t('error'));
      setNoticeTone('warning');
    }
  };

  const copy = async (code: string) => {
    const ok = await copyText(code);
    setNotice(ok ? t('copied') : t('copyUnavailable'));
    setNoticeTone(ok ? 'success' : 'warning');
    logEvent('resource_copy');
  };

  const add = async () => {
    if (!isNonBlank(draftTitle) || !isNonBlank(draftCode)) {
      setNotice(t('required'));
      setNoticeTone('warning');
      return;
    }
    try {
      await campusDataSource.addResource({
        title: draftTitle,
        code: draftCode,
        note: draftNote,
        visibility: draftVisibility,
      });
      setDraftTitle('');
      setDraftCode('');
      setDraftNote('');
      setDraftVisibility('everyone');
      setAddOpen(false);
      setNotice(t('resourceAdded'));
      setNoticeTone('success');
      setSort('new');
      reload();
      logEvent('resource_added');
    } catch {
      setNotice(t('addResourceFailed'));
      setNoticeTone('warning');
    }
  };

  return (
    <AppShell titleKey="resourcesTitle">
      {notice ? <Banner text={notice} tone={noticeTone} /> : null}
      <Card>
        <View style={styles.toolbar}>
          <View style={styles.sortRow}>
            <Pressable accessibilityRole="button" onPress={() => setSort('top')} style={styles.chipPress}>
              <Chip label={t('sortTop')} active={sort === 'top'} />
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => setSort('new')} style={styles.chipPress}>
              <Chip label={t('sortNew')} active={sort === 'new'} />
            </Pressable>
          </View>
          <PrimaryButton
            label={t('addResource')}
            onPress={() => {
              setNotice('');
              setAddOpen(true);
            }}
          />
        </View>
      </Card>

      <View
        style={styles.grid}
        onLayout={(event) => setGridWidth(event.nativeEvent.layout.width)}
      >
        <AsyncView
          loading={state.loading}
          error={state.error}
          empty={!state.loading && !state.error && resources.length === 0}
        >
          {resources.map((resource) => (
            <Card key={resource.id} style={cardWidth ? { width: cardWidth } : undefined}>
              <Text style={styles.title}>{resource.title}</Text>
              <InfoRow label={t('codeLink')} value={resource.code} />
              <InfoRow label={t('visibility')} value={t(visibilityKeys[resource.visibility])} />
              <InfoRow label={t('note')} value={localized(resource.note)} />
              <InfoRow label={t('score')} value={String(resource.score)} />
              <View style={styles.actions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: resource.myVote === 'up' }}
                  onPress={() => void vote(resource.id, 'up')}
                  style={({ pressed, hovered }) => [
                    styles.actionButton,
                    resource.myVote === 'up' ? styles.actionButtonActive : null,
                    hovered ? styles.actionHover : null,
                    pressed ? styles.actionPressed : null,
                  ]}
                >
                  <Text style={[styles.actionText, resource.myVote === 'up' ? styles.actionTextActive : null]}>
                    {t('voteUp')}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: resource.myVote === 'down' }}
                  onPress={() => void vote(resource.id, 'down')}
                  style={({ pressed, hovered }) => [
                    styles.actionButton,
                    resource.myVote === 'down' ? styles.actionButtonActive : null,
                    hovered ? styles.actionHover : null,
                    pressed ? styles.actionPressed : null,
                  ]}
                >
                  <Text style={[styles.actionText, resource.myVote === 'down' ? styles.actionTextActive : null]}>
                    {t('voteDown')}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void copy(resource.code)}
                  style={({ pressed, hovered }) => [
                    styles.actionButton,
                    hovered ? styles.actionHover : null,
                    pressed ? styles.actionPressed : null,
                  ]}
                >
                  <Text style={styles.actionText}>{t('copy')}</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: resource.reportedByMe }}
                  onPress={() => void report(resource.id)}
                  style={({ pressed, hovered }) => [
                    styles.actionButton,
                    resource.reportedByMe ? styles.actionButtonWarning : null,
                    hovered ? styles.actionHover : null,
                    pressed ? styles.actionPressed : null,
                  ]}
                >
                  <Text style={styles.actionText}>
                    {resource.reportedByMe ? t('reported') : t('report')}
                  </Text>
                </Pressable>
              </View>
            </Card>
          ))}
        </AsyncView>
      </View>

      <ModalSheet title={t('addResource')} visible={addOpen} onClose={() => setAddOpen(false)}>
        <SectionTitle>{t('addResource')}</SectionTitle>
        <Banner text={t('addResourceHint')} />
        <FormInput label={t('title')} onChangeText={setDraftTitle} value={draftTitle} />
        <FormInput label={t('codeLink')} onChangeText={setDraftCode} value={draftCode} />
        <FormInput label={t('note')} onChangeText={setDraftNote} value={draftNote} />
        <Text style={styles.label}>{t('visibility')}</Text>
        <View style={styles.visibilityRow}>
          {(['myGroup', 'myClass', 'everyone'] as const).map((value) => (
            <SegmentButton
              active={draftVisibility === value}
              key={value}
              label={t(visibilityKeys[value])}
              minWidth={88}
              onPress={() => setDraftVisibility(value)}
            />
          ))}
        </View>
        <PrimaryButton label={t('save')} onPress={() => void add()} />
      </ModalSheet>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  sortRow: { flexDirection: 'row', flexShrink: 1 },
  chipPress: { minHeight: 44, justifyContent: 'center', marginRight: space.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md, width: '100%' },
  title: { color: colors.navy, fontSize: 17, fontWeight: '800', marginBottom: space.sm },
  actions: { flexDirection: 'row', flexWrap: 'wrap', marginTop: space.md },
  actionButton: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.sm,
    paddingHorizontal: space.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: space.sm,
    marginBottom: space.sm,
  },
  actionButtonActive: { borderColor: colors.navy, backgroundColor: '#eef4fb' },
  actionButtonWarning: { borderColor: colors.warning, backgroundColor: '#fff6e8' },
  actionHover: { backgroundColor: '#eef4fb' },
  actionPressed: { opacity: 0.75 },
  actionText: { color: colors.navy, fontWeight: '700' },
  actionTextActive: { color: colors.navy },
  label: { color: colors.ink, fontWeight: '600', marginBottom: space.xs },
  visibilityRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: space.md },
});
