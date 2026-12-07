import { Calendar, Home, Settings } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, ViewStyle, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, usePathname } from 'expo-router';
import { fonts, iconSize, layout, radius, typography } from '../constants/theme';
import { useTranslation } from '../i18n';
import { useTheme } from '../hooks/useTheme';
import { useIsDesktop, useViewportHeight } from '../hooks/useViewport';
import { useHasPlayerSession } from '../features/player/PlayerSessionProvider';
import { MiniPlayer } from '../features/player/MiniPlayer';
import { BrandMark } from './BrandMark';
import { BottomNavigation } from './BottomNavigation';

const items = [
  { labelKey: 'nav.home', path: '/', icon: Home },
  { labelKey: 'nav.calendar', path: '/calendar', icon: Calendar },
  { labelKey: 'nav.settings', path: '/settings', icon: Settings },
] as const;

type Props = {
  children: ReactNode;
  contentStyle?: ViewStyle;
  scroll?: boolean;
};

export function AppShell({ children, contentStyle, scroll = true }: Props) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const pathname = usePathname();
  const desktop = useIsDesktop();
  const viewportHeight = useViewportHeight();
  const hasSession = useHasPlayerSession();
  const bottomPadding = hasSession ? 196 : 124;
  const navigationItems = items.map((item) => ({ ...item, label: t(item.labelKey) }));

  const navigation = (
    <>
      {desktop ? (
        <View style={[styles.sidebar, { backgroundColor: colors.background, borderColor: colors.divider }]}>
          <View style={styles.brandRow}>
            <BrandMark size={22} color={colors.text} />
            <Text style={[styles.brand, { color: colors.text }]}>Still</Text>
          </View>
          <Text style={[styles.tagline, { color: colors.secondary }]}>{t('nav.tagline')}</Text>
          <View style={styles.sideLinks}>
            {navigationItems.map((item) => {
              const active = pathname === item.path;
              const Icon = item.icon;
              return (
                <Pressable
                  key={item.path}
                  onPress={() => router.push(item.path)}
                  style={[styles.sideLink, active && { backgroundColor: colors.surface }]}
                >
                  <Icon size={iconSize.lg} strokeWidth={iconSize.stroke} color={active ? colors.forest : colors.secondary} />
                  <Text style={[styles.sideLabel, { color: active ? colors.text : colors.secondary }]}>{item.label}</Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.sideSpacer} />
          <View style={styles.sidePlayer}>
            <MiniPlayer stacked />
          </View>
          <Text style={[styles.sideFoot, { color: colors.secondary }]}>{t('nav.foot')}</Text>
        </View>
      ) : null}
    </>
  );

  const content = scroll ? (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[styles.content, contentStyle, { paddingBottom: bottomPadding }]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.nonScroll, contentStyle]}>{children}</View>
  );

  return (
    <SafeAreaView
      style={[
        styles.safe,
        { backgroundColor: pathname === '/' ? 'transparent' : colors.background },
        // Pin the web shell to the visual viewport so content scrolls inside
        // the page area and the bottom navigation stays in place. The CSS
        // 100% chain is the hydration fallback; the measured height keeps the
        // shell correct while the mobile browser toolbar animates.
        Platform.OS === 'web' ? styles.safeWeb : null,
        Platform.OS === 'web' && viewportHeight > 0 ? { height: viewportHeight } : null,
      ]}
      edges={['top', 'bottom']}
    >
      <View style={styles.root}>
        {navigation}
        <View style={styles.main}>
          {content}
          {!desktop ? (
            <BottomNavigation
              items={navigationItems}
              activePath={pathname}
              onSelect={(path) => router.push(path)}
            />
          ) : null}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, minHeight: 0 },
  safeWeb: { height: '100%', flexGrow: 0, flexShrink: 0, flexBasis: 'auto' } as ViewStyle,
  root: { flex: 1, flexDirection: 'row', minHeight: 0 },
  sidebar: { width: layout.sidebarWidth, paddingHorizontal: 26, paddingVertical: 32, borderRightWidth: StyleSheet.hairlineWidth },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brand: { fontFamily: fonts.semibold, fontSize: 29, lineHeight: 35, letterSpacing: -0.8 },
  tagline: { ...typography.auxiliary, marginTop: 8, letterSpacing: 0.25 },
  sideLinks: { gap: 8, marginTop: 64 },
  sideLink: { minHeight: 46, borderRadius: radius.control, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 13 },
  sideLabel: { fontFamily: fonts.medium, fontSize: 14 },
  sideSpacer: { flex: 1 },
  sidePlayer: { marginBottom: 16 },
  sideFoot: { fontFamily: fonts.regular, fontSize: 11.5, letterSpacing: 0.2 },
  main: { flex: 1, minWidth: 0, minHeight: 0, overflow: 'hidden' },
  scroll: { flex: 1, minHeight: 0 },
  content: {
    width: '100%',
    maxWidth: layout.contentMaxWidth,
    alignSelf: 'center',
    paddingHorizontal: layout.pageGutter,
    paddingTop: 32,
    paddingBottom: 124,
  },
  nonScroll: { flex: 1 },
});
