import { StyleSheet } from 'react-native';
import { Color, FontSize, FontWeight, Radius, Spacing } from '@/utils/Theme';

export const styles = StyleSheet.create({
  wrap: {
    gap: Spacing.sm,
    marginTop: 2,
    marginBottom: Spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  track: {
    flex: 1,
    flexDirection: 'row',
    gap: 4,
  },
  segment: {
    flex: 1,
    height: 4,
    borderRadius: Radius.pill,
    backgroundColor: Color.border,
  },
  label: {
    width: 48,
    textAlign: 'right',
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
    color: Color.textSecondary,
  },
  rules: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 4,
  },
  rule: {
    width: '50%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ruleText: {
    fontSize: FontSize.xs,
    color: Color.placeholder,
  },
  ruleMet: {
    color: Color.success,
    fontWeight: FontWeight.semibold,
  },
});
