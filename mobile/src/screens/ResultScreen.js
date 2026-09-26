import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius, spacing } from '../theme';
import AnnotatedImage from '../components/AnnotatedImage';
import PrimaryButton from '../components/PrimaryButton';
import Disclaimer from '../components/Disclaimer';
import ScreenHeader from '../components/ScreenHeader';
import NearbyCare from '../components/NearbyCare';
import { useAuth } from '../auth/AuthContext';
import { getGuidance, LEVEL_COLORS, verdictTone } from '../report/guidance';
import { downloadReport, shareReport } from '../report/generateReport';
import { saveScan } from '../scans';

export default function ResultScreen({ image, result, onRetake, onBack, onAskAssistant }) {
  const { user, profile } = useAuth();
  const tone = verdictTone(result.verdict);
  const badgeColor =
    tone === 'danger' ? colors.danger : tone === 'warn' ? colors.warning : colors.success;
  const badgeBg =
    tone === 'danger' ? colors.dangerSoft : tone === 'warn' ? colors.warningSoft : colors.successSoft;
  const badgeIcon = tone === 'danger' ? '⚠️  ' : tone === 'warn' ? 'ℹ️  ' : '✅  ';

  const guidance = getGuidance(result);
  const levelColor = LEVEL_COLORS[guidance.level] || colors.primary;

  const [downloading, setDownloading] = useState(false);
  const savedRef = useRef(false);

  // Persist this scan (with a permanent image copy) to local history once.
  useEffect(() => {
    if (savedRef.current || !user) return;
    savedRef.current = true;
    saveScan(user.id, result, image).catch(() => {});
  }, [user, result, image]);

  const onDownload = async () => {
    try {
      setDownloading(true);
      const imageDataUri =
        image?.base64 && image?.mime ? `data:${image.mime};base64,${image.base64}` : null;
      const res = await downloadReport({ profile, result, imageDataUri });
      if (res.method === 'saved') {
        Alert.alert(
          'Report saved',
          `Saved “${res.fileName}” to your selected folder.`,
          [
            {
              text: 'Share',
              onPress: () =>
                shareReport(res.shareUri).catch((e) =>
                  Alert.alert('Share failed', e.message || 'Could not share the report.'),
                ),
            },
            { text: 'Done', style: 'cancel' },
          ],
        );
      }
    } catch (e) {
      Alert.alert('Report failed', e.message || 'Could not generate the report.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topBar}>
        <ScreenHeader title="Analysis Result" onBack={onBack} large={false} />
      </View>
      <ScrollView contentContainerStyle={styles.container}>
        <AnnotatedImage uri={image?.uri} result={result} />

        <View style={[styles.badge, { backgroundColor: badgeBg }]}>
          <Text style={[styles.badgeText, { color: badgeColor }]}>
            {badgeIcon}
            {result.verdict}
          </Text>
          <Text style={styles.badgeSub}>
            {result.count} region{result.count === 1 ? '' : 's'} found · {result.inference_ms} ms
            {result.auto_selected && result.image_type
              ? ` · ${result.image_type} → ${result.model}`
              : result.model
                ? ` · model: ${result.model}`
                : ''}
          </Text>
        </View>

        {result.model_type === 'generic-fallback' && (
          <View style={styles.warn}>
            <Text style={styles.warnText}>
              Demo mode: a generic model is loaded, so labels are not caries-specific.
              Install real caries weights on the backend for meaningful detections.
            </Text>
          </View>
        )}

        {result.detections.length > 0 && (
          <View style={styles.list}>
            <Text style={styles.listHeader}>Detections</Text>
            {result.detections.map((d, i) => (
              <View key={i} style={styles.row}>
                <View style={[styles.swatch, { backgroundColor: colors.danger }]} />
                <Text style={styles.rowLabel}>{d.label}</Text>
                <Text style={styles.rowConf}>{(d.confidence * 100).toFixed(1)}%</Text>
              </View>
            ))}
          </View>
        )}

        {/* Assessment + precautions + next steps */}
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
        {onAskAssistant && (
          <>
            <View style={{ height: spacing.sm }} />
            <PrimaryButton title="💬  Ask the assistant about this" variant="outline" onPress={onAskAssistant} />
          </>
        )}
        <View style={{ height: spacing.sm }} />
        <PrimaryButton title="Analyze another image" variant="outline" onPress={onRetake} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  topBar: {
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  container: { padding: spacing.lg, paddingBottom: spacing.xl },
  badge: {
    marginTop: spacing.md,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
  },
  badgeText: { fontSize: 18, fontWeight: '800' },
  badgeSub: { fontSize: 13, color: colors.textMuted, marginTop: 4 },
  warn: {
    marginTop: spacing.md,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  warnText: { fontSize: 12.5, color: colors.primaryDark, lineHeight: 18 },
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
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: spacing.sm },
  swatch: { width: 12, height: 12, borderRadius: 3 },
  rowLabel: { flex: 1, fontSize: 15, color: colors.text, fontWeight: '600' },
  rowConf: { fontSize: 15, color: colors.textMuted, fontWeight: '700' },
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
