import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../theme';
import { useAuth } from '../auth/AuthContext';
import { scanToResult, readImageDataUri } from '../scans';
import { deleteScan } from '../db/database';
import { getGuidance, LEVEL_COLORS, verdictTone } from '../report/guidance';
import { downloadReport, shareReport } from '../report/generateReport';
import AnnotatedImage from '../components/AnnotatedImage';
import PrimaryButton from '../components/PrimaryButton';
import Disclaimer from '../components/Disclaimer';
import ScreenHeader from '../components/ScreenHeader';
import NearbyCare from '../components/NearbyCare';
import { formatDateTime } from '../utils';

export default function ScanDetailScreen({ scan, onBack, onDeleted }) {
  const { profile } = useAuth();
  const result = useMemo(() => scanToResult(scan), [scan]);
  const tone = verdictTone(result.verdict);
  const guidance = getGuidance(result);
  const levelColor = LEVEL_COLORS[guidance.level] || colors.primary;
  const [downloading, setDownloading] = useState(false);

  const onDownload = async () => {
    try {
      setDownloading(true);
      const imageDataUri = await readImageDataUri(scan.image_uri);
      const res = await downloadReport({ profile, result, imageDataUri });
      if (res.method === 'saved') {
        Alert.alert('Report saved', `Saved “${res.fileName}” to your selected folder.`, [
          {
            text: 'Share',
            onPress: () =>
              shareReport(res.shareUri).catch((e) => Alert.alert('Share failed', e.message)),
          },
          { text: 'Done', style: 'cancel' },
        ]);
      }
    } catch (e) {
      Alert.alert('Report failed', e.message || 'Could not generate the report.');
    } finally {
      setDownloading(false);
    }
  };

  const onDelete = () => {
    Alert.alert('Delete screening', 'Remove this scan from your history?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteScan(scan.id);
          onDeleted && onDeleted();
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title="Screening"
        subtitle={formatDateTime(new Date(scan.created_at))}
        onBack={onBack}
        large={false}
        right={
          <Pressable onPress={onDelete} hitSlop={10}>
            <Ionicons name="trash-outline" size={22} color={colors.danger} />
          </Pressable>
        }
      />
      <ScrollView contentContainerStyle={styles.container}>
        <AnnotatedImage uri={scan.image_uri} result={result} />

        <View
          style={[
            styles.badge,
            {
              backgroundColor:
                tone === 'danger'
                  ? colors.dangerSoft
                  : tone === 'warn'
                    ? colors.warningSoft
                    : colors.successSoft,
            },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              {
                color:
                  tone === 'danger'
                    ? colors.danger
                    : tone === 'warn'
                      ? colors.warning
                      : colors.success,
              },
            ]}
          >
            {tone === 'danger' ? '⚠️  ' : tone === 'warn' ? 'ℹ️  ' : '✅  '}
            {result.verdict}
          </Text>
          <Text style={styles.badgeSub}>
            {result.count} region{result.count === 1 ? '' : 's'} · {result.model || 'model'}
          </Text>
        </View>

        {result.detections.length > 0 && (
          <View style={styles.list}>
            <Text style={styles.listHeader}>Detections</Text>
            {result.detections.map((d, i) => (
              <View key={i} style={styles.detRow}>
                <View style={styles.swatch} />
                <Text style={styles.detLabel}>{d.label}</Text>
                <Text style={styles.detConf}>{(d.confidence * 100).toFixed(1)}%</Text>
              </View>
            ))}
          </View>
        )}

        <View style={[styles.assess, { borderLeftColor: levelColor }]}>
          <Text style={styles.assessTitle}>{guidance.title}</Text>
          <Text style={styles.assessText}>{guidance.summary}</Text>
        </View>

        <Text style={styles.guideHeader}>Precautions</Text>
        {guidance.precautions.map((p, i) => (
          <Text key={i} style={styles.bullet}>
            •  {p}
          </Text>
        ))}
        <Text style={styles.guideHeader}>Recommended next steps</Text>
        {guidance.nextSteps.map((s, i) => (
          <Text key={i} style={styles.bullet}>
            •  {s}
          </Text>
        ))}

        <NearbyCare result={result} profile={profile} />

        <View style={{ height: spacing.md }} />
        <Disclaimer text={result.disclaimer} />

        <View style={{ height: spacing.lg }} />
        <PrimaryButton
          title={downloading ? 'Preparing report…' : '⬇  Download report (PDF)'}
          onPress={onDownload}
          loading={downloading}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: spacing.lg, paddingBottom: spacing.xl },
  badge: { marginTop: spacing.md, borderRadius: radius.md, padding: spacing.md, alignItems: 'center' },
  badgeText: { fontSize: 18, fontWeight: '800' },
  badgeSub: { fontSize: 13, color: colors.textMuted, marginTop: 4 },
  list: {
    marginTop: spacing.md,
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  listHeader: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.sm,
  },
  detRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: spacing.sm },
  swatch: { width: 12, height: 12, borderRadius: 3, backgroundColor: colors.danger },
  detLabel: { flex: 1, fontSize: 15, color: colors.text, fontWeight: '600' },
  detConf: { fontSize: 15, color: colors.textMuted, fontWeight: '700' },
  assess: {
    marginTop: spacing.md,
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderLeftWidth: 4,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  assessTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
  assessText: { fontSize: 14, color: colors.textMuted, marginTop: 4, lineHeight: 20 },
  guideHeader: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  bullet: { fontSize: 14, color: colors.text, lineHeight: 21, marginBottom: 2 },
});
