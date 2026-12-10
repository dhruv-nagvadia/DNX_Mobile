import { StyleSheet } from 'react-native';

import { Color, FontWeight } from '@/utils/Theme';
import { CARD_BORDER, CARD_SHADOW, INK, ModernSize, PAGE_BG } from '@/utils/modernTheme';

const BLUE = '#1D4ED8';
const G = ModernSize.gutter;

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: PAGE_BG,
  },
  content: {
    paddingHorizontal: G,
    paddingTop: 12,
    paddingBottom: 24,
  },
  hint: {
    marginBottom: 10,
    fontSize: 13.5,
    color: '#64748B',
  },
  card: {
    padding: 6,
    borderRadius: 16,
    backgroundColor: Color.white,
    ...CARD_SHADOW,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: G,
    paddingTop: 12,
    backgroundColor: Color.white,
    borderTopWidth: 1,
    borderTopColor: CARD_BORDER,
    ...CARD_SHADOW,
  },
  barInfo: {
    flex: 1,
    gap: 2,
  },
  barHint: {
    fontSize: 14,
    color: '#64748B',
  },
  barTitle: {
    fontSize: 15,
    fontWeight: FontWeight.bold,
    color: INK,
  },
  barSub: {
    fontSize: 13,
    color: '#475569',
  },
  clear: {
    fontSize: 14,
    fontWeight: FontWeight.semibold,
    color: '#64748B',
  },
  doneBtn: {
    minWidth: 104,
    height: 48,
    paddingHorizontal: 22,
    borderRadius: 12,
    backgroundColor: BLUE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneText: {
    fontSize: 16,
    fontWeight: FontWeight.bold,
    color: Color.white,
  },
});
