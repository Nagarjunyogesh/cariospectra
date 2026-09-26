import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Image, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../theme';
import { verdictTone } from '../report/guidance';
import { useAuth } from '../auth/AuthContext';
import { getScans } from '../db/database';
import { formatDateTime } from '../utils';
import ScreenHeader from '../components/ScreenHeader';
import Card from '../components/Card';

function ScanRow({ scan, onPress }) {
  const tone = verdictTone(scan.verdict);
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = scan.image_uri && !imgFailed;
  const badgeBg =
    tone === 'danger' ? colors.dangerSoft : tone === 'warn' ? colors.warningSoft : colors.successSoft;
  const badgeFg = tone === 'danger' ? colors.danger : tone === 'warn' ? colors.warning : colors.success;
  const badgeIcon =
    tone === 'danger' ? 'alert-circle' : tone === 'warn' ? 'information-circle' : 'checkmark-circle';
  return (
    <Card onPress={onPress} padded={false} style={styles.row}>
      {showImage ? (
        <Image
          source={{ uri: scan.image_uri }}
          style={styles.thumb}
          onError={() => setImgFailed(true)}
        />
      ) : (
        <View style={[styles.thumb, styles.thumbPlaceholder]}>
          <Ionicons name="image-outline" size={22} color={colors.textFaint} />
        </View>
      )}
      <View style={styles.rowMid}>
        <View style={[styles.badge, { backgroundColor: badgeBg }]}>
          <Ionicons name={badgeIcon} size={13} color={badgeFg} />
          <Text style={[styles.badgeText, { color: badgeFg }]}>
            {scan.verdict}
          </Text>
        </View>
        <Text style={styles.meta}>{formatDateTime(new Date(scan.created_at))}</Text>
        <Text style={styles.sub}>
          {scan.count} region{scan.count === 1 ? '' : 's'} · {scan.model || 'model'}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.textFaint} />
    </Card>
  );
}

export default function HistoryScreen({ onOpen }) {
  const { user } = useAuth();
  const [scans, setScans] = useState(null);

  const load = useCallback(async () => {
    if (!user) return;
    setScans(await getScans(user.id));
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title="History" subtitle="Your past screenings & reports" />
      {scans === null ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : scans.length === 0 ? (
        <View style={styles.center}>
          <Ionicons name="time-outline" size={54} color={colors.textFaint} />
          <Text style={styles.emptyTitle}>No screenings yet</Text>
          <Text style={styles.emptyText}>
            Your scans will appear here so you can review results and download reports.
          </Text>
        </View>
      ) : (
        <FlatList
          data={scans}
          keyExtractor={(s) => String(s.id)}
          renderItem={({ item }) => <ScanRow scan={item} onPress={() => onOpen(item)} />}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.sm },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: colors.text, marginTop: spacing.sm },
  emptyText: { fontSize: 14, color: colors.textMuted, textAlign: 'center', lineHeight: 20 },
  list: { padding: spacing.lg, gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', padding: spacing.sm, gap: spacing.md },
  thumb: { width: 60, height: 60, borderRadius: radius.md, backgroundColor: colors.primarySoft },
  thumbPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  rowMid: { flex: 1, gap: 3 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeText: { fontSize: 12, fontWeight: '700' },
  meta: { fontSize: 13, color: colors.text, fontWeight: '600' },
  sub: { fontSize: 12, color: colors.textMuted },
});
