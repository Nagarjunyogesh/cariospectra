import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../theme';

/**
 * A row of selectable chips. Single-select by default; set `multi` for
 * multi-select (value is then an array).
 */
export default function OptionGroup({
  label,
  options,
  value,
  onChange,
  multi = false,
  optional,
}) {
  const isSelected = (opt) =>
    multi ? Array.isArray(value) && value.includes(opt) : value === opt;

  const toggle = (opt) => {
    if (!multi) return onChange(opt);
    const arr = Array.isArray(value) ? value : [];
    // "None" is exclusive with the others.
    if (opt === 'None') return onChange(['None']);
    const next = arr.includes(opt)
      ? arr.filter((o) => o !== opt)
      : [...arr.filter((o) => o !== 'None'), opt];
    onChange(next);
  };

  return (
    <View style={styles.wrap}>
      {!!label && (
        <Text style={styles.label}>
          {label}
          {optional ? <Text style={styles.optional}>  (optional)</Text> : null}
        </Text>
      )}
      <View style={styles.row}>
        {options.map((opt) => {
          const sel = isSelected(opt);
          return (
            <Pressable
              key={opt}
              onPress={() => toggle(opt)}
              style={[styles.chip, sel && styles.chipOn]}
            >
              <Text style={[styles.chipText, sel && styles.chipTextOn]}>{opt}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.md },
  label: { fontSize: 13, fontWeight: '600', color: colors.text, marginBottom: 8 },
  optional: { fontWeight: '400', color: colors.textMuted, fontSize: 12 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 13.5, color: colors.text, fontWeight: '500' },
  chipTextOn: { color: '#fff', fontWeight: '600' },
});
