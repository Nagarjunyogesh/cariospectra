import React, { useState } from 'react';
import { View, Image, Text, StyleSheet } from 'react-native';
import Svg, { Rect, Text as SvgText, G } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../theme';

/**
 * Shows the analyzed image with YOLO bounding boxes drawn on top.
 * Boxes use normalized coords (0..1) scaled to the displayed image size.
 * If the image is missing/unreadable (e.g. an old scan whose temp file is gone),
 * a clean placeholder is shown instead of a blank area with floating boxes.
 */
export default function AnnotatedImage({ uri, result }) {
  const [width, setWidth] = useState(0);
  const [failed, setFailed] = useState(false);

  const aspect =
    result?.image_width && result?.image_height
      ? result.image_height / result.image_width
      : 0.75;
  const height = width * aspect;
  const detections = result?.detections || [];
  const showImage = uri && !failed;

  return (
    <View style={styles.wrap} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 &&
        (showImage ? (
          <>
            <Image
              source={{ uri }}
              style={{ width, height, borderRadius: radius.md }}
              resizeMode="cover"
              onError={() => setFailed(true)}
            />
            <Svg style={StyleSheet.absoluteFill} width={width} height={height}>
              {detections.map((d, i) => {
                const x = d.box_norm.x1 * width;
                const y = d.box_norm.y1 * height;
                const w = (d.box_norm.x2 - d.box_norm.x1) * width;
                const h = (d.box_norm.y2 - d.box_norm.y1) * height;
                const label = `${d.label} ${(d.confidence * 100).toFixed(0)}%`;
                const labelY = y > 18 ? y - 5 : y + h + 14;
                return (
                  <G key={i}>
                    <Rect
                      x={x}
                      y={y}
                      width={w}
                      height={h}
                      stroke={colors.danger}
                      strokeWidth={2.5}
                      fill={colors.danger}
                      fillOpacity={0.12}
                      rx={4}
                    />
                    <SvgText
                      x={x + 2}
                      y={labelY}
                      fill={colors.danger}
                      fontSize={13}
                      fontWeight="bold"
                      stroke="#fff"
                      strokeWidth={0.4}
                    >
                      {label}
                    </SvgText>
                  </G>
                );
              })}
            </Svg>
          </>
        ) : (
          <View style={[styles.placeholder, { width, height: Math.max(height, 150) }]}>
            <Ionicons name="image-outline" size={40} color={colors.textFaint} />
            <Text style={styles.placeholderText}>Image not available</Text>
          </View>
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', borderRadius: radius.md, overflow: 'hidden' },
  placeholder: {
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  placeholderText: { color: colors.textMuted, fontSize: 13, fontWeight: '600' },
});
