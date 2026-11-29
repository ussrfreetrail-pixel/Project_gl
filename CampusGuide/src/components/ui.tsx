import { useEffect, useState, type ReactNode } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View,
} from 'react-native';
import { colors, hit, radius, space } from '@/constants/theme';
import { appConfig } from '@/config/app';
import { useI18n } from '@/i18n/LocaleContext';
import { logEvent } from '@/utils/log';

export function Card({ children, style }: { children: ReactNode; style?: object }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <Text style={styles.sectionTitle}>{children}</Text>;
}

export function PrimaryButton({
  label,
  onPress,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed, hovered }) => [
        styles.button,
        disabled ? styles.buttonDisabled : null,
        !disabled && hovered ? styles.buttonHover : null,
        pressed && !disabled ? styles.buttonPressed : null,
      ]}
    >
      <Text style={[styles.buttonText, disabled ? styles.buttonTextDisabled : null]}>{label}</Text>
    </Pressable>
  );
}

export function SecondaryButton({
  label,
  onPress,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed, hovered }) => [
        styles.secondaryButton,
        disabled ? styles.secondaryDisabled : null,
        !disabled && hovered ? styles.secondaryHover : null,
        pressed && !disabled ? styles.secondaryPressed : null,
      ]}
    >
      <Text style={[styles.secondaryText, disabled ? styles.secondaryTextDisabled : null]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function SegmentButton({
  label,
  active,
  onPress,
  minWidth = 104,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  minWidth?: number;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ pressed, hovered }) => [
        styles.segment,
        { minWidth },
        active ? styles.segmentActive : null,
        !active && hovered ? styles.segmentHover : null,
        pressed ? styles.segmentPressed : null,
      ]}
    >
      <Text style={[styles.segmentText, active ? styles.segmentTextActive : null]}>{label}</Text>
    </Pressable>
  );
}

type FormInputProps = TextInputProps & {
  label: string;
  hint?: string;
};

export function FormInput({
  label,
  hint,
  onFocus,
  onBlur,
  style,
  ...inputProps
}: FormInputProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      <TextInput
        {...inputProps}
        accessibilityLabel={inputProps.accessibilityLabel ?? label}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        returnKeyType={inputProps.returnKeyType ?? 'done'}
        style={[styles.input, focused ? styles.inputFocused : null, style]}
      />
    </View>
  );
}

export function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value || '—'}</Text>
    </View>
  );
}

type Tone = 'info' | 'warning' | 'success';

export function Banner({ text, tone = 'info' }: { text: string; tone?: Tone }) {
  return (
    <View style={[styles.banner, styles[tone]]} accessibilityRole="status">
      <Text style={[styles.bannerText, styles[`${tone}Text`]]}>{text}</Text>
    </View>
  );
}

export function AsyncView({
  loading,
  error,
  empty = false,
  offline = false,
  children,
}: {
  loading: boolean;
  error: string | null;
  empty?: boolean;
  offline?: boolean;
  children: ReactNode;
}) {
  const { t } = useI18n();
  if (offline) {
    return <Banner text={t('offline')} tone="warning" />;
  }
  if (loading) {
    return <Banner text={t('loading')} />;
  }
  if (error) {
    return <Banner text={t('error')} tone="warning" />;
  }
  if (empty) {
    return <Banner text={t('empty')} />;
  }
  return <>{children}</>;
}

export function Chip({ label, active }: { label: string; active: boolean }) {
  return (
    <View style={[styles.chip, active ? styles.chipActive : null]}>
      <Text style={[styles.chipText, active ? styles.chipTextActive : null]}>{label}</Text>
    </View>
  );
}

