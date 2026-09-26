import React, { useRef, useState } from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { colors, spacing, radius } from '../theme';
import PrimaryButton from '../components/PrimaryButton';

export default function CameraScreen({ onCapture, onCancel }) {
  const cameraRef = useRef(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [busy, setBusy] = useState(false);
  const [facing, setFacing] = useState('back');

  if (!permission) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Text style={styles.permTitle}>Camera access needed</Text>
        <Text style={styles.permText}>
          CarioSpectra uses the camera to capture teeth for caries screening.
        </Text>
        <View style={{ height: spacing.lg }} />
        <PrimaryButton title="Grant camera permission" onPress={requestPermission} />
        <View style={{ height: spacing.sm }} />
        <PrimaryButton title="Back" variant="outline" onPress={onCancel} />
      </View>
    );
  }

  const takePicture = async () => {
    if (!cameraRef.current || busy) return;
    try {
      setBusy(true);
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.7, base64: true });
      onCapture({ uri: photo.uri, base64: photo.base64, mime: 'image/jpeg' });
    } catch (e) {
      setBusy(false);
    }
  };

  return (
    <View style={styles.fill}>
      <CameraView ref={cameraRef} style={styles.fill} facing={facing} />

      {/* Framing guide */}
      <View pointerEvents="none" style={styles.overlay}>
        <View style={styles.frame} />
        <Text style={styles.hint}>Center the tooth in the frame</Text>
      </View>

      {/* Controls */}
      <View style={styles.controls}>
        <Pressable onPress={onCancel} style={styles.smallBtn}>
          <Text style={styles.smallBtnText}>Cancel</Text>
        </Pressable>

        <Pressable onPress={takePicture} style={styles.shutter}>
          {busy ? <ActivityIndicator color={colors.primary} /> : <View style={styles.shutterInner} />}
        </Pressable>

        <Pressable
          onPress={() => setFacing((f) => (f === 'back' ? 'front' : 'back'))}
          style={styles.smallBtn}
        >
          <Text style={styles.smallBtnText}>Flip</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: '#000' },
  center: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  permTitle: { fontSize: 20, fontWeight: '700', color: colors.text, marginBottom: spacing.sm },
  permText: { fontSize: 14, color: colors.textMuted, textAlign: 'center', lineHeight: 20 },
  overlay: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  frame: {
    width: '70%',
    aspectRatio: 1,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.85)',
    borderRadius: radius.lg,
  },
  hint: {
    color: '#fff',
    marginTop: spacing.md,
    fontSize: 13,
    backgroundColor: 'rgba(0,0,0,0.4)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  controls: {
    position: 'absolute',
    bottom: 40,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  shutter: {
    width: 74,
    height: 74,
    borderRadius: 37,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderWidth: 4,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#fff' },
  smallBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  smallBtnText: { color: '#fff', fontSize: 14, fontWeight: '600' },
});
