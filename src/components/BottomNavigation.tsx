import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import { useHasPlayerSession } from '../features/player/PlayerSessionProvider';
import { MiniPlayer } from '../features/player/MiniPlayer';
import { useTheme } from '../hooks/useTheme';
import { FloatingTabBar, type TabBarItem } from './FloatingTabBar';

type Props = {
  items: readonly TabBarItem[];
  activePath: string;
  onSelect: (path: string) => void;
};

/**
 * One rounded dock: the active session sits on top of the primary tabs.
 * Both layers share a single background, border and shadow so they read as
 * one navigation surface rather than two floating cards.
 */
export function BottomNavigation({ items, activePath, onSelect }: Props) {
  const { colors, darkMode } = useTheme();
  const hasSession = useHasPlayerSession();
  const liquidGlass = Platform.OS === 'ios' && isLiquidGlassAvailable();
  const corner = hasSession ? 30 : 36;

  const glassBackground = darkMode ? 'rgba(26, 33, 29, 0.78)' : 'rgba(250, 249, 245, 0.82)';
  const highlight = darkMode ? 'rgba(255, 255, 255, 0.16)' : 'rgba(255, 255, 255, 0.72)';

  return (
    <View pointerEvents="box-none" style={styles.wrap}>
      <View pointerEvents="box-none" style={styles.center}>
        <View style={[styles.shell, Platform.OS !== 'web' && { shadowColor: darkMode ? '#000000' : colors.forest }]}>
          <View style={[styles.clip, { borderRadius: corner }]}>
            <View style={[StyleSheet.absoluteFill, { backgroundColor: glassBackground }]} />
            {liquidGlass ? (
              <GlassView
                glassEffectStyle="regular"
                tintColor={darkMode ? 'rgba(46, 58, 50, 0.32)' : 'rgba(240, 245, 238, 0.3)'}
                colorScheme={darkMode ? 'dark' : 'light'}
                style={StyleSheet.absoluteFill}
              />
            ) : (
              <BlurView
                tint={darkMode ? 'dark' : 'light'}
                intensity={Platform.OS === 'android' ? 30 : 55}
                style={StyleSheet.absoluteFill}
              />
            )}
            <View
              pointerEvents="none"
              style={[styles.highlight, { borderColor: highlight, borderRadius: corner }]}
            />

            {hasSession ? <MiniPlayer /> : null}
            {hasSession ? (
              <View style={[styles.divider, { backgroundColor: colors.divider }]} />
            ) : null}
            <FloatingTabBar
              embedded
              items={items}
              activePath={activePath}
              onSelect={onSelect}
            />
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 10,
    alignItems: 'stretch',
  },
  center: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
  shell: {
    borderRadius: 30,
    ...(Platform.OS === 'web'
      ? { boxShadow: '0px 10px 28px rgba(30, 45, 38, 0.14)' }
      : {
          elevation: 10,
          shadowOpacity: 0.14,
          shadowRadius: 22,
          shadowOffset: { width: 0, height: 8 },
        }),
  },
  clip: {
    overflow: 'hidden',
  },
  highlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderWidth: 1,
  } as ViewStyle,
  divider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 18,
    opacity: 0.9,
  },
});
