import React from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing, shadow } from '../theme';
import Card from '../components/Card';
import Disclaimer from '../components/Disclaimer';

function ActionCard({ icon, title, subtitle, onPress }) {
  return (
    <Card onPress={onPress} style={styles.action}>
      <View style={styles.iconWrap}>
        <Ionicons name={icon} size={23} color={colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.actionTitle}>{title}</Text>
        <Text style={styles.actionSub}>{subtitle}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.textFaint} />
    </Card>
  );
}

export default function HomeScreen({
  onCamera,
  onGallery,
  onXray,
  patientName,
  onOpenProfile,
  onOpenChat,
}) {
  const firstName = patientName ? patientName.trim().split(' ')[0] : null;
  const initial = (patientName || 'P').trim().charAt(0).toUpperCase();

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.hello}>{firstName ? `Hi, ${firstName}` : 'Welcome'}</Text>
            <Text style={styles.tagline}>Let&apos;s check your dental health</Text>
          </View>
          <Pressable onPress={onOpenProfile} hitSlop={8} style={styles.avatar}>
            <Text style={styles.avatarText}>{initial}</Text>
          </Pressable>
        </View>

        <Pressable onPress={onOpenChat} style={styles.assistant}>
          <View style={styles.assistantIcon}>
            <Ionicons name="chatbubble-ellipses" size={24} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.assistantTitle}>Ask the Assistant</Text>
            <Text style={styles.assistantSub}>Your results & oral-health questions, answered</Text>
          </View>
          <Ionicons name="arrow-forward" size={20} color="#fff" />
        </Pressable>

        <Text style={styles.section}>New screening</Text>
        <ActionCard
          icon="camera"
          title="Live Scan"
          subtitle="Capture teeth with the camera"
          onPress={onCamera}
        />
        <ActionCard
          icon="images"
          title="Photo Library"
          subtitle="Pick an existing tooth photo"
          onPress={onGallery}
        />
        <ActionCard
          icon="scan"
          title="Import X-ray"
          subtitle="Analyze a dental X-ray image"
          onPress={onXray}
        />

        <View style={{ height: spacing.lg }} />
        <Disclaimer />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: spacing.lg, paddingBottom: spacing.xl },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  hello: { fontSize: 28, fontWeight: '800', color: colors.text, letterSpacing: -0.3 },
  tagline: { fontSize: 14, color: colors.textMuted, marginTop: 2 },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.card,
  },
  avatarText: { fontSize: 19, fontWeight: '800', color: '#fff' },
  assistant: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.lg,
    ...shadow.raised,
    shadowColor: colors.primary,
  },
  assistantIcon: {
    width: 46,
    height: 46,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  assistantTitle: { fontSize: 17, fontWeight: '800', color: '#fff' },
  assistantSub: { fontSize: 12.5, color: 'rgba(255,255,255,0.88)', marginTop: 2 },
  section: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: spacing.md,
    marginLeft: 4,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  actionSub: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
});
