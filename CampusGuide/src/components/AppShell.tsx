import { useEffect, useState, type ReactNode } from 'react';
import { useCanGoBack, usePathname, useRouter, type Href } from 'expo-router';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNotifications } from '@/context/NotificationsContext';
import { useSession } from '@/context/SessionContext';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useNetworkStatus } from '@/hooks/use-network-status';
import { colors, hit, radius, space } from '@/constants/theme';
import { useI18n } from '@/i18n/LocaleContext';
import type { TranslationKey } from '@/i18n/strings';
import { Banner } from '@/components/ui';
import { logEvent } from '@/utils/log';

type NavItem = {
  path: Href;
  labelKey: TranslationKey;
};

type NavSection = {
  labelKey: TranslationKey;
  items: NavItem[];
};

/** Mirrors each route's generateMetadata() so client-side navigation also updates the tab title. */
const pageTitles: Partial<Record<TranslationKey, string>> = {
  welcomeTitle: 'Bienvenue | Welcome — Campus Guide',
  loginTitle: 'Connexion | Log in — Campus Guide',
  registerTitle: 'Créer un compte | Register — Campus Guide',
  homeTitle: 'Accueil | Home — Campus Guide',
  profileTitle: 'Profil | Profile — Campus Guide',
  editProfileTitle: 'Modifier le profil | Edit profile — Campus Guide',
  mapTitle: 'Carte | Campus map — Campus Guide',
  scheduleTitle: 'Emploi du temps | Timetable — Campus Guide',
  resourcesTitle: 'Ressources | Resources — Campus Guide',
  pointsTitle: 'Points — Campus Guide',
  notificationsTitle: 'Notifications — Campus Guide',
  settingsTitle: 'Paramètres | Settings — Campus Guide',
  markAbsenceTitle: 'Signaler une absence | Mark absence — Campus Guide',
};

const navSections: NavSection[] = [
  {
    labelKey: 'studentArea',
    items: [
      { path: '/home', labelKey: 'homeTitle' },
      { path: '/profile', labelKey: 'profileTitle' },
      { path: '/edit-profile', labelKey: 'editProfileTitle' },
      { path: '/map', labelKey: 'mapTitle' },
      { path: '/schedule', labelKey: 'scheduleTitle' },
      { path: '/resources', labelKey: 'resourcesTitle' },
      { path: '/points', labelKey: 'pointsTitle' },
      { path: '/notifications', labelKey: 'notificationsTitle' },
      { path: '/settings', labelKey: 'settingsTitle' },
    ],
  },
  {
    labelKey: 'teacherArea',
    items: [{ path: '/mark-absence', labelKey: 'markAbsenceTitle' }],
  },
];

