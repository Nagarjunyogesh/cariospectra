import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../theme';
import MessageText from '../components/MessageText';
import { useAuth } from '../auth/AuthContext';
import { sendChat } from '../api';
import { loadNearbyForChat } from '../nearby/loadForChat';
import {
  getChatMessages,
  addChatMessage,
  clearChatMessages,
  getScans,
} from '../db/database';

const SUGGESTIONS = [
  'What do my recent results mean?',
  'Which clinic near me should I visit?',
  'Should I see a dentist?',
];

export default function ChatScreen({ onBack, seedMessage }) {
  const { user, profile } = useAuth();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const messagesRef = useRef([]);
  const busyRef = useRef(false);
  const nearbyRef = useRef(null);
  const nearbyTriedRef = useRef(false);
  const scrollRef = useRef(null);

  const ensureNearby = async (scanRows) => {
    if (nearbyTriedRef.current) return nearbyRef.current;
    nearbyTriedRef.current = true;
    try {
      nearbyRef.current = await loadNearbyForChat(scanRows, profile);
    } catch {
      nearbyRef.current = null;
    }
    return nearbyRef.current;
  };

  const setBoth = (list) => {
    messagesRef.current = list;
    setMessages(list);
  };

  const send = async (text) => {
    const q = (text ?? '').trim();
    if (!q || busyRef.current || !user) return;
    const next = [...messagesRef.current, { role: 'user', content: q }];
    setBoth(next);
    setInput('');
    busyRef.current = true;
    setBusy(true);
    addChatMessage(user.id, 'user', q).catch(() => {});
    try {
      const scanRows = await getScans(user.id);
      const scans = scanRows.map((s) => ({
        created_at: s.created_at,
        verdict: s.verdict,
        count: s.count,
        model: s.model,
      }));
      const nearby = await ensureNearby(scanRows);
      const reply = await sendChat(
        next.map((m) => ({ role: m.role, content: m.content })),
        profile,
        scans,
        nearby,
      );
      setBoth([...messagesRef.current, { role: 'assistant', content: reply }]);
      addChatMessage(user.id, 'assistant', reply).catch(() => {});
    } catch (e) {
      setBoth([
        ...messagesRef.current,
        { role: 'assistant', content: `⚠️ ${e.message}`, error: true },
      ]);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  // Load history, then auto-send a seed question if we came from a result.
  useEffect(() => {
    if (!user) return;
    (async () => {
      const hist = await getChatMessages(user.id);
      setBoth(hist);
      if (seedMessage) send(seedMessage);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const newChat = async () => {
    if (user) await clearChatMessages(user.id);
    setBoth([]);
  };

  const empty = messages.length === 0 && !busy;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={onBack} hitSlop={10} style={styles.headerBtn}>
          <Ionicons name="chevron-back" size={26} color={colors.primary} />
        </Pressable>
        <View style={styles.titleWrap}>
          <Ionicons name="chatbubble-ellipses" size={18} color={colors.primary} />
          <Text style={styles.title}>Assistant</Text>
        </View>
        <Pressable onPress={newChat} hitSlop={10} style={[styles.headerBtn, { alignItems: 'flex-end' }]}>
          <Ionicons name="create-outline" size={22} color={colors.primary} />
        </Pressable>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.messages}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
          keyboardShouldPersistTaps="handled"
        >
          {empty && (
            <View style={styles.intro}>
              <Text style={styles.introEmoji}>🦷💬</Text>
              <Text style={styles.introTitle}>Ask about your dental screening</Text>
              <Text style={styles.introText}>
                I can explain your results and give general oral-health tips. I&apos;m not a
                dentist — always confirm with a professional.
              </Text>
              {SUGGESTIONS.map((s) => (
                <Pressable key={s} style={styles.suggestion} onPress={() => send(s)}>
                  <Text style={styles.suggestionText}>{s}</Text>
                </Pressable>
              ))}
            </View>
          )}

          {messages.map((m, i) => (
            <View
              key={i}
              style={[
                styles.bubble,
                m.role === 'user' ? styles.userBubble : styles.botBubble,
                m.error && styles.errorBubble,
              ]}
            >
              <MessageText
                content={m.content}
                color={m.role === 'user' ? '#fff' : m.error ? colors.danger : colors.text}
              />
            </View>
          ))}

          {busy && (
            <View style={[styles.bubble, styles.botBubble, styles.typing]}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={styles.typingText}>Thinking…</Text>
            </View>
          )}
        </ScrollView>

        <View style={styles.inputBar}>
          <TextInput
            style={styles.input}
            value={input}
            onChangeText={setInput}
            placeholder="Ask a question…"
            placeholderTextColor={colors.textMuted}
            multiline
            onSubmitEditing={() => send(input)}
          />
          <Pressable
            onPress={() => send(input)}
            disabled={busy || !input.trim()}
            style={[styles.sendBtn, (busy || !input.trim()) && { opacity: 0.5 }]}
          >
            <Ionicons name="arrow-up" size={22} color="#fff" />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  headerBtn: { width: 40, justifyContent: 'center' },
  titleWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  title: { fontSize: 17, fontWeight: '800', color: colors.text },
  messages: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    gap: spacing.sm,
    flexGrow: 1,
  },
  intro: { alignItems: 'center', paddingVertical: spacing.xl, gap: spacing.sm },
  introEmoji: { fontSize: 34 },
  introTitle: { fontSize: 18, fontWeight: '800', color: colors.text, textAlign: 'center' },
  introText: {
    fontSize: 13.5,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: spacing.sm,
  },
  suggestion: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginTop: 6,
  },
  suggestionText: { color: colors.primaryDark, fontSize: 14, fontWeight: '600' },
  bubble: {
    maxWidth: '85%',
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  userBubble: { alignSelf: 'flex-end', backgroundColor: colors.primary },
  botBubble: {
    alignSelf: 'flex-start',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  errorBubble: { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
  userText: { color: '#fff', fontSize: 15, lineHeight: 21 },
  botText: { color: colors.text, fontSize: 15, lineHeight: 21 },
  typing: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  typingText: { color: colors.textMuted, fontSize: 14 },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    padding: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.bg,
  },
  input: {
    flex: 1,
    maxHeight: 120,
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.lg,
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === 'ios' ? 12 : 8,
    fontSize: 15,
    color: colors.text,
  },
  sendBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendText: { color: '#fff', fontSize: 18, fontWeight: '700' },
});
