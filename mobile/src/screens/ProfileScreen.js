import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../theme';
import { useAuth } from '../auth/AuthContext';
import { computeAge } from '../utils';
import ScreenHeader from '../components/ScreenHeader';
import Card from '../components/Card';

function Row({ icon, label, value }) {
  if (!value) return null;
  return (
    <View style={styles.row}>
      <Ionicons name={icon} size={18} color={colors.textFaint} style={{ width: 24 }} />
      <Text style={styles.k}>{label}</Text>
      <Text style={styles.v}>{value}</Text>
    </View>
  );
}

export default function ProfileScreen({ onEdit }) {
  const { user, profile, signOut } = useAuth();
  const age = computeAge(profile?.dob);
  const initial = (profile?.full_name || 'P').trim().charAt(0).toUpperCase();

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title="Profile" />
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <Card style={styles.idCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{profile?.full_name || 'Patient'}</Text>
            <Text style={styles.email}>{user?.email}</Text>
          </View>
          <Pressable onPress={onEdit} hitSlop={8} style={styles.editBtn}>
            <Ionicons name="create-outline" size={20} color={colors.primary} />
          </Pressable>
        </Card>

        <Text style={styles.section}>Patient details</Text>
        <Card padded={false} style={styles.detailsCard}>
          <Row icon="calendar-outline" label="Date of birth" value={profile?.dob} />
          <Row icon="hourglass-outline" label="Age" value={age != null ? `${age} yrs` : null} />
          <Row icon="male-female-outline" label="Sex" value={profile?.sex} />
          <Row icon="call-outline" label="Phone" value={profile?.phone} />
          <Row icon="medkit-outline" label="Symptoms" value={profile?.symptoms} />
          <Row icon="brush-outline" label="Brushing" value={profile?.brushing} />
          <Row icon="flame-outline" label="Tobacco" value={profile?.tobacco} />
          <Row icon="fast-food-outline" label="Sugary intake" value={profile?.sugar} />
          <Row icon="time-outline" label="Last visit" value={profile?.last_visit} />
        </Card>

        <View style={{ height: spacing.lg }} />
        <Pressable onPress={onEdit} style={styles.editRow}>
          <Ionicons name="create-outline" size={20} color={colors.primary} />
          <Text style={styles.editText}>Edit patient details</Text>
        </Pressable>
        <Pressable onPress={signOut} style={styles.signOut}>
          <Ionicons name="log-out-outline" size={20} color={colors.danger} />
          <Text style={styles.signOutText}>Sign out</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: spacing.lg, paddingBottom: spacing.xl },
  idCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 24, fontWeight: '800', color: '#fff' },
  name: { fontSize: 20, fontWeight: '800', color: colors.text },
  email: { fontSize: 14, color: colors.textMuted, marginTop: 2 },
  editBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    marginLeft: 4,
  },
  detailsCard: { paddingHorizontal: spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    gap: spacing.sm,
  },
  k: { fontSize: 14, color: colors.textMuted, flex: 1 },
  v: { fontSize: 14, color: colors.text, fontWeight: '600', flexShrink: 1, textAlign: 'right' },
  editRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  editText: { color: colors.primary, fontSize: 15, fontWeight: '700' },
  signOut: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    marginTop: spacing.sm,
  },
  signOutText: { color: colors.danger, fontSize: 15, fontWeight: '700' },
});
