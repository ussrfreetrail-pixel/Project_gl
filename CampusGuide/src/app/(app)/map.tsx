import { useMemo, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppShell } from '@/components/AppShell';
import { AsyncView, Banner, Card, FormInput, InfoRow, SectionTitle, SegmentButton } from '@/components/ui';
import { colors, hit, radius, space } from '@/constants/theme';
import { campusDataSource } from '@/data';
import { useAsyncData } from '@/hooks/use-async-data';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useI18n } from '@/i18n/LocaleContext';
import { logEvent } from '@/utils/log';

export function generateMetadata(): Metadata {
  return { title: 'Carte | Campus map — Campus Guide' };
}

export default function MapScreen() {
  const { t, localized } = useI18n();
  const params = useLocalSearchParams<{ building?: string }>();
  const { twoColumn, isDesktop } = useBreakpoint();
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState(params.building ?? '');
  const [zoom, setZoom] = useState(1);
  const [hostWidth, setHostWidth] = useState(0);

  const state = useAsyncData(async () => {
    const buildings = await campusDataSource.getBuildings();
    const roomsByBuilding = await Promise.all(
      buildings.map(async (building) => ({
        buildingId: building.id,
        rooms: await campusDataSource.getRooms(building.id),
      })),
    );
    return { buildings, roomsByBuilding };
  }, 'map');

  const filtered = useMemo(() => {
    if (!state.data) {
      return [];
    }
    const needle = query.trim().toLowerCase();
    if (!needle) {
      return state.data.buildings;
    }
    return state.data.buildings.filter((building) => {
      const rooms =
        state.data?.roomsByBuilding.find((item) => item.buildingId === building.id)?.rooms ?? [];
      return (
        localized(building.name).toLowerCase().includes(needle) ||
        rooms.some((room) => room.name.toLowerCase().includes(needle))
      );
    });
  }, [query, state.data, localized]);

  const selected = state.data?.buildings.find((item) => item.id === selectedId);
  const selectedRooms =
    state.data?.roomsByBuilding.find((item) => item.buildingId === selectedId)?.rooms ?? [];
  const baseWidth = Math.min(hostWidth || 320, isDesktop ? 640 : 720);
  const mapWidth = Math.round(baseWidth * zoom);
  const mapHeight = Math.round(mapWidth * 0.62);

  return (
    <AppShell titleKey="mapTitle">
      <Banner text={t('illustrativeMap')} tone="warning" />
      <AsyncView loading={state.loading} error={state.error}>
        <Card>
          <FormInput
            label={t('searchBuildingRoom')}
            onChangeText={(value) => {
              setQuery(value);
              logEvent('map_search');
            }}
            placeholder={t('searchBuildingRoomPlaceholder')}
            value={query}
          />
        </Card>

        <View style={[styles.layout, twoColumn ? styles.layoutTwo : null]}>
          <Card style={twoColumn ? styles.mapCard : undefined}>
            <View style={styles.zoomRow}>
              <Text style={styles.zoomLabel}>{t('zoom')}</Text>
              {[1, 2, 3].map((level) => (
                <SegmentButton
                  active={zoom === level}
                  key={level}
                  label={`${level}×`}
                  minWidth={hit}
                  onPress={() => setZoom(level)}
                />
              ))}
            </View>
            <View onLayout={(event) => setHostWidth(event.nativeEvent.layout.width)}>
              <ScrollView horizontal contentContainerStyle={{ width: mapWidth }}>
                <View
                  accessibilityLabel={t('mapArea')}
                  accessibilityRole="image"
                  style={[styles.mapCanvas, { width: mapWidth, height: mapHeight }]}
                >
                  <View style={styles.roadHorizontal} />
                  <View style={styles.roadVertical} />
                  <View style={[styles.mapBlock, { left: '18%', top: '18%' }]} />
                  <View style={[styles.mapBlock, { left: '58%', top: '12%' }]} />
                  <View style={[styles.mapBlock, { left: '38%', top: '58%' }]} />
                  {state.data?.buildings.map((building) => (
                    <Pressable
                      accessibilityLabel={localized(building.name)}
                      accessibilityRole="button"
                      key={building.id}
                      onPress={() => {
                        setSelectedId(building.id);
                        logEvent('map_pin_selected');
                      }}
                      style={({ pressed, hovered }) => [
                        styles.pin,
                        { left: `${building.pinX}%`, top: `${building.pinY}%` },
                        selectedId === building.id ? styles.pinActive : null,
                        hovered ? styles.pinHover : null,
                        pressed ? styles.pinPressed : null,
                      ]}
                    >
                      <Text
                        style={[styles.pinText, selectedId === building.id ? styles.pinTextActive : null]}
                      >
                        {localized(building.name)}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </ScrollView>
            </View>
            <Text style={styles.pinHint}>{t('pinHint')}</Text>
          </Card>

          <Card style={twoColumn ? styles.sideCard : undefined}>
            <SectionTitle>{t('buildings')}</SectionTitle>
            <AsyncView loading={false} error={null} empty={filtered.length === 0}>
              {filtered.map((building) => (
                <Pressable
                  accessibilityRole="button"
                  key={building.id}
                  onPress={() => setSelectedId(building.id)}
                  style={({ pressed, hovered }) => [
                    styles.buildingRow,
                    hovered ? styles.buildingRowHover : null,
                    pressed ? styles.buildingRowPressed : null,
                    selectedId === building.id ? styles.buildingRowActive : null,
                  ]}
                >
                  <Text style={styles.buildingName}>{localized(building.name)}</Text>
                </Pressable>
              ))}
            </AsyncView>

            {selected && (
              <>
                <SectionTitle>{t('selectedBuilding')}</SectionTitle>
                <InfoRow label={t('building')} value={localized(selected.name)} />
                <SectionTitle>{t('rooms')}</SectionTitle>
                <AsyncView loading={false} error={null} empty={selectedRooms.length === 0}>
                  {selectedRooms.map((room) => (
                    <View key={room.id} style={styles.roomRow}>
                      <Text style={styles.roomName}>{room.name}</Text>
                    </View>
                  ))}
                </AsyncView>
              </>
            )}
          </Card>
        </View>
      </AsyncView>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  layout: { gap: space.md, width: '100%' },
  layoutTwo: { flexDirection: 'row', alignItems: 'flex-start' },
  mapCard: { flex: 1.6, minWidth: 0, width: 'auto' },
  sideCard: { flex: 1, minWidth: 0, width: 'auto' },
  zoomRow: { flexDirection: 'row', alignItems: 'center', marginBottom: space.sm },
  zoomLabel: { color: colors.muted, fontSize: 14, fontWeight: '700', marginRight: space.sm },
  mapCanvas: {
    backgroundColor: colors.map,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    position: 'relative',
    overflow: 'hidden',
  },
  roadHorizontal: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '46%',
    height: '6%',
    backgroundColor: '#f7f8fa',
  },
  roadVertical: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: '48%',
    width: '5%',
    backgroundColor: '#f7f8fa',
  },
  mapBlock: {
    position: 'absolute',
    width: '18%',
    height: '22%',
    backgroundColor: '#cfd6e4',
    borderWidth: 1,
    borderColor: '#aeb8ca',
    borderRadius: radius.sm,
  },
  pin: {
    position: 'absolute',
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.navy,
    borderRadius: radius.sm,
    paddingHorizontal: space.sm,
    paddingVertical: space.xs,
    minHeight: 44,
    justifyContent: 'center',
  },
  pinActive: { backgroundColor: colors.navy },
  pinHover: { borderColor: colors.focus },
  pinPressed: { opacity: 0.75 },
  pinText: { color: colors.navy, fontSize: 12, fontWeight: '700' },
  pinTextActive: { color: colors.white },
  pinHint: { color: colors.muted, fontSize: 12, marginTop: space.sm },
  buildingRow: {
    minHeight: hit,
    justifyContent: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    paddingHorizontal: space.sm,
  },
  buildingRowHover: { backgroundColor: '#eef4fb' },
  buildingRowPressed: { backgroundColor: colors.card },
  buildingRowActive: { borderLeftWidth: 4, borderLeftColor: colors.navy },
  buildingName: { color: colors.ink, fontSize: 15 },
  roomRow: {
    minHeight: hit,
    justifyContent: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    paddingHorizontal: space.sm,
  },
  roomName: { color: colors.ink, fontSize: 15, fontWeight: '600' },
});
