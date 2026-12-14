import React, { ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, StatusBar, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FontWeight } from '@/utils/Theme';

/** Per-app copy — the only thing that differs between the customer and provider splash. */
const TITLE = 'Saral Business';
const TAGLINE = 'Grow your business with Saral';
const FOOTER = 'Business Partner App';

/** The splash never disappears faster than this, even when the session restores instantly. */
const MIN_VISIBLE_MS = 2000;
const FADE_OUT_MS = 380;
/** Matches the native launch screen's logo size so the hand-off is seamless. */
const LOGO = 120;

const GRADIENT = ['#0B1A4A', '#0F2E8C', '#2457E6'];

const LOGO_IMG = require('../../../assets/brand/logo-mark.png');

function useEntrance(delay: number, duration = 650) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, {
      toValue: 1,
      delay,
      duration,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [v, delay, duration]);
  return {
    opacity: v,
    transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
  };
}

/** Expanding, fading ring behind the logo — a soft "radar" pulse. */
function PulseRing({ delay }: { delay: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(v, {
          toValue: 1,
          duration: 2400,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v, delay]);
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.ring,
        {
          opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.4, 0] }),
          transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 2.5] }) }],
        },
      ]}
    />
  );
}

function Dot({ delay }: { delay: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(v, { toValue: 1, duration: 380, useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: 380, useNativeDriver: true }),
        Animated.delay(480 - delay),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v, delay]);
  return (
    <Animated.View
      style={[
        styles.dot,
        {
          opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }),
          transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.35] }) }],
        },
      ]}
    />
  );
}

function SplashArt() {
  const insets = useSafeAreaInsets();
  const title = useEntrance(250);
  const tagline = useEntrance(520);
  const footer = useEntrance(800, 800);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor={GRADIENT[0]} />

      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="splashBg" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={GRADIENT[0]} />
            <Stop offset="0.55" stopColor={GRADIENT[1]} />
            <Stop offset="1" stopColor={GRADIENT[2]} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#splashBg)" />
        {/* Soft decorative glows */}
        <Circle cx="105%" cy="8%" r="190" fill="#5B8CFF" opacity={0.16} />
        <Circle cx="-12%" cy="92%" r="170" fill="#FFFFFF" opacity={0.05} />
        <Circle cx="92%" cy="86%" r="90" fill="#5B8CFF" opacity={0.1} />
      </Svg>

      {/* The logo sits dead-centre, exactly where the native launch screen draws it. */}
      <View style={styles.logoSlot}>
        <PulseRing delay={0} />
        <PulseRing delay={1200} />
        <Image source={LOGO_IMG} style={styles.logo} resizeMode="contain" />

        <View style={styles.textBlock} pointerEvents="none">
          <Animated.Text style={[styles.title, title]}>{TITLE}</Animated.Text>
          <Animated.Text style={[styles.tagline, tagline]}>{TAGLINE}</Animated.Text>
        </View>
      </View>

      <View style={[styles.bottom, { paddingBottom: insets.bottom + 36 }]}>
        <View style={styles.dots}>
          <Dot delay={0} />
          <Dot delay={160} />
          <Dot delay={320} />
        </View>
        <Animated.View style={footer}>
          <Text style={styles.footer}>{FOOTER}</Text>
        </Animated.View>
      </View>
    </View>
  );
}

interface AppSplashProps {
  /** Session restored — the app can render. */
  ready: boolean;
  children: ReactNode;
}

/**
 * Branded launch screen. Covers the app until the session has been restored
 * (and for at least MIN_VISIBLE_MS so it never just flashes), then fades out
 * over the real UI — so the first thing people see is never a bare onboarding
 * or login screen popping in.
 */
export function AppSplash({ ready, children }: AppSplashProps) {
  const [minElapsed, setMinElapsed] = useState(false);
  const [gone, setGone] = useState(false);
  const fade = useRef(new Animated.Value(1)).current;
  const go = ready && minElapsed;

  useEffect(() => {
    const t = setTimeout(() => setMinElapsed(true), MIN_VISIBLE_MS);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!go) {
      return;
    }
    Animated.timing(fade, {
      toValue: 0,
      duration: FADE_OUT_MS,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start(() => setGone(true));
  }, [go, fade]);

  return (
    <View style={styles.flex}>
      {go ? children : null}
      {!gone && (
        <Animated.View
          style={[StyleSheet.absoluteFill, { opacity: fade }]}
          pointerEvents={go ? 'none' : 'auto'}
        >
          <SplashArt />
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  root: { flex: 1, backgroundColor: GRADIENT[0] },
  logoSlot: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: LOGO,
    height: LOGO,
    shadowColor: '#000814',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 22,
  },
  ring: {
    position: 'absolute',
    width: LOGO,
    height: LOGO,
    borderRadius: 34,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  textBlock: {
    position: 'absolute',
    top: '50%',
    marginTop: LOGO / 2 + 28,
    width: 300,
    alignItems: 'center',
  },
  title: {
    fontSize: 32,
    lineHeight: 40,
    fontWeight: FontWeight.bold,
    letterSpacing: 1.5,
    color: '#FFFFFF',
  },
  tagline: {
    marginTop: 6,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: FontWeight.medium,
    color: 'rgba(255, 255, 255, 0.78)',
  },
  bottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    gap: 18,
  },
  dots: { flexDirection: 'row', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#FFFFFF' },
  footer: {
    fontSize: 12,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: 'rgba(255, 255, 255, 0.5)',
  },
});
