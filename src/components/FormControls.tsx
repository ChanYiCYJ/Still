import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { radius } from '../constants/theme';
import { useTheme } from '../hooks/useTheme';

export function TextField({ label, value, onChangeText, placeholder, keyboardType = 'default', autoCapitalize = 'sentences', onBlur }: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'numeric' | 'url';
  autoCapitalize?: 'none' | 'sentences';
  onBlur?: () => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.field}>
      {label ? <Text style={[styles.fieldLabel, { color: colors.secondary }]}>{label}</Text> : null}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onBlur={onBlur}
        accessibilityLabel={label || placeholder}
        placeholder={placeholder}
        placeholderTextColor={colors.secondary}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        style={[styles.input, { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border }]}
      />
    </View>
  );
}

export function ChoiceChips({ choices, value, onChange, renderLabel }: {
  choices: string[];
  value: string;
  onChange: (choice: string) => void;
  renderLabel?: (choice: string) => string;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.choices}>
      {choices.map((choice) => {
        const active = choice === value;
        return (
          <Pressable
            key={choice}
            onPress={() => onChange(choice)}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            accessibilityLabel={renderLabel ? renderLabel(choice) : choice}
            style={[styles.choice, { backgroundColor: active ? colors.text : colors.surface }]}
          >
            <Text style={[styles.choiceText, { color: active ? colors.inverse : colors.secondary }]}>{renderLabel ? renderLabel(choice) : choice}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 8, marginBottom: 18 },
  fieldLabel: { fontSize: 12, letterSpacing: 0.3 },
  input: { minHeight: 50, borderRadius: radius.sm, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 15, fontSize: 15, outlineStyle: 'none' } as never,
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: { minHeight: 38, paddingHorizontal: 15, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  choiceText: { fontSize: 12, fontWeight: '500' },
});
