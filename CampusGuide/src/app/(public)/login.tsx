import { useState } from 'react';
import { useRouter } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { StyleSheet, View } from 'react-native';
import { AppShell } from '@/components/AppShell';
import { Banner, Card, FormInput, PrimaryButton, SecondaryButton, SectionTitle } from '@/components/ui';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useI18n } from '@/i18n/LocaleContext';
import { useSession } from '@/context/SessionContext';
import { isEmail, isNonBlank } from '@/utils/validation';
import { logEvent } from '@/utils/log';

export function generateMetadata(): Metadata {
  return { title: 'Connexion | Log in — Campus Guide' };
}

export default function LoginScreen() {
  const { t } = useI18n();
  const router = useRouter();
  const { formMax } = useBreakpoint();
  const { signIn } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (busy) {
      return;
    }
    if (!isNonBlank(email) || !isNonBlank(password)) {
      setError(t('required'));
      return;
    }
    if (!isEmail(email)) {
      setError(t('invalidEmail'));
      return;
    }

    setError('');
    setBusy(true);
    logEvent('login_form_submitted');
    try {
      await signIn(email, password);
    } catch {
      setError(t('loginFailed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell titleKey="loginTitle" showBack variant="public">
      <View style={[styles.centered, { maxWidth: formMax }]}>
        <Card>
          <SectionTitle>{t('loginTitle')}</SectionTitle>
          <FormInput
            autoCapitalize="none"
            keyboardType="email-address"
            label={t('email')}
            onChangeText={setEmail}
            onSubmitEditing={() => void submit()}
            value={email}
          />
          <FormInput
            label={t('password')}
            onChangeText={setPassword}
            onSubmitEditing={() => void submit()}
            secureTextEntry
            value={password}
          />
          {error ? <Banner text={error} tone="warning" /> : null}
          <Banner text={t('loginDemoNotice')} />
          {busy ? <Banner text={t('loading')} /> : null}
          <PrimaryButton label={t('loginAction')} onPress={() => void submit()} disabled={busy} />
          <SecondaryButton
            label={t('createAccount')}
            onPress={() => {
              logEvent('login_register');
              router.push('/register');
            }}
          />
        </Card>
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  centered: { width: '100%', alignSelf: 'center' },
});
