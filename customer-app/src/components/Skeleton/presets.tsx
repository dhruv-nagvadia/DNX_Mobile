/* eslint-disable react-native/no-inline-styles -- skeleton geometry is data-driven (sizes come from props / screen width) */
import React from 'react';
import { StyleProp, View, ViewStyle, useWindowDimensions } from 'react-native';

import { ModernSize } from '@/utils/modernTheme';

import { Skeleton, SkeletonCard } from './Skeleton';

const GUTTER = ModernSize.gutter;

interface BlockProps {
  /** Extra style for the outer wrapper (e.g. to drop the side padding). */
  style?: StyleProp<ViewStyle>;
  /** Drop the built-in side/top padding when the parent already provides it. */
  flush?: boolean;
}

/** Vertical list of cards, each with a thumbnail and three text lines. */
export function SkeletonList({
  count = 5,
  thumb = 72,
  flush,
  style,
}: BlockProps & { count?: number; thumb?: number }) {
  return (
    <View style={[{ paddingHorizontal: flush ? 0 : GUTTER, paddingTop: flush ? 0 : 12, gap: 12 }, style]}>
      {Array.from({ length: count }, (_, i) => (
        <SkeletonCard key={i} style={{ flexDirection: 'row', gap: 12, padding: 12 }}>
          <Skeleton width={thumb} height={thumb} radius={12} />
          <View style={{ flex: 1, justifyContent: 'center', gap: 9 }}>
            <Skeleton width="70%" height={15} />
            <Skeleton width="48%" height={12} />
            <Skeleton width="32%" height={12} />
          </View>
        </SkeletonCard>
      ))}
    </View>
  );
}

/** Plain rows (no thumbnail) — bookings, reminders, addresses, offers. */
export function SkeletonRows({ count = 4, flush, style }: BlockProps & { count?: number }) {
  return (
    <View style={[{ paddingHorizontal: flush ? 0 : GUTTER, paddingTop: flush ? 0 : 12, gap: 12 }, style]}>
      {Array.from({ length: count }, (_, i) => (
        <SkeletonCard key={i} style={{ padding: 14, gap: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
            <Skeleton width="55%" height={16} />
            <Skeleton width={64} height={22} radius={11} />
          </View>
          <Skeleton width="82%" height={12} />
          <Skeleton width="40%" height={12} />
        </SkeletonCard>
      ))}
    </View>
  );
}

/** Grid of image tiles with a caption line — categories, products, businesses. */
export function SkeletonGrid({
  columns = 2,
  count = 6,
  aspect = 1,
  gap = 12,
  flush,
  style,
}: BlockProps & { columns?: number; count?: number; aspect?: number; gap?: number }) {
  const { width } = useWindowDimensions();
  const tile = Math.floor((width - GUTTER * 2 - gap * (columns - 1)) / columns);
  const pad = flush ? 0 : GUTTER;
  return (
    <View
      style={[
        { flexDirection: 'row', flexWrap: 'wrap', gap, paddingHorizontal: pad, paddingTop: flush ? 0 : 12 },
        style,
      ]}
    >
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={{ width: tile, gap: 8 }}>
          <Skeleton width={tile} height={Math.round(tile * aspect)} radius={14} />
          <Skeleton width="72%" height={12} />
        </View>
      ))}
    </View>
  );
}

/** Horizontal rail of image cards (Home's "Open now near you"). */
export function SkeletonRail({
  cardWidth,
  count = 3,
  imageHeight = 110,
  style,
}: BlockProps & { cardWidth: number; count?: number; imageHeight?: number }) {
  return (
    <View style={[{ flexDirection: 'row', gap: 10, overflow: 'hidden' }, style]}>
      {Array.from({ length: count }, (_, i) => (
        <SkeletonCard key={i} style={{ width: cardWidth }}>
          <Skeleton width="100%" height={imageHeight} radius={0} />
          <View style={{ padding: 10, gap: 8 }}>
            <Skeleton width="75%" height={14} />
            <Skeleton width="50%" height={11} />
          </View>
        </SkeletonCard>
      ))}
    </View>
  );
}

/** Detail page: hero image, title, chips and a few info cards. */
export function SkeletonDetail({ style }: BlockProps) {
  return (
    <View style={[{ flex: 1 }, style]}>
      <Skeleton width="100%" height={210} radius={0} />
      <View style={{ padding: GUTTER, gap: 12 }}>
        <Skeleton width="65%" height={22} />
        <Skeleton width="42%" height={13} />
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 2 }}>
          <Skeleton width={78} height={26} radius={13} />
          <Skeleton width={92} height={26} radius={13} />
          <Skeleton width={70} height={26} radius={13} />
        </View>
        <SkeletonCard style={{ padding: 14, gap: 10, marginTop: 6 }}>
          <Skeleton width="38%" height={15} />
          <Skeleton width="95%" height={12} />
          <Skeleton width="80%" height={12} />
        </SkeletonCard>
        <SkeletonCard style={{ padding: 14, gap: 10 }}>
          <Skeleton width="30%" height={15} />
          <Skeleton width="90%" height={12} />
          <Skeleton width="60%" height={12} />
        </SkeletonCard>
      </View>
    </View>
  );
}

/** Detail without a hero image (booking / order / summary pages). */
export function SkeletonSections({ count = 3, style }: BlockProps & { count?: number }) {
  return (
    <View style={[{ padding: GUTTER, gap: 12 }, style]}>
      {Array.from({ length: count }, (_, i) => (
        <SkeletonCard key={i} style={{ padding: 14, gap: 10 }}>
          <Skeleton width="36%" height={15} />
          <Skeleton width="92%" height={12} />
          <Skeleton width="70%" height={12} />
          <Skeleton width="48%" height={12} />
        </SkeletonCard>
      ))}
    </View>
  );
}
