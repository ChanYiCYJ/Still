import type { ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { palette, radius as radiusTokens, shadows, type Colors } from '../constants/theme';
import { useTheme } from '../hooks/useTheme';

export type SurfaceTone =
  | 'forest'
  | 'warm'
  | 'softGreen'
  | 'sand'
  | 'lavender'
  | 'sage'
  | 'glass'
  | 'plain';

type RadiusToken = 'sm' | 'md' | 'card' | 'lg' | 'hero' | 'pill';

type Props = {
  children: ReactNode;
  tone?: SurfaceTone;
  radius?: RadiusToken;
  padding?: number;
  selected?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  accessibilityState?: { selected?: boolean };
  style?: StyleProp<ViewStyle>;
};

export function SurfaceCard({
  children,
  tone = 'warm',
  radius = 'card',
  padding = 22,
  selected = false,
  onPress,
  accessibilityLabel,
  accessibilityState,
  style,
}: Props) {
  const { colors, darkMode } = useTheme();
  const background = toneBackground(tone, colors, darkMode);
  const borderColor = selected
    ? tone === 'forest' ? palette.sage : colors.forest
    : tone === 'glass' ? colors.border : 'transparent';
  const cardStyle = [
    styles.card,
    {
      backgroundColor: background,
      borderRadius: radiusTokens[radius],
      borderColor,
      borderWidth: tone === 'glass' ? StyleSheet.hairlineWidth : 1.5,
    },
    tone === 'plain' ? null : darkMode ? shadows.soft : shadows.card,
    Platform.OS === 'web' ? styles.webLift : null,
    style,
  ];

  if (!onPress) {
    return (
      <View style={cardStyle}>
        <View style={{ padding }}>{children}</View>
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={accessibilityState}
      onPress={onPress}
      style={({ pressed }) => [
        ...cardStyle,
        pressed ? { opacity: 0.94, transform: [{ scale: 0.996 }] } : null,
      ]}
    >
      <View style={{ padding }}>{children}</View>
    </Pressable>
  );
}

function toneBackground(tone: SurfaceTone, colors: Colors, darkMode: boolean) {
  switch (tone) {
    case 'forest':
      return darkMode ? '#2E4339' : palette.forest;
    case 'softGreen':
      return colors.softGreen;
    case 'sand':
      return colors.sand;
    case 'lavender':
      return colors.lavender;
    case 'sage':
      return colors.accent;
    case 'glass':
      return darkMode ? 'rgba(32, 41, 35, 0.86)' : 'rgba(247, 246, 242, 0.88)';
    case 'plain':
      return 'transparent';
    case 'warm':
    default:
      return colors.warmCard;
  }
}

const styles = StyleSheet.create({
  card: { overflow: 'hidden' },
  webLift: {
    transitionProperty: 'transform, box-shadow',
    transitionDuration: '200ms',
  } as ViewStyle,
});
