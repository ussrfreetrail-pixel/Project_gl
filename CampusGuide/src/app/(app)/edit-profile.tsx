import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { StyleSheet, View } from 'react-native';
import { AppShell } from '@/components/AppShell';
import { ClassHierarchyPickers } from '@/components/ClassHierarchyPickers';
import { AsyncView, Banner, Card, FormInput, InfoRow, PrimaryButton, SecondaryButton, SectionTitle } from '@/components/ui';
import { space } from '@/constants/theme';
import { campusDataSource } from '@/data';
import { useAsyncData } from '@/hooks/use-async-data';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useCascadingClasses } from '@/hooks/use-cascading-classes';
import { useI18n } from '@/i18n/LocaleContext';
import { isNonBlank, isPhone8 } from '@/utils/validation';
import { logEvent } from '@/utils/log';

export function generateMetadata(): Metadata {
  return { title: 'Modifier le profil | Edit profile — Campus Guide' };
}

export default function EditProfileScreen() {
  const { t, localized } = useI18n();
  const router = useRouter();
  const { twoColumn, formMax } = useBreakpoint();
  const classes = useCascadingClasses();
  const { setAll } = classes;
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [activeClassKey, setActiveClassKey] = useState('');
  const initialized = useRef(false);

  const initial = useAsyncData(() => campusDataSource.getProfile(), 'edit-profile-init');

  useEffect(() => {
    if (!initial.data || initialized.current) {
      return;
    }
    initialized.current = true;
    setName(initial.data.name);
    setPhone(initial.data.phone);
    setEmail(initial.data.email);
    setAll({
      specialtyId: initial.data.specialtyId,
      groupId: initial.data.groupId,
      tdId: initial.data.tdId,
      tpId: initial.data.tpId,
    });
    void campusDataSource.getClassLabel().then(setActiveClassKey);
  }, [initial.data, setAll]);

  const schedule = useAsyncData(
    () => campusDataSource.getSchedule(activeClassKey),
    activeClassKey || 'no-class',
  );

  const submit = async () => {
    if (!isNonBlank(name) || !isPhone8(phone)) {
      setError(`${t('required')} / ${t('invalidPhone')}`);
      return;
    }
    const { specialtyId, groupId, tdId, tpId } = classes.selection;
    if (!specialtyId || !groupId || !tdId || !tpId) {
      setError(t('selectClass'));
      return;
    }

    setError('');
    setSaved(false);
    setSaving(true);
    logEvent('profile_update_submitted');
    try {
      await campusDataSource.updateProfile({ name, phone, specialtyId, groupId, tdId, tpId });
      setActiveClassKey(await campusDataSource.getClassLabel());
      setSaved(true);
    } catch {
      setError(t('saveFailed'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell titleKey="editProfileTitle" showBack>
      <AsyncView loading={initial.loading} error={initial.error}>
        <View style={[styles.grid, twoColumn ? styles.gridTwo : null]}>
          <View style={[styles.column, { maxWidth: twoColumn ? formMax : undefined }]}>
            <Card>
              <SectionTitle>{t('personalInfo')}</SectionTitle>
              <FormInput label={t('name')} onChangeText={setName} value={name} />
              <FormInput
                keyboardType="numeric"
                label={t('phone')}
                maxLength={8}
                onChangeText={setPhone}
                value={phone}
              />
              <FormInput
                editable={false}
                label={t('readOnlyEmail')}
                onChangeText={setEmail}
                value={email}
              />
              {error ? <Banner text={error} tone="warning" /> : null}
              {saving ? <Banner text={t('saving')} /> : null}
              {saved ? <Banner text={t('saved')} tone="success" /> : null}
              <PrimaryButton label={t('save')} onPress={() => void submit()} disabled={saving} />
              <SecondaryButton label={t('cancel')} onPress={() => router.back()} />
            </Card>
          </View>

          <View style={styles.column}>
            <Card>
              <SectionTitle>{t('classInfo')}</SectionTitle>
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
            </Card>
          </View>
        </View>
      </AsyncView>

      {saved ? <Banner text={t('classChanged')} tone="info" /> : null}
      <Card>
        <SectionTitle>{t('schedule')}</SectionTitle>
        <AsyncView loading={schedule.loading} error={schedule.error} empty={schedule.data?.length === 0}>
          {schedule.data?.slice(0, 3).map((item) => (
            <InfoRow
              key={item.id}
              label={`${localized(item.subject)} · ${item.date}`}
              value={`${item.start}–${item.end}`}
            />
          ))}
        </AsyncView>
      </Card>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  grid: { gap: space.md, flexDirection: 'column', width: '100%' },
  gridTwo: { flexDirection: 'row', alignItems: 'flex-start' },
  column: { flex: 1, minWidth: 0 },
});
