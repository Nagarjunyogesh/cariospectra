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

export default function SignUpScreen({ onSwitchToSignIn }) {
  const { signUp } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError('');
    if (!isValidEmail(email)) return setError('Enter a valid email address.');
    if (password.length < 6) return setError('Password must be at least 6 characters.');
    if (password !== confirm) return setError('Passwords do not match.');
    try {
      setBusy(true);
      await signUp(email, password);
      // AuthProvider now has a user with an empty profile → app routes to
      // the profile setup screen automatically.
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
          <Text style={styles.subtitle}>Create your account</Text>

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
            placeholder="At least 6 characters"
            secureTextEntry
          />
          <FormField
            label="Confirm password"
            value={confirm}
            onChangeText={setConfirm}
            placeholder="Re-enter password"
            secureTextEntry
          />
          {!!error && <Text style={styles.error}>{error}</Text>}

          <View style={{ height: spacing.sm }} />
          <PrimaryButton title="Sign up" onPress={submit} loading={busy} />

          <Pressable onPress={onSwitchToSignIn} style={styles.switch}>
            <Text style={styles.switchText}>
              Already have an account? <Text style={styles.link}>Sign in</Text>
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
