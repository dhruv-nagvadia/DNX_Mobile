import React, { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandMark } from './BrandMark';
import { HeroBackground } from './HeroBackground';
import { HERO_NAVY, LOGO_MARK, authStyles as styles } from './styles';

interface AuthScreenShellProps {
  /** Line under "Saral Business" in the hero. */
  subtitle: string;
  /** Card contents (heading, fields, submit). */
  children: ReactNode;
  /** Rendered below the card (switch link, legal row …). */
  footer?: ReactNode;
}

/**
 * Common auth layout: gradient hero with logo tile + title, a white card
 * overlapping the hero's curved edge, and a footer slot underneath.
 */
export function AuthScreenShell({ subtitle, children, footer }: AuthScreenShellProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor={HERO_NAVY} />

      {/* Android draws edge-to-edge (targetSdk 36), so `adjustResize` no longer
          shrinks the window — KeyboardAvoidingView has to do it. iOS uses the
          ScrollView's own keyboard-inset handling instead (below). */}
      <KeyboardAvoidingView
        style={styles.flex}
        behavior="padding"
        enabled={Platform.OS === 'android'}
      >
        <ScrollView
          style={styles.flex}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: insets.bottom + 24 },
          ]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          automaticallyAdjustKeyboardInsets
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {/* ── Hero ─────────────────────────────────────────────── */}
          <View style={[styles.hero, { paddingTop: insets.top + 28 }]}>
            <HeroBackground />

            <View style={styles.logoTile}>
              <BrandMark size={LOGO_MARK} />
            </View>
            <Text style={styles.heroTitle} accessibilityRole="header">
              Saral Business
            </Text>
            <Text style={styles.heroSubtitle}>{subtitle}</Text>
          </View>

          {/* ── Card ─────────────────────────────────────────────── */}
          <View style={styles.card}>{children}</View>

          {/* ── Footer ───────────────────────────────────────────── */}
          {footer}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
