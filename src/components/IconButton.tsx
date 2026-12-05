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
  style?: ViewStyle;
};

export function IconButton({ icon: Icon, label, onPress, color, size = iconSize.lg, filled, style }: Props) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [
        styles.button,
        filled && { backgroundColor: colors.surface },
        { opacity: pressed ? 0.55 : 1 },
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
