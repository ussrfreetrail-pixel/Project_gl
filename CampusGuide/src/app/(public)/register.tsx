import { useState } from 'react';
import { useRouter } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { StyleSheet, Text, View } from 'react-native';
import { AppShell } from '@/components/AppShell';
import { ClassHierarchyPickers } from '@/components/ClassHierarchyPickers';
import { Banner, Card, FormInput, PrimaryButton, SectionTitle } from '@/components/ui';
import { colors, space } from '@/constants/theme';
import { useSession } from '@/context/SessionContext';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useCascadingClasses } from '@/hooks/use-cascading-classes';
import { useI18n } from '@/i18n/LocaleContext';
import { isEmail, isNonBlank, isPhone8 } from '@/utils/validation';
import { logEvent } from '@/utils/log';

export function generateMetadata(): Metadata {
  return { title: 'Créer un compte | Register — Campus Guide' };
}

export default function RegisterScreen() {
  const { t, locale } = useI18n();
  const router = useRouter();
  const { twoColumn, formMax } = useBreakpoint();
  const { signUp } = useSession();
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const classes = useCascadingClasses();

  const submit = async () => {
    if (busy) {
      return;
    }
    if (!isNonBlank(email) || !isNonBlank(phone) || !isNonBlank(password)) {
      setError(t('required'));
      return;
    }
    if (!isEmail(email)) {
      setError(t('invalidEmail'));
      return;
    }
    if (!isPhone8(phone)) {
      setError(t('invalidPhone'));
      return;
    }
    const { specialtyId, groupId, tdId, tpId } = classes.selection;
    if (!specialtyId || !groupId || !tdId || !tpId) {
      setError(t('selectClass'));
      return;
    }

    setError('');
    setBusy(true);
    logEvent('register_form_submitted');
    try {
      const created = await signUp({
        email,
        password,
        phone,
        specialtyId,
        groupId,
        tdId,
        tpId,
        language: locale,
      });
      if (created) {
        router.replace('/home');
      } else {
        setError(t('registerDemoNotice'));
      }
    } catch {
      setError(t('loginFailed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell titleKey="registerTitle" showBack variant="public">
      <View style={[styles.grid, twoColumn ? styles.gridTwo : null]}>
        <View style={[styles.column, { maxWidth: twoColumn ? formMax : undefined }]}>
          <Card>
            <SectionTitle>{t('registerTitle')}</SectionTitle>
            <FormInput
              autoCapitalize="none"
              keyboardType="email-address"
              label={t('email')}
              onChangeText={setEmail}
              value={email}
            />
            <FormInput
              keyboardType="numeric"
              label={t('phone')}
              hint={t('phoneHint')}
              maxLength={8}
              onChangeText={setPhone}
              value={phone}
            />
            <FormInput
              label={t('password')}
              onChangeText={setPassword}
              onSubmitEditing={() => void submit()}
              secureTextEntry
              value={password}
            />
            <Banner text={t('registerDemoNotice')} />
            {busy ? <Banner text={t('loading')} /> : null}
          </Card>
        </View>

        <View style={styles.column}>
          <Card>
            <SectionTitle>{t('classInfo')}</SectionTitle>
            <Text style={styles.hint}>{t('selectClass')}</Text>
            <ClassHierarchyPickers
              groups={classes.groups}
              loading={classes.loading}
              onGroupChange={classes.setGroup}
              onSpecialtyChange={classes.setSpecialty}
              onTdChange={classes.setTd}
              onTpChange={classes.setTp}
              selection={classes.selection}
              specialties={classes.specialties}
              tds={classes.tds}
              tps={classes.tps}
            />
            {error ? <Banner text={error} tone="warning" /> : null}
            <PrimaryButton label={t('registerAction')} onPress={() => void submit()} disabled={busy} />
          </Card>
        </View>
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  grid: { gap: space.md, flexDirection: 'column', width: '100%' },
  gridTwo: { flexDirection: 'row', alignItems: 'flex-start' },
  column: { flex: 1, minWidth: 0 },
  hint: { color: colors.muted, fontSize: 14, marginBottom: space.md },
});