export function ModalSheet({
  visible,
  title,
  onClose,
  children,
  maxWidth = 560,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  maxWidth?: number;
}) {
  const { t } = useI18n();

  useEffect(() => {
    if (!visible || Platform.OS !== 'web' || typeof document === 'undefined') {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [visible, onClose]);

  if (!visible) {
    return null;
  }

  return (
    <View style={styles.sheetOverlay}>
      <Pressable
        accessibilityLabel={t('close')}
        onPress={onClose}
        style={styles.sheetScrim}
      />
      <View style={[styles.sheetPanel, { maxWidth }]} accessibilityRole="dialog" accessibilityLabel={title}>
        <View style={styles.sheetHeader}>
          <Text style={styles.sheetTitle}>{title}</Text>
          <Pressable
            accessibilityLabel={t('close')}
            accessibilityRole="button"
            onPress={() => {
              logEvent('sheet_close');
              onClose();
            }}
            style={({ pressed, hovered }) => [
              styles.sheetClose,
              hovered ? styles.sheetCloseHover : null,
              pressed ? styles.sheetClosePressed : null,
            ]}
          >
            <Text style={styles.sheetCloseText}>{t('close')}</Text>
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={styles.sheetBody}>{children}</ScrollView>
      </View>
    </View>
  );
}

export function TeamContactContent() {
  const { t, localized } = useI18n();

  return (
    <>
      <SectionTitle>{t('team')}</SectionTitle>
      {appConfig.teamMembers.map((member) => (
        <InfoRow key={member.name} label={member.name} value={localized(member.role)} />
      ))}
      <SectionTitle>{t('contact')}</SectionTitle>
      <InfoRow label={t('teamEmail')} value={appConfig.teamEmail} />
      <InfoRow label={t('projectLink')} value={appConfig.projectLink} />
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    padding: space.lg,
    marginBottom: space.md,
    width: '100%',
  },
  sectionTitle: {
    color: colors.navy,
    fontSize: 18,
    fontWeight: '700',
    marginTop: space.lg,
    marginBottom: space.sm,
  },
  button: {
    minHeight: hit,
    backgroundColor: colors.navy,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.lg,
    marginTop: space.sm,
  },
  buttonHover: { backgroundColor: colors.navyDark },
  buttonPressed: { backgroundColor: colors.navyDark, opacity: 0.9 },
  buttonDisabled: { backgroundColor: colors.line },
  buttonText: { color: colors.white, fontWeight: '600', fontSize: 16 },
  buttonTextDisabled: { color: colors.muted },
  secondaryButton: {
    minHeight: hit,
    borderWidth: 1,
    borderColor: colors.navy,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.lg,
    marginTop: space.sm,
  },
  secondaryHover: { backgroundColor: '#eef4fb' },
  secondaryPressed: { backgroundColor: colors.card },
  secondaryDisabled: { borderColor: colors.line },
  secondaryText: { color: colors.navy, fontWeight: '600', fontSize: 16 },
  secondaryTextDisabled: { color: colors.muted },
  segment: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.md,
    marginRight: space.sm,
  },
  segmentActive: { backgroundColor: colors.navy, borderColor: colors.navy },
  segmentHover: { backgroundColor: '#eef4fb' },
  segmentPressed: { opacity: 0.8 },
  segmentText: { color: colors.muted, fontWeight: '700' },
  segmentTextActive: { color: colors.white },
  field: { marginBottom: space.md, width: '100%' },
  label: { color: colors.ink, fontSize: 14, fontWeight: '600', marginBottom: space.xs },
  hint: { color: colors.muted, fontSize: 13, marginBottom: space.sm },
  input: {
    minHeight: hit,
    width: '100%',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    backgroundColor: colors.white,
    paddingHorizontal: space.md,
    color: colors.ink,
  },
  inputFocused: { borderColor: colors.focus, borderWidth: 2 },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: space.md,
    paddingVertical: space.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  infoLabel: { color: colors.muted, fontSize: 14, flex: 1 },
  infoValue: { color: colors.ink, fontSize: 14, fontWeight: '600', flex: 1, textAlign: 'right' },
  banner: {
    borderWidth: 1,
    borderRadius: radius.sm,
    padding: space.md,
    marginVertical: space.sm,
    width: '100%',
  },
  info: { backgroundColor: '#eef4fb', borderColor: '#b9d3ee' },
  warning: { backgroundColor: '#fff6e8', borderColor: '#e6bf83' },
  success: { backgroundColor: '#eaf7ef', borderColor: '#a7d8b9' },
  bannerText: { color: colors.ink, fontSize: 14 },
  infoText: { color: colors.navy },
  warningText: { color: colors.warning },
  successText: { color: colors.success },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    marginRight: space.sm,
  },
  chipActive: { backgroundColor: colors.navy, borderColor: colors.navy },
  chipText: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  chipTextActive: { color: colors.white },
  sheetOverlay: {
    position: 'absolute',
    inset: 0,
    zIndex: 20,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.md,
  },
  sheetScrim: { position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheetPanel: {
    width: '100%',
    maxHeight: '85%',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
    padding: space.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  sheetTitle: { color: colors.navy, fontSize: 18, fontWeight: '800', flex: 1 },
  sheetClose: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' },
  sheetCloseHover: { opacity: 0.7 },
  sheetClosePressed: { opacity: 0.5 },
  sheetCloseText: { color: colors.navy, fontWeight: '700' },
  sheetBody: { padding: space.lg },
});
