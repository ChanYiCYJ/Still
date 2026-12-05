import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, ViewStyle } from 'react-native';
import { iconSize, palette, radius, typography } from '../constants/theme';
import { useTheme } from '../hooks/useTheme';

type Props = {
  label: string;
  onPress: () => void;
  icon?: LucideIcon;
  variant?: 'primary' | 'secondary' | 'text' | 'inverse';
  disabled?: boolean;
  style?: ViewStyle;
};

export function QuietButton({ label, onPress, icon: Icon, variant = 'primary', disabled, style }: Props) {
  const { colors } = useTheme();
  const backgroundColor = variant === 'primary'
    ? colors.forest
    : variant === 'secondary'
      ? colors.surface
      : variant === 'inverse'
        ? palette.background
        : 'transparent';
  const foreground = variant === 'primary'
    ? palette.background
    : variant === 'inverse'
      ? palette.text
      : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor, opacity: disabled ? 0.4 : pressed ? 0.72 : 1 },
        style,
      ]}
    >
      {Icon ? <Icon size={iconSize.md} strokeWidth={1.7} color={foreground} /> : null}
      <Text style={[typography.button, { color: foreground }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 46,
    paddingHorizontal: 20,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
});
