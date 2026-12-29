import React, { RefObject, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import { CheckCircle2, Eye, EyeOff } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';

import { LINK, ModernSize } from '@/utils/modernTheme';

import { FIELD_ICON, PLACEHOLDER, authStyles as styles } from './styles';

/** A small button at the right end of the field, e.g. "Verify". `done` swaps it for a green "Verified" tick. */
export interface AuthFieldAction {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  /** Shown instead of the button once the action is complete. */
  done?: boolean;
  doneLabel?: string;
}

interface AuthFieldProps extends Omit<TextInputProps, 'style'> {
  label: string;
  icon: LucideIcon;
  /** Small grey text on the right of the label, e.g. "Optional". */
  hint?: string;
  error?: string;
  inputRef?: RefObject<TextInput | null>;
  /** Button at the right end of the field (e.g. "Verify" on an email field). */
  action?: AuthFieldAction;
  /** Renders an Eye/EyeOff toggle and masks the value. */
  password?: boolean;
  /** Fixed text before the input, e.g. "+91". */
  prefix?: string;
  /** Grey helper line under the field (hidden while an error shows). */
  helper?: string;
}

/** Auth-screen labelled input: leading icon, 1px border, optional show/hide. */
export function AuthField({
  label,
  icon: Icon,
  hint,
  error,
  inputRef,
  password = false,
  action,
  prefix,
  helper,
  onFocus,
  onBlur,
  ...rest
}: AuthFieldProps) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(password);
  const ToggleIcon = hidden ? EyeOff : Eye;

  // The action (e.g. "Verify") sits at the right end of the label row, so a long value in the field is never squeezed.
  const actionNode = action ? (
    action.done ? (
      <View style={fieldAction.done} accessibilityLabel={action.doneLabel ?? 'Done'}>
        <CheckCircle2 size={16} color={DONE_GREEN} strokeWidth={2.2} />
        <Text style={fieldAction.doneText}>{action.doneLabel ?? 'Verified'}</Text>
      </View>
    ) : (
      <Pressable
        onPress={action.onPress}
        disabled={action.disabled || action.loading}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={action.label}
        accessibilityState={{ disabled: !!(action.disabled || action.loading) }}
        style={fieldAction.button}
      >
        {action.loading ? (
          <ActivityIndicator size="small" color={LINK} />
        ) : (
          <Text style={[fieldAction.text, action.disabled && fieldAction.textDisabled]}>
            {action.label}
          </Text>
        )}
      </Pressable>
    )
  ) : null;

  return (
    <View style={styles.field}>
      {hint || actionNode ? (
        <View style={[styles.labelRow, !!actionNode && fieldAction.labelRowCentered]}>
          <Text style={styles.labelInRow}>{label}</Text>
          {actionNode ?? <Text style={styles.labelHint}>{hint}</Text>}
        </View>
      ) : (
        <Text style={styles.label}>{label}</Text>
      )}
      <View
        style={[
          styles.inputRow,
          focused && styles.inputRowFocused,
          !!error && styles.inputRowError,
        ]}
      >
        <Icon size={ModernSize.icon} color={FIELD_ICON} strokeWidth={1.8} />
        {!!prefix && (
          <>
            <Text style={styles.prefix}>{prefix}</Text>
            <View style={styles.prefixDivider} />
          </>
        )}
        <TextInput
          ref={inputRef}
          style={styles.input}
          placeholderTextColor={PLACEHOLDER}
          secureTextEntry={hidden}
          accessibilityLabel={label}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          {...rest}
        />
        {password && (
          <Pressable
            onPress={() => setHidden((v) => !v)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={`${hidden ? 'Show' : 'Hide'} ${label.toLowerCase()}`}
          >
            <ToggleIcon size={ModernSize.icon} color={FIELD_ICON} strokeWidth={1.8} />
          </Pressable>
        )}
      </View>
      {error ? (
        <Text style={styles.fieldError}>{error}</Text>
      ) : helper ? (
        <Text style={styles.fieldHelper}>{helper}</Text>
      ) : null}
    </View>
  );
}

const DONE_GREEN = '#15803D';

const fieldAction = StyleSheet.create({
  labelRowCentered: { alignItems: 'center', marginBottom: 6, minHeight: 28 },
  button: {
    minWidth: 60,
    height: 28,
    paddingHorizontal: 12,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(29, 78, 216, 0.09)',
  },
  text: { fontSize: 13, fontWeight: '700', color: LINK },
  textDisabled: { opacity: 0.45 },
  done: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  doneText: { fontSize: 13, fontWeight: '700', color: DONE_GREEN },
});
