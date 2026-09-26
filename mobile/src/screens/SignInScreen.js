import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing } from '../theme';
import { useAuth } from '../auth/AuthContext';
import { isValidEmail } from '../utils';
import FormField from '../components/FormField';
import PrimaryButton from '../components/PrimaryButton';
import BrandLogo from '../components/BrandLogo';

export default function SignInScreen({ onSwitchToSignUp }) {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError('');
    if (!isValidEmail(email)) return setError('Enter a valid email address.');
    if (!password) return setError('Enter your password.');
    try {
      setBusy(true);
      await signIn(email, password);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <BrandLogo width={300} />
          <Text style={styles.subtitle}>Sign in to continue</Text>

          <View style={{ height: spacing.lg }} />
          <FormField
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
          />
          <FormField
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="Your password"
            secureTextEntry
          />
          {!!error && <Text style={styles.error}>{error}</Text>}

          <View style={{ height: spacing.sm }} />
          <PrimaryButton title="Sign in" onPress={submit} loading={busy} />

          <Pressable onPress={onSwitchToSignUp} style={styles.switch}>
            <Text style={styles.switchText}>
              Don&apos;t have an account? <Text style={styles.link}>Sign up</Text>
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: spacing.lg, paddingTop: spacing.xl, flexGrow: 1, justifyContent: 'center' },
  subtitle: { fontSize: 15, color: colors.textMuted, textAlign: 'center', marginTop: spacing.md },
  error: { color: colors.danger, fontSize: 13, marginBottom: spacing.sm },
  switch: { marginTop: spacing.lg, alignItems: 'center' },
  switchText: { fontSize: 14, color: colors.textMuted },
  link: { color: colors.primary, fontWeight: '700' },
});
