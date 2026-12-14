import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { Bike, MapPin, Star } from 'lucide-react-native';

import { CategoryIcon } from '@/components/CategoryIcon';
import { IconTile, iconTileColor } from '@/components/IconTile';
import { RemoteImage } from '@/components/RemoteImage';
import { Provider } from '@/redux/api/provider/types';
import { LINK } from '@/utils/modernTheme';
import { isOpenNow, nextOpening } from '@/utils/openNow';

import { km } from './format';
import { styles } from './styles';

interface StoreCardProps {
  store: Provider;
  width: number;
  index?: number;
  onPress: (store: Provider) => void;
}

/**
 * Business card (Home "Near you"): photo, name, ★ rating • km + open pill, category.
 * A business that is closed right now is greyed out and tagged "Closed now" (with when it
 * opens next), so the customer still sees it is nearby.
 */
export function StoreCard({ store: s, width, index = 0, onPress }: StoreCardProps) {
  const open = isOpenNow(s.businessHours);
  const closed = open === false;
  const reopens = closed ? nextOpening(s.businessHours) : null;
  const dist = km(s.distanceKm);
  return (
    <TouchableOpacity
      style={[styles.storeCard, { width }]}
      activeOpacity={0.85}
      onPress={() => onPress(s)}
    >
      {/* Store's own photo, else its category photo (both from the API), else an icon tile. */}
      <View style={[styles.storeImage, { height: Math.round(width * 0.56) }]}>
        <RemoteImage
          uris={[s.images[0], s.subcategory?.imageUrl, s.category.imageUrl]}
          style={styles.fill}
          resizeMode="cover"
          fallback={
            <IconTile
              index={index}
              icon={
                <CategoryIcon
                  slug={s.category.slug}
                  size={30}
                  color={iconTileColor(index)}
                  strokeWidth={1.7}
                />
              }
            />
          }
        />
        {closed && (
          <>
            <View style={styles.closedVeil} pointerEvents="none" />
            <View style={styles.closedBadge} pointerEvents="none">
              <Text style={styles.closedBadgeText}>Closed now</Text>
              {!!reopens && <Text style={styles.closedBadgeSub}>{reopens}</Text>}
            </View>
          </>
        )}
      </View>
      <View style={styles.storeBody}>
        <Text style={[styles.storeName, closed && styles.storeNameClosed]} numberOfLines={1}>
          {s.businessName}
        </Text>
        <View style={styles.storeMetaRow}>
          <Star size={14} color="#F59E0B" fill="#F59E0B" />
          <Text style={styles.storeMeta} numberOfLines={1}>
            {s.ratingAvg.toFixed(1)}
            {dist ? `  •  ${dist}` : ''}
          </Text>
          {open != null && (
            <View style={[styles.openPill, !open && styles.closedPill]}>
              <Text style={[styles.openPillText, !open && styles.closedPillText]}>
                {open ? 'Open now' : 'Closed'}
              </Text>
            </View>
          )}
        </View>
        <View style={styles.storeMetaRow}>
          {/* Service businesses (Home "Open now near you") show where, not delivery. */}
          {s.type === 'SERVICE' ? (
            <MapPin size={15} color={LINK} strokeWidth={2} />
          ) : (
            <Bike size={16} color={LINK} strokeWidth={2} />
          )}
          <Text style={styles.storeMeta} numberOfLines={1}>
            {s.subcategory?.name ?? s.category.name}
            {s.type === 'SERVICE' && s.city ? `  •  ${s.city}` : ''}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}
