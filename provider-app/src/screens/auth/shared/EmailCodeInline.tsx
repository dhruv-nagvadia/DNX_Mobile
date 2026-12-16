import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { KeyRound } from 'lucide-react-native';

import { LINK } from '@/utils/modernTheme';

import { AuthField } from './AuthField';
import { LINK_HIT_SLOP } from './AuthParts';
import { MUTED } from './styles';

interface EmailCodeInlineProps {
  email: string;
  code: string;
  onChangeCode: (value: string) => void;
  error?: string;
  /** Seconds left before "Resend" works again (0 = ready). */
  resendIn: number;
  confirming: boolean;
  onConfirm: () => void;
  onResend: () => void;
}

/** Code box that opens under the email field once "Verify" has emailed a code. */
export function EmailCodeInline({
  email,
  code,
  onChangeCode,
  error,
  resendIn,
  confirming,
  onConfirm,
  onResend,
}: EmailCodeInlineProps) {
  const canResend = resendIn <= 0 && !confirming;
  return (
    <>
      <AuthField
        label="Verification code"
        icon={KeyRound}
        placeholder="6-digit code"
        keyboardType="number-pad"
        maxLength={6}
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        returnKeyType="done"
        onSubmitEditing={onConfirm}
        value={code}
        onChangeText={onChangeCode}
        error={error}
        helper={`Sent to ${email}. It can take a minute — check spam too.`}
        action={{
          label: 'Confirm',
          onPress: onConfirm,
          loading: confirming,
          disabled: code.length !== 6,
        }}
        editable={!confirming}
      />
      <Pressable
        style={styles.resend}
        onPress={onResend}
        disabled={!canResend}
        hitSlop={LINK_HIT_SLOP}
        accessibilityRole="button"
        accessibilityState={{ disabled: !canResend }}
      >
        <Text style={[styles.resendText, !canResend && styles.resendDisabled]}>
          {resendIn > 0 ? `Resend code in ${resendIn}s` : 'Resend code'}
        </Text>
      </Pressable>
    </>
  );
}

const styles = StyleSheet.create({
  resend: { alignSelf: 'flex-start', marginTop: 8, paddingVertical: 4 },
  resendText: { fontSize: 13, fontWeight: '700', color: LINK },
  resendDisabled: { color: MUTED, fontWeight: '500' },
});
