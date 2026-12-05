import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { typography } from '../constants/theme';
import { useTheme } from '../hooks/useTheme';

type Props = {
  title: string;
  eyebrow?: string;
  note?: string;
  actionLabel?: string;
  onAction?: () => void;
  action?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

export function SectionHeader({ title, eyebrow, note, actionLabel, onAction, action, style }: Props) {
  const { colors } = useTheme();
  return (
    <View style={[styles.row, style]}>
      <View style={styles.copy}>
        {eyebrow ? <Text style={[styles.eyebrow, { color: colors.secondary }]}>{eyebrow.toUpperCase()}</Text> : null}
        <Text style={[typography.sectionTitle, { color: colors.text }]}>{title}</Text>
      </View>
      {action}
      {!action && actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          onPress={onAction}
          style={({ pressed }) => [styles.action, pressed && styles.pressed]}
        >
          <Text style={[styles.actionLabel, { color: colors.secondary }]}>{actionLabel}</Text>
        </Pressable>
      ) : null}
      {!action && !actionLabel && note ? (
        <Text style={[styles.note, { color: colors.secondary }]}>{note}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 10, marginBottom: 16 },
  copy: { flexShrink: 1 },
  eyebrow: { ...typography.eyebrow, marginBottom: 6 },
  action: { paddingVertical: 6 },
  actionLabel: { ...typography.auxiliary, textDecorationLine: 'underline' },
  note: typography.auxiliary,
  pressed: { opacity: 0.62 },
});
