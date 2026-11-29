import { Picker } from '@react-native-picker/picker';
import { StyleSheet, Text, View } from 'react-native';
import { colors, hit, radius, space } from '@/constants/theme';
import type { ClassSelection, Group, Specialty, Td, Tp } from '@/data';
import { useI18n } from '@/i18n/LocaleContext';

type Props = {
  selection: ClassSelection;
  specialties: Specialty[];
  groups: Group[];
  tds: Td[];
  tps: Tp[];
  loading?: boolean;
  onSpecialtyChange: (value: string) => void;
  onGroupChange: (value: string) => void;
  onTdChange: (value: string) => void;
  onTpChange: (value: string) => void;
};

export function ClassHierarchyPickers({
  selection,
  specialties,
  groups,
  tds,
  tps,
  loading = false,
  onSpecialtyChange,
  onGroupChange,
  onTdChange,
  onTpChange,
}: Props) {
  const { t, localized } = useI18n();

  return (
    <View style={styles.wrapper}>
      <Field label={t('specialty')}>
        <Picker
          accessibilityLabel={t('specialty')}
          enabled={!loading}
          onValueChange={onSpecialtyChange}
          selectedValue={selection.specialtyId}
          style={styles.picker}
        >
          <Picker.Item label={t('selectSpecialty')} value="" />
          {specialties.map((item) => (
            <Picker.Item key={item.id} label={localized(item.name)} value={item.id} />
          ))}
        </Picker>
      </Field>

      <Field label={t('group')}>
        <Picker
          accessibilityLabel={t('group')}
          enabled={!loading && Boolean(selection.specialtyId)}
          onValueChange={onGroupChange}
          selectedValue={selection.groupId}
          style={styles.picker}
        >
          <Picker.Item label={t('selectGroup')} value="" />
          {groups.map((item) => (
            <Picker.Item key={item.id} label={item.name} value={item.id} />
          ))}
        </Picker>
      </Field>

      <Field label={t('td')}>
        <Picker
          accessibilityLabel={t('td')}
          enabled={!loading && Boolean(selection.groupId)}
          onValueChange={onTdChange}
          selectedValue={selection.tdId}
          style={styles.picker}
        >
          <Picker.Item label={t('selectTd')} value="" />
          {tds.map((item) => (
            <Picker.Item key={item.id} label={item.name} value={item.id} />
          ))}
        </Picker>
      </Field>

      <Field label={t('tp')}>
        <Picker
          accessibilityLabel={t('tp')}
          enabled={!loading && Boolean(selection.tdId)}
          onValueChange={onTpChange}
          selectedValue={selection.tpId}
          style={styles.picker}
        >
          <Picker.Item label={t('selectTp')} value="" />
          {tps.map((item) => (
            <Picker.Item key={item.id} label={item.name} value={item.id} />
          ))}
        </Picker>
      </Field>
    </View>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.pickerBox}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: space.sm,
  },
  field: {
    marginBottom: space.sm,
  },
  label: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: space.xs,
  },
  pickerBox: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    backgroundColor: colors.white,
    overflow: 'hidden',
  },
  picker: {
    minHeight: hit,
    color: colors.ink,
    width: '100%',
  },
});
