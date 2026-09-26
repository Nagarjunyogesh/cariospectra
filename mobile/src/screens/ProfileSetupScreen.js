import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing } from '../theme';
import { useAuth } from '../auth/AuthContext';
import { isValidDob } from '../utils';
import {
  SEX_OPTIONS,
  SYMPTOM_OPTIONS,
  BRUSHING_OPTIONS,
  YES_NO_OPTIONS,
  LAST_VISIT_OPTIONS,
} from '../constants';
import FormField from '../components/FormField';
import OptionGroup from '../components/OptionGroup';
import PrimaryButton from '../components/PrimaryButton';

export default function ProfileSetupScreen({ mode = 'setup', onDone, onCancel }) {
  const { profile, saveProfile } = useAuth();

  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [dob, setDob] = useState(profile?.dob || '');
  const [sex, setSex] = useState(profile?.sex || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [symptoms, setSymptoms] = useState(
    profile?.symptoms ? profile.symptoms.split(', ').filter(Boolean) : [],
  );
  const [brushing, setBrushing] = useState(profile?.brushing || '');
  const [tobacco, setTobacco] = useState(profile?.tobacco || '');
  const [sugar, setSugar] = useState(profile?.sugar || '');
  const [lastVisit, setLastVisit] = useState(profile?.last_visit || '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError('');
    if (!fullName.trim()) return setError('Please enter the full name.');
    if (!isValidDob(dob)) return setError('Enter date of birth as YYYY-MM-DD.');
    if (!sex) return setError('Please select sex.');
    try {
      setBusy(true);
      await saveProfile({
        full_name: fullName.trim(),
        dob,
        sex,
        phone: phone.trim(),
        symptoms: symptoms.join(', '),
        brushing,
        tobacco,
        sugar,
        last_visit: lastVisit,
      });
      onDone && onDone();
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
          <Text style={styles.title}>
            {mode === 'setup' ? 'Patient details' : 'Edit patient details'}
          </Text>
          <Text style={styles.subtitle}>
            Used to personalize your screening report. You can edit this later.
          </Text>

          <Text style={styles.section}>Identity</Text>
          <FormField label="Full name" value={fullName} onChangeText={setFullName} placeholder="e.g. Priya Sharma" />
          <FormField
            label="Date of birth"
            value={dob}
            onChangeText={setDob}
            placeholder="YYYY-MM-DD"
            keyboardType="numbers-and-punctuation"
          />
          <OptionGroup label="Sex" options={SEX_OPTIONS} value={sex} onChange={setSex} />
          <FormField
            label="Phone"
            value={phone}
            onChangeText={setPhone}
            placeholder="Contact number"
            keyboardType="phone-pad"
            optional
          />

          <Text style={styles.section}>Dental profile</Text>
          <OptionGroup
            label="Main symptoms"
            options={SYMPTOM_OPTIONS}
            value={symptoms}
            onChange={setSymptoms}
            multi
            optional
          />
          <OptionGroup label="Brushing frequency" options={BRUSHING_OPTIONS} value={brushing} onChange={setBrushing} optional />
          <OptionGroup label="Tobacco use" options={YES_NO_OPTIONS} value={tobacco} onChange={setTobacco} optional />
          <OptionGroup label="Frequent sugary food/drinks" options={YES_NO_OPTIONS} value={sugar} onChange={setSugar} optional />
          <OptionGroup label="Last dental visit" options={LAST_VISIT_OPTIONS} value={lastVisit} onChange={setLastVisit} optional />

          {!!error && <Text style={styles.error}>{error}</Text>}

          <View style={{ height: spacing.sm }} />
          <PrimaryButton
            title={mode === 'setup' ? 'Save & continue' : 'Save changes'}
            onPress={submit}
            loading={busy}
          />
          {mode === 'edit' && (
            <Pressable onPress={onCancel} style={styles.cancel}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: spacing.lg, paddingBottom: spacing.xl },
  title: { fontSize: 24, fontWeight: '800', color: colors.text },
  subtitle: { fontSize: 14, color: colors.textMuted, marginTop: 4, marginBottom: spacing.md },
  section: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  error: { color: colors.danger, fontSize: 13, marginTop: spacing.sm },
  cancel: { marginTop: spacing.md, alignItems: 'center' },
  cancelText: { color: colors.textMuted, fontSize: 15, fontWeight: '600' },
});
