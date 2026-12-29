import React from 'react';
import { Text, View } from 'react-native';
import { Check, Circle } from 'lucide-react-native';

import { Color } from '@/utils/Theme';

import { getPasswordStrength } from './strength';
import { PasswordStrengthProps } from './types';
import { styles } from './styles';

const SEGMENT_COLOR = [Color.error, Color.warning, Color.success];

/** What makes a password Strong — shown so nobody has to guess. */
const RULES = [
  { label: '8+ characters', test: (v: string) => v.length >= 8 },
  { label: 'Uppercase letter', test: (v: string) => /[A-Z]/.test(v) },
  { label: 'Number', test: (v: string) => /\d/.test(v) },
  { label: 'Symbol', test: (v: string) => /[^A-Za-z0-9]/.test(v) },
];

/** Strength bar (only once typing starts) plus a short checklist of what a Strong password has. */
export function PasswordStrength({ value }: PasswordStrengthProps) {
  const { score, label } = getPasswordStrength(value);

  return (
    <View style={styles.wrap}>
      {value.length > 0 && (
        <View style={styles.row}>
          <View style={styles.track}>
            {[1, 2, 3].map((segment) => (
              <View
                key={segment}
                style={[
                  styles.segment,
                  score >= segment && { backgroundColor: SEGMENT_COLOR[score - 1] },
                ]}
              />
            ))}
          </View>
          <Text style={styles.label} accessibilityLiveRegion="polite">
            {label}
          </Text>
        </View>
      )}
      <View style={styles.rules} accessibilityLabel="A strong password has">
        {RULES.map((rule) => {
          const met = rule.test(value);
          return (
            <View
              key={rule.label}
              style={styles.rule}
              accessibilityLabel={`${rule.label}${met ? ', done' : ''}`}
            >
              {met ? (
                <Check size={14} color={Color.success} strokeWidth={3} />
              ) : (
                <Circle size={14} color={Color.placeholder} />
              )}
              <Text style={[styles.ruleText, met && styles.ruleMet]}>{rule.label}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}
