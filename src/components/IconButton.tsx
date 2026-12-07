import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, ViewStyle } from 'react-native';
import { iconSize, radius } from '../constants/theme';
import { useTheme } from '../hooks/useTheme';

type Props = {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  color?: string;
  size?: number;
  filled?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
};

export function IconButton({ icon: Icon, label, onPress, color, size = iconSize.lg, filled, disabled, style }: Props) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [
        styles.button,
        filled && { backgroundColor: colors.surface },
        { opacity: disabled ? 0.28 : pressed ? 0.55 : 1 },
        style,
      ]}
    >
      <Icon size={size} color={color ?? colors.text} strokeWidth={iconSize.stroke} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: 42, height: 42, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
});
