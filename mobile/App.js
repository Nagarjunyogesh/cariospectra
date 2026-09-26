import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as ImagePicker from 'expo-image-picker';

import { AuthProvider, useAuth, isProfileComplete } from './src/auth/AuthContext';
import SignInScreen from './src/screens/SignInScreen';
import SignUpScreen from './src/screens/SignUpScreen';
import ProfileSetupScreen from './src/screens/ProfileSetupScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import HomeScreen from './src/screens/HomeScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import ScanDetailScreen from './src/screens/ScanDetailScreen';
import CameraScreen from './src/screens/CameraScreen';
import ResultScreen from './src/screens/ResultScreen';
import ChatScreen from './src/screens/ChatScreen';
import TabBar from './src/components/TabBar';
import BrandLogo from './src/components/BrandLogo';
import { detectCaries } from './src/api';
import { colors, spacing } from './src/theme';

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <Root />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

/** Splash → auth → profile setup → main app. */
function Root() {
  const { user, profile, initializing } = useAuth();
  const [authMode, setAuthMode] = useState('signin');

  if (initializing) {
    return (
      <SafeAreaView style={styles.splash}>
        <StatusBar style="light" />
        <BrandLogo width={320} />
        <ActivityIndicator color={colors.accent} style={{ marginTop: spacing.lg }} />
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <>
        <StatusBar style="dark" />
        {authMode === 'signin' ? (
          <SignInScreen onSwitchToSignUp={() => setAuthMode('signup')} />
        ) : (
          <SignUpScreen onSwitchToSignIn={() => setAuthMode('signin')} />
        )}
      </>
    );
  }

  if (!isProfileComplete(profile)) {
    return (
      <>
        <StatusBar style="dark" />
        <ProfileSetupScreen mode="setup" />
      </>
    );
  }

  return <MainApp />;
}

/** Tabbed app (Home · History · Profile) with full-screen flows layered on top. */
function MainApp() {
  const { profile } = useAuth();
  const [tab, setTab] = useState('home');
  const [overlay, setOverlay] = useState(null); // {type, ...} | null
  const [currentImage, setCurrentImage] = useState(null);
  const [result, setResult] = useState(null);
  const [chatSeed, setChatSeed] = useState(null);

  const closeOverlay = () => setOverlay(null);
  const openChat = (seed = null) => {
    setChatSeed(seed);
    setOverlay({ type: 'chat' });
  };

  const runDetection = useCallback(async (image) => {
    setCurrentImage(image);
    setOverlay({ type: 'loading' });
    try {
      const res = await detectCaries(image.uri, 'auto');
      setResult(res);
      setOverlay({ type: 'result' });
    } catch (e) {
      setOverlay(null);
      Alert.alert(
        'Analysis failed',
        `${e.message}\n\nCheck that the backend is running and that the API URL in src/config.js points to your computer.`,
      );
    }
  }, []);

  const pickImage = useCallback(async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85,
      base64: true,
    });
    if (!res.canceled) {
      const a = res.assets[0];
      runDetection({ uri: a.uri, base64: a.base64, mime: a.mimeType || 'image/jpeg' });
    }
  }, [runDetection]);

  // ---- Full-screen flows ------------------------------------------------- //
  if (overlay?.type === 'camera') {
    return (
      <>
        <StatusBar style="light" />
        <CameraScreen onCapture={runDetection} onCancel={closeOverlay} />
      </>
    );
  }

  if (overlay?.type === 'loading') {
    return (
      <SafeAreaView style={styles.center}>
        <StatusBar style="dark" />
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Analyzing image…</Text>
        <Text style={styles.loadingSub}>Detecting image type and running caries model</Text>
      </SafeAreaView>
    );
  }

  if (overlay?.type === 'result' && result) {
    return (
      <>
        <StatusBar style="dark" />
        <ResultScreen
          image={currentImage}
          result={result}
          onRetake={pickImage}
          onBack={closeOverlay}
          onAskAssistant={() =>
            openChat(
              'Explain my latest screening result and which nearby clinic is the best match for me.',
            )
          }
        />
      </>
    );
  }

  if (overlay?.type === 'scanDetail') {
    return (
      <>
        <StatusBar style="dark" />
        <ScanDetailScreen scan={overlay.scan} onBack={closeOverlay} onDeleted={closeOverlay} />
      </>
    );
  }

  if (overlay?.type === 'chat') {
    return (
      <>
        <StatusBar style="dark" />
        <ChatScreen onBack={closeOverlay} seedMessage={chatSeed} />
      </>
    );
  }

  if (overlay?.type === 'editProfile') {
    return (
      <>
        <StatusBar style="dark" />
        <ProfileSetupScreen mode="edit" onDone={closeOverlay} onCancel={closeOverlay} />
      </>
    );
  }

  // ---- Tabbed content ---------------------------------------------------- //
  return (
    <View style={styles.appRoot}>
      <StatusBar style="dark" />
      <View style={{ flex: 1 }}>
        {tab === 'home' && (
          <HomeScreen
            onCamera={() => setOverlay({ type: 'camera' })}
            onGallery={pickImage}
            onXray={pickImage}
            patientName={profile?.full_name}
            onOpenProfile={() => setTab('profile')}
            onOpenChat={() => openChat(null)}
          />
        )}
        {tab === 'history' && (
          <HistoryScreen onOpen={(scan) => setOverlay({ type: 'scanDetail', scan })} />
        )}
        {tab === 'profile' && <ProfileScreen onEdit={() => setOverlay({ type: 'editProfile' })} />}
      </View>
      <TabBar active={tab} onChange={setTab} />
    </View>
  );
}

const styles = StyleSheet.create({
  appRoot: { flex: 1, backgroundColor: colors.bg },
  center: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  splash: {
    flex: 1,
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: { fontSize: 18, fontWeight: '700', color: colors.text, marginTop: spacing.md },
  loadingSub: { fontSize: 13, color: colors.textMuted },
});
