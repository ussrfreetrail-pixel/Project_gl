import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, space } from '@/constants/theme';
import { useI18n } from '@/i18n/LocaleContext';

/** Shown only while the mock session snapshot is being read. */
export function SessionGate() {
  const { t } = useI18n();

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.body} accessibilityRole="status">
        <ActivityIndicator color={colors.navy} />
        <Text style={styles.text}>{t('loading')}</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.sm },
  text: { color: colors.muted, fontSize: 14 },
});
