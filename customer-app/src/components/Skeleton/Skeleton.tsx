/* eslint-disable react-native/no-inline-styles -- skeleton geometry is data-driven (sizes come from props / screen width) */
import React, { useEffect } from 'react';
import { Animated, DimensionValue, Easing, StyleProp, View, ViewStyle } from 'react-native';

import { CARD_BORDER } from '@/utils/modernTheme';

/** Placeholder grey, and the slightly lighter tone it pulses to. */
export const SKELETON_BASE = '#E3E8F1';

// One pulse drives every skeleton on screen so they breathe in sync. It only runs
// while at least one skeleton is mounted.
const pulse = new Animated.Value(0);
let mounted = 0;
let loop: Animated.CompositeAnimation | null = null;

function retain() {
  mounted += 1;
  if (mounted === 1) {
    loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 850,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 850,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
  }
}

function release() {
  mounted -= 1;
  if (mounted === 0) {
    loop?.stop();
    loop = null;
    pulse.setValue(0);
  }
}

const opacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 0.45] });

interface SkeletonProps {
  width?: DimensionValue;
  height?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}

/** A grey, softly pulsing block — the building piece of every loading placeholder. */
export function Skeleton({ width = '100%', height = 14, radius = 8, style }: SkeletonProps) {
  useEffect(() => {
    retain();
    return release;
  }, []);
  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        { width, height, borderRadius: radius, backgroundColor: SKELETON_BASE, opacity },
        style,
      ]}
    />
  );
}

/** White bordered card shell that skeleton content sits in (matches the real cards). */
export function SkeletonCard({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      style={[
        {
          backgroundColor: '#FFFFFF',
          borderRadius: 16,
          borderWidth: 1,
          borderColor: CARD_BORDER,
          overflow: 'hidden',
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
