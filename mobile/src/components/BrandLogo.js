import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { radius } from '../theme';

const LOGO_ASPECT = 682 / 1024;

/** Full lockup (auth / splash) or square mark (compact headers). */
export default function BrandLogo({ variant = 'full', width }) {
  if (variant === 'mark') {
    const size = width || 72;
    return (
      <Image
        source={require('../../assets/icon.png')}
        style={{ width: size, height: size, borderRadius: size * 0.22 }}
        accessibilityLabel="CarioSpectra"
      />
    );
  }

  const w = width || 280;
  return (
    <View style={[styles.fullWrap, { width: w }]}>
      <Image
        source={require('../../assets/logo.png')}
        style={{ width: w, height: w * LOGO_ASPECT }}
        resizeMode="contain"
        accessibilityLabel="CarioSpectra — Intelligent dental caries detection"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fullWrap: {
    backgroundColor: '#000',
    borderRadius: radius.lg,
    overflow: 'hidden',
    alignSelf: 'center',
  },
});