export function AppShell({
  titleKey,
  children,
  showBack = false,
  variant = 'app',
}: {
  titleKey: TranslationKey;
  children: ReactNode;
  showBack?: boolean;
  variant?: 'public' | 'app';
}) {
  const { t, locale, toggleLocale } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const canGoBack = useCanGoBack();
  const { isDesktop, sidebarWidth, contentMax } = useBreakpoint();
  const { offline } = useNetworkStatus();
  const { session, signOut } = useSession();
  const { unreadCount } = useNotifications();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.title = pageTitles[titleKey] ?? `${t(titleKey)} — Campus Guide`;
    }
  }, [titleKey, t]);

  const navigate = (path: Href) => {
    setDrawerOpen(false);
    logEvent('navigation');
    router.push(path);
  };

  const logout = async () => {
    setDrawerOpen(false);
    await signOut();
    router.replace('/login');
  };

  const navigation = (
    <ScrollView contentContainerStyle={styles.navList} showsVerticalScrollIndicator={false}>
      {session ? (
        <Text style={styles.sessionLabel}>
          {t('loggedInAs')}: {session.displayName} · {t(session.role)}
        </Text>
      ) : null}
      {navSections.map((section) => (
        <View key={section.labelKey} style={styles.navSection}>
          <Text style={styles.navSectionLabel}>{t(section.labelKey)}</Text>
          {section.items.map((item) => {
            const active = pathname === item.path;
            return (
              <Pressable
                accessibilityRole="link"
                accessibilityState={{ selected: active }}
                key={item.path as string}
                onPress={() => navigate(item.path)}
                style={({ pressed, hovered }) => [
                  styles.navItem,
                  active ? styles.navItemActive : null,
                  !active && hovered ? styles.navItemHover : null,
                  pressed ? styles.navPressed : null,
                ]}
              >
                <Text style={[styles.navText, active ? styles.navTextActive : null]}>
                  {t(item.labelKey)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}
      {variant === 'app' ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => void logout()}
          style={({ pressed, hovered }) => [
            styles.navItem,
            hovered ? styles.navItemHover : null,
            pressed ? styles.navPressed : null,
          ]}
        >
          <Text style={styles.navText}>{t('logout')}</Text>
        </Pressable>
      ) : null}
    </ScrollView>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.root}>
        {variant === 'app' && isDesktop && (
          <View style={[styles.sidebar, { width: sidebarWidth }]}>
            <Text style={styles.brand}>{t('appName')}</Text>
            {navigation}
          </View>
        )}

        <View style={styles.main}>
          <View style={styles.header}>
            {variant === 'app' && !isDesktop && (
              <Pressable
                accessibilityLabel={t('menu')}
                accessibilityRole="button"
                accessibilityState={{ expanded: drawerOpen }}
                onPress={() => setDrawerOpen(true)}
                style={({ pressed }) => [styles.iconButton, pressed ? styles.iconPressed : null]}
              >
                <Text style={styles.iconText}>☰</Text>
              </Pressable>
            )}
            {showBack && canGoBack && (
              <Pressable
                accessibilityLabel={t('back')}
                accessibilityRole="button"
                onPress={() => router.back()}
                style={({ pressed }) => [styles.iconButton, pressed ? styles.iconPressed : null]}
              >
                <Text style={styles.iconText}>‹</Text>
              </Pressable>
            )}
            <Text style={styles.title} numberOfLines={1}>
              {t(titleKey)}
            </Text>
            <Pressable
              accessibilityLabel={t('language')}
              accessibilityRole="button"
              onPress={() => {
                logEvent('locale_toggle');
                toggleLocale();
              }}
              style={({ pressed, hovered }) => [
                styles.localeButton,
                hovered ? styles.localeHover : null,
                pressed ? styles.iconPressed : null,
              ]}
            >
              <Text style={styles.localeText}>{locale === 'fr' ? 'FR' : 'EN'}</Text>
            </Pressable>
            {variant === 'app' ? (
              <Pressable
                accessibilityLabel={`${t('notifications')} — ${unreadCount} ${t('unread')}`}
                accessibilityRole="button"
                onPress={() => navigate('/notifications')}
                style={({ pressed }) => [styles.iconButton, pressed ? styles.iconPressed : null]}
              >
                <Text style={styles.iconText}>🔔</Text>
                {unreadCount > 0 && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{unreadCount}</Text>
                  </View>
                )}
              </Pressable>
            ) : null}
          </View>

          {offline ? <Banner text={t('offline')} tone="warning" /> : null}

          <ScrollView contentContainerStyle={[styles.content, { maxWidth: contentMax }]}>
            {children}
          </ScrollView>
        </View>

        {variant === 'app' && !isDesktop && drawerOpen && (
          <View style={styles.drawerOverlay}>
            <Pressable
              accessibilityLabel={t('close')}
              onPress={() => setDrawerOpen(false)}
              style={styles.scrim}
            />
            <View style={styles.drawer}>
              <View style={styles.drawerHeader}>
                <Text style={styles.brand}>{t('appName')}</Text>
                <Pressable
                  accessibilityLabel={t('close')}
                  accessibilityRole="button"
                  onPress={() => setDrawerOpen(false)}
                  style={styles.iconButton}
                >
                  <Text style={styles.iconText}>×</Text>
                </Pressable>
              </View>
              {navigation}
            </View>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  root: { flex: 1, flexDirection: 'row' },
  sidebar: {
    borderRightWidth: 1,
    borderRightColor: colors.line,
    padding: space.lg,
    backgroundColor: colors.card,
  },
  main: { flex: 1, minWidth: 0 },
  header: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  title: { flex: 1, fontSize: 18, fontWeight: '700', color: colors.navy },
  iconButton: {
    width: hit,
    height: hit,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    borderRadius: radius.sm,
  },
  iconText: { fontSize: 24, color: colors.navy },
  iconPressed: { opacity: 0.65 },
  localeButton: {
    minWidth: hit,
    height: hit,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  localeHover: { backgroundColor: '#eef4fb' },
  localeText: { color: colors.navy, fontWeight: '700' },
  badge: {
    position: 'absolute',
    top: 4,
    right: 2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: colors.white, fontSize: 11, fontWeight: '700' },
  content: {
    padding: space.lg,
    width: '100%',
    alignSelf: 'center',
  },
  navList: { paddingBottom: space.lg },
  navSection: { marginTop: space.md },
  navSectionLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    paddingHorizontal: space.sm,
    marginBottom: space.xs,
  },
  sessionLabel: {
    color: colors.navy,
    fontSize: 13,
    fontWeight: '700',
    paddingHorizontal: space.sm,
    marginTop: space.sm,
  },
  navItem: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: space.sm,
    borderRadius: radius.sm,
  },
  navItemActive: { backgroundColor: colors.navy },
  navItemHover: { backgroundColor: '#e4ebf5' },
  navText: { color: colors.ink, fontSize: 14 },
  navTextActive: { color: colors.white, fontWeight: '700' },
  navPressed: { opacity: 0.7 },
  brand: { color: colors.navy, fontSize: 20, fontWeight: '800' },
  drawerOverlay: { position: 'absolute', inset: 0, flexDirection: 'row', zIndex: 10 },
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  drawer: {
    width: 280,
    maxWidth: '85%',
    backgroundColor: colors.card,
    borderRightWidth: 1,
    borderRightColor: colors.line,
    padding: space.lg,
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
