import React, { useCallback, useMemo, useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/ScreenHeader';
import { SkeletonList } from '@/components/Skeleton';
import { ServiceOptionRow, formatDuration, formatPrice } from '@/components/ServiceOptionRow';
import { ROUTES, RootStackParamList } from '@/navigation/routes';
import { useGetProviderByIdQuery } from '@/redux/api/provider/providerApi';

import { styles } from './styles';

/** The most-booked services get a "Popular" tag. */
const POPULAR_COUNT = 3;

/**
 * Every service of a business with a checkbox on each. Tick as many as you
 * like, tap Done — the choice goes back to the business page, which you land
 * on to pick a date and time.
 */
export default function SelectServicesScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { params } = useRoute<RouteProp<RootStackParamList, typeof ROUTES.SELECT_SERVICES>>();
  const insets = useSafeAreaInsets();

  const { data: provider, isLoading } = useGetProviderByIdQuery({ id: params.providerId });
  const services = useMemo(() => provider?.services ?? [], [provider?.services]);

  const [selectedIds, setSelectedIds] = useState<string[]>(params.selectedIds);

  const toggle = useCallback((id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }, []);

  const selected = selectedIds
    .map((id) => services.find((s) => s.id === id))
    .filter((s): s is NonNullable<typeof s> => !!s);
  const totalMinor = selected.reduce((sum, s) => sum + s.priceMinor, 0);
  const totalMin = selected.reduce((sum, s) => sum + s.durationMin, 0);
  const currency = selected[0]?.currency ?? 'INR';
  const depositPercent =
    (provider?.partialPayEnabled ?? true) && provider?.depositPercent ? provider.depositPercent : 0;

  const done = useCallback(() => {
    navigation.popTo(
      ROUTES.PROVIDER_DETAILS,
      { providerId: params.providerId, name: params.name, pickedServiceIds: selected.map((s) => s.id) },
      { merge: true },
    );
  }, [navigation, params.providerId, params.name, selected]);

  const clear = useCallback(() => setSelectedIds([]), []);

  return (
    <View style={styles.container}>
      <ScreenHeader
        title="Select services"
        subtitle={isLoading ? undefined : `${services.length} services · ${params.name ?? ''}`.replace(/ · $/, '')}
      />

      {isLoading ? (
        <SkeletonList count={6} thumb={48} />
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.hint}>Tick every service you want in this one visit.</Text>
          <View style={styles.card}>
            {services.map((s, i) => (
              <ServiceOptionRow
                key={s.id}
                name={s.name}
                durationMin={s.durationMin}
                priceMinor={s.priceMinor}
                currency={s.currency}
                selected={selectedIds.includes(s.id)}
                divider={i > 0}
                popular={i < POPULAR_COUNT && (s.bookedCount ?? 0) > 0}
                depositPercent={depositPercent > 0 && s.partialPayEnabled !== false ? depositPercent : 0}
                onPress={() => toggle(s.id)}
              />
            ))}
          </View>
        </ScrollView>
      )}

      <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 12) + 4 }]}>
        <View style={styles.barInfo}>
          {selected.length === 0 ? (
            <Text style={styles.barHint}>Select one or more services</Text>
          ) : (
            <>
              <Text style={styles.barTitle} numberOfLines={1}>
                {selected.length} {selected.length === 1 ? 'service' : 'services'} selected
              </Text>
              <Text style={styles.barSub} numberOfLines={1}>
                {formatPrice(totalMinor, currency)} • {formatDuration(totalMin)}
              </Text>
            </>
          )}
        </View>
        {selected.length > 0 && (
          <TouchableOpacity onPress={clear} hitSlop={8} accessibilityRole="button">
            <Text style={styles.clear}>Clear</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={styles.doneBtn}
          onPress={done}
          activeOpacity={0.85}
          accessibilityRole="button"
        >
          <Text style={styles.doneText}>{selected.length === 0 ? 'Back' : 'Done'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
