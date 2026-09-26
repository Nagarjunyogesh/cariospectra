import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../theme';

export default function Disclaimer({ text }) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.icon}>⚠️</Text>
      <Text style={styles.text}>
        {text ||
          'Preliminary screening only — not a medical diagnosis. Always consult a qualified dentist.'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    gap: spacing.sm,
    backgroundColor: '#FFF7E6',
    borderColor: '#F2D28B',
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'flex-start',
  },
  icon: { fontSize: 15, lineHeight: 20 },
  text: { flex: 1, color: '#7A5B10', fontSize: 12.5, lineHeight: 18 },
});
