import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

// Renders the assistant's small markdown subset and hides leftover markers
// (### headings, --- / -- rules) so they never show as raw text.

function inline(text, color) {
  const parts = String(text)
    .replace(/`+/g, '')
    .split(/(\*\*[^*]+\*\*)/g)
    .filter(Boolean);
  return parts.map((p, i) => {
    if (p.startsWith('**') && p.endsWith('**')) {
      return (
        <Text key={i} style={{ fontWeight: '800', color }}>
          {p.slice(2, -2)}
        </Text>
      );
    }
    return (
      <Text key={i} style={{ color }}>
        {p.replace(/\*+/g, '')}
      </Text>
    );
  });
}

export default function MessageText({ content, color }) {
  const lines = String(content).split('\n');
  const blocks = [];

  lines.forEach((line, i) => {
    const raw = line.trim();
    if (!raw) return;
    if (/^[-*_=]{2,}$/.test(raw)) return;

    const headingBody = raw.match(/^#{1,6}\s+(.*)$/);
    const isMdHeading = Boolean(headingBody);
    const isBoldHeading = /^\*\*[^*]+\*\*:?$/.test(raw);
    const isBullet = /^([-*•]|\d+\.)\s+/.test(raw);

    if (isMdHeading || isBoldHeading) {
      const title = (headingBody ? headingBody[1] : raw).replace(/\*\*/g, '').replace(/:$/, '');
      if (!title) return;
      blocks.push(
        <Text key={i} style={[styles.heading, { color }]}>
          {title}
        </Text>,
      );
    } else if (isBullet) {
      const text = raw.replace(/^([-*•]|\d+\.)\s+/, '');
      blocks.push(
        <View key={i} style={styles.bulletRow}>
          <View style={[styles.dot, { backgroundColor: color }]} />
          <Text style={[styles.line, { flex: 1 }]}>{inline(text, color)}</Text>
        </View>,
      );
    } else {
      blocks.push(
        <Text key={i} style={[styles.line, styles.para]}>
          {inline(raw.replace(/^#{1,6}\s+/, ''), color)}
        </Text>,
      );
    }
  });

  return <View>{blocks}</View>;
}

const styles = StyleSheet.create({
  line: { fontSize: 15, lineHeight: 22 },
  para: { marginBottom: 8 },
  heading: { fontSize: 14.5, fontWeight: '800', marginTop: 12, marginBottom: 6 },
  bulletRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 6, paddingRight: 2 },
  dot: { width: 5, height: 5, borderRadius: 2.5, marginTop: 8, marginRight: 10, opacity: 0.7 },
});
