import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Check } from 'lucide-react-native';

import { Color, FontWeight } from '@/utils/Theme';
import { INK, PILL } from '@/utils/modernTheme';

const BLUE = '#1D4ED8';

export function formatPrice(minor: number, currency: string): string {
  const amount = (minor / 100).toLocaleString('en-IN');
  return currency === 'INR' ? `₹${amount}` : `${amount} ${currency}`;
}

export function formatDuration(min: number): string {
  if (min < 60) {
    return `${min} min`;
  }
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} hr ${m} min` : `${h} hr`;
}

interface ServiceOptionRowProps {
  name: string;
  durationMin: number;
  priceMinor: number;
  currency: string;
  selected: boolean;
  /** Leaves a gap above the row (every row but the first in a card). */
  divider?: boolean;
  /** Small "Popular" tag under the name. */
  popular?: boolean;
  /** "Pay 20% now" pill, when partial payment is on for this service. */
  depositPercent?: number;
  /** No checkbox / not tappable — a read-only line (rescheduling). */
  readOnly?: boolean;
  onPress?: () => void;
}

/** One service line with a checkbox — any number can be ticked for a single booking. */
export function ServiceOptionRow({
  name,
  durationMin,
  priceMinor,
  currency,
  selected,
  divider,
  popular,
  depositPercent = 0,
  readOnly,
  onPress,
}: ServiceOptionRowProps) {
  return (
    <TouchableOpacity
      style={[styles.row, divider && styles.rowGap, selected && styles.rowActive]}
      activeOpacity={0.85}
      disabled={readOnly}
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected, disabled: !!readOnly }}
    >
      <View style={styles.info}>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.meta}>
          {formatDuration(durationMin)}
          {popular ? '  •  Popular' : ''}
        </Text>
      </View>
      <View style={styles.priceCol}>
        <Text style={styles.price}>{formatPrice(priceMinor, currency)}</Text>
        {selected && depositPercent > 0 && (
          <View style={styles.pill}>
            <Text style={styles.pillText}>Pay {depositPercent}% now</Text>
          </View>
        )}
      </View>
      {!readOnly && (
        <View style={[styles.box, selected && styles.boxActive]}>
          {selected && <Check size={15} color={Color.white} strokeWidth={3} />}
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 60,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Color.border,
    backgroundColor: Color.white,
  },
  // Each row is its own bordered tile with a gap between, so the borders of
  // two selected neighbours never touch or overlap.
  rowGap: {
    marginTop: 8,
  },
  rowActive: {
    borderColor: '#3B82F6',
    backgroundColor: '#EEF4FF',
  },
  info: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 16,
    fontWeight: FontWeight.bold,
    color: INK,
  },
  meta: {
    fontSize: 13,
    color: '#475569',
  },
  priceCol: {
    alignItems: 'flex-end',
    gap: 4,
  },
  price: {
    fontSize: 17,
    fontWeight: FontWeight.extrabold,
    color: INK,
  },
  pill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: PILL.green.bg,
  },
  pillText: {
    fontSize: 11,
    fontWeight: FontWeight.semibold,
    color: PILL.green.fg,
  },
  box: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#94A3B8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxActive: {
    borderColor: BLUE,
    backgroundColor: BLUE,
  },
});
