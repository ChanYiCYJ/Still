import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { useEffect, useMemo, useState } from 'react';
import {
  Animated,
  Easing,
  LayoutChangeEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { fonts, iconSize, radius, typography } from '../constants/theme';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useTheme } from '../hooks/useTheme';

const pillEasing = Easing.bezier(0.22, 1, 0.36, 1);
const BAR_HEIGHT = 72;
const BAR_INSET = 18;
const BAR_PADDING = 8;

export type TabBarItem = {
  label: string;
  path: string;
  icon: LucideIcon;
};

type Props = {
  items: readonly TabBarItem[];
  activePath: string;
  onSelect: (path: string) => void;
  /** Rendered inside BottomNavigation, which supplies the glass surface. */
  embedded?: boolean;
};

/**
 * Floating Liquid Glass tab bar.
 *
 * iOS 26+ renders the native `GlassView` from expo-glass-effect. Every other
 * platform - and older iOS - falls back to expo-blur (real backdrop blur on
 * iOS and web, translucent tint on Android).
 */
export function FloatingTabBar({ items, activePath, onSelect, embedded = false }: Props) {
  const { colors, darkMode } = useTheme();
  const reducedMotion = useReducedMotion();
  const [rowWidth, setRowWidth] = useState(0);
  const activeIndex = Math.max(0, items.findIndex((item) => item.path === activePath));
  const [progress] = useState(() => new Animated.Value(activeIndex));
  const liquidGlass = Platform.OS === 'ios' && isLiquidGlassAvailable();

  useEffect(() => {
    if (reducedMotion) {
      progress.setValue(activeIndex);
      return;
    }
    const animation = Animated.timing(progress, {
      toValue: activeIndex,
      duration: 280,
      easing: pillEasing,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [activeIndex, progress, reducedMotion]);

  const slot = rowWidth > 0 ? (rowWidth - BAR_PADDING * 2) / items.length : 0;
  const translateX = useMemo(
    () => Animated.multiply(progress, slot),
    [progress, slot],
  );

  const onRowLayout = (event: LayoutChangeEvent) => {
    const width = event.nativeEvent.layout.width;
    if (width !== rowWidth) setRowWidth(width);
  };

  const glassBackground = darkMode ? 'rgba(26, 33, 29, 0.72)' : 'rgba(250, 249, 245, 0.72)';
  const highlight = darkMode ? 'rgba(255, 255, 255, 0.16)' : 'rgba(255, 255, 255, 0.72)';
  const pillColor = darkMode ? 'rgba(255, 255, 255, 0.14)' : 'rgba(225, 233, 226, 0.92)';

  const row = (
    <View style={embedded ? styles.embeddedRow : styles.row} onLayout={onRowLayout}>
      {rowWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.pill,
            {
              width: Math.max(0, slot - 4),
              backgroundColor: pillColor,
              transform: [{ translateX }],
            },
          ]}
        />
      ) : null}
      {items.map((item) => {
        const active = item.path === activePath;
        const Icon = item.icon;
        return (
          <Pressable
            key={item.path}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            aria-selected={active}
            onPress={() => {
              if (!active) onSelect(item.path);
            }}
            style={({ pressed }) => [styles.tab, pressed && styles.tabPressed]}
          >
            <Icon
              size={21}
              strokeWidth={active ? 1.9 : iconSize.stroke}
              color={active ? (darkMode ? colors.text : colors.forest) : colors.secondary}
            />
            <Text
              numberOfLines={1}
              style={[
                styles.label,
                { color: active ? colors.text : colors.secondary },
                active && styles.labelActive,
              ]}
            >
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );

  if (embedded) return row;

  return (
    <View pointerEvents="box-none" style={styles.wrap}>
      <View pointerEvents="box-none" style={styles.center}>
        <View
          style={[
            styles.shell,
            Platform.OS !== 'web' && { shadowColor: darkMode ? '#000000' : colors.forest },
          ]}
        >
          <View style={styles.clip}>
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
            <View pointerEvents="none" style={[styles.highlight, { borderColor: highlight }]} />
            {row}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: BAR_INSET,
    right: BAR_INSET,
    bottom: 10,
    alignItems: 'stretch',
  },
  center: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
  shell: {
    height: BAR_HEIGHT,
    borderRadius: BAR_HEIGHT / 2,
    // react-native-web drops the legacy shadow* props (and they override
    // boxShadow), so pick the right shadow vocabulary per platform.
    ...(Platform.OS === 'web'
      ? { boxShadow: '0px 10px 26px rgba(30, 45, 38, 0.16)' }
      : {
          elevation: 12,
          shadowOpacity: 0.16,
          shadowRadius: 20,
          shadowOffset: { width: 0, height: 10 },
        }),
  },
  clip: {
    flex: 1,
    borderRadius: BAR_HEIGHT / 2,
    overflow: 'hidden',
  },
  highlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: BAR_HEIGHT / 2,
    borderWidth: 1,
  } as ViewStyle,
  row: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: BAR_PADDING,
  },
  embeddedRow: {
    height: 66,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: BAR_PADDING,
  },
  pill: {
    position: 'absolute',
    left: BAR_PADDING + 2,
    top: 8,
    bottom: 8,
    borderRadius: radius.pill,
  },
  tab: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    borderRadius: radius.pill,
  },
  tabPressed: { opacity: 0.72 },
  label: { ...typography.caption, letterSpacing: 0.2 },
  labelActive: { fontFamily: fonts.semibold },
});
