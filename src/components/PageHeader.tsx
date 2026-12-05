import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { typography } from '../constants/theme';
import { useTheme } from '../hooks/useTheme';

export function PageHeader({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      <View style={styles.copy}>
        {eyebrow ? <Text style={[styles.eyebrow, { color: colors.secondary }]}>{eyebrow.toUpperCase()}</Text> : null}
        <Text style={[typography.pageTitle, { color: colors.text }]}>{title}</Text>
        {description ? <Text style={[typography.body, styles.description, { color: colors.secondary }]}>{description}</Text> : null}
      </View>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, marginBottom: 36 },
  copy: { flex: 1 },
  eyebrow: { ...typography.eyebrow, marginBottom: 12 },
  description: { marginTop: 10, maxWidth: 520 },
});
