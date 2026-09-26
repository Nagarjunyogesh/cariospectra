import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing } from '../theme';

/** Consistent screen header: optional back chevron, large title, optional right slot. */
export default function ScreenHeader({ title, subtitle, onBack, right, large = true }) {
  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        {onBack ? (
          <Pressable onPress={onBack} hitSlop={10} style={styles.back}>
            <Ionicons name="chevron-back" size={26} color={colors.primary} />
          </Pressable>
        ) : null}
        <Text style={[styles.title, large ? styles.large : styles.small]} numberOfLines={1}>
          {title}
        </Text>
        <View style={{ flex: 1 }} />
        {right}
      </View>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center' },
  back: { marginLeft: -6, marginRight: 2 },
  title: { color: colors.text, fontWeight: '800' },
  large: { fontSize: 28, letterSpacing: -0.3 },
  small: { fontSize: 18 },
  subtitle: { fontSize: 14, color: colors.textMuted, marginTop: 2 },
});
