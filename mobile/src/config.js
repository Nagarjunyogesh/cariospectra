// Backend API address — baked in at build time for APKs.
//
// For Expo Go / local: set mobile/.env → EXPO_PUBLIC_API_BASE_URL=...
// For EAS APK builds: set the same key under build.*.env in eas.json
//   (.env is gitignored and is NOT uploaded to EAS cloud builds)
//
// Prefer https (ngrok). Plain http only works if android.usesCleartextTraffic
// is true in app.json (enabled for local LAN testing).
//
const fromEnv = process.env.EXPO_PUBLIC_API_BASE_URL;

if (!fromEnv) {
  console.warn(
    '[CarioSpectra] EXPO_PUBLIC_API_BASE_URL is unset — using LAN fallback. ' +
      'Set it in .env (dev) or eas.json env (APK builds).',
  );
}

export const API_BASE_URL = (fromEnv || 'http://192.168.0.102:8000').replace(/\/$/, '');
