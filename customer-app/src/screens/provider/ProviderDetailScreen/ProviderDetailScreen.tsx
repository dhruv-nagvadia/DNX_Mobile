import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StatusBar,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronDown, ChevronRight, ChevronUp, Users } from 'lucide-react-native';

import { ScreenHeader } from '@/components/ScreenHeader';
import { ServiceOptionRow, formatPrice } from '@/components/ServiceOptionRow';
import { useAppSelector } from '@/redux/hooks';
import { useGetProviderByIdQuery } from '@/redux/api/provider/providerApi';
import { LINK, PAGE_BG } from '@/utils/modernTheme';

import { StoreDetail } from '../StoreDetailScreen/StoreDetailScreen';
import { useProviderDetail } from './useProviderDetail';
import { useScrollToReviews } from './useScrollToReviews';
import { ProviderDetailRouteProp } from './types';
import {
  AboutCard,
  LocationHoursCard,
  OfferCard,
  QuickActions,
  ReviewsSection,
  TopCard,
} from './parts';
import { styles } from './styles';
import { SkeletonDetail } from '@/components/Skeleton';

/** Slots shown per period before "Show more". */
const SLOTS_PREVIEW = 10;

function timeLabel(d: Date): string {
  return d
    .toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true })
    .toUpperCase();
}

function weekday(d: Date): string {
  return d.toLocaleDateString('en-IN', { weekday: 'short' });
}

/**
 * Entry point: picks the store catalog view for STORE businesses, otherwise the
 * service booking view below.
 */
export default function ProviderDetailScreen() {
  const { params } = useRoute<ProviderDetailRouteProp>();
  const postalCode = useAppSelector((s) => s.location.current?.postalCode);
  const { data: provider, isLoading } = useGetProviderByIdQuery({
    id: params.providerId,
    postalCode,
  });

  if (isLoading && !provider) {
    return (
      <View style={styles.container}>
        <ScreenHeader title={params.name ?? 'Business'} />
        <SkeletonDetail />
      </View>
    );
  }

  if (provider?.type === 'STORE') {
    return <StoreDetail provider={provider} />;
  }

  return <ServiceDetail />;
}

/**
 * Service (appointment) view — mockup "Aura Salon Booking App Interface.png".
 * JSX only; logic comes from useProviderDetail.
 */
function ServiceDetail() {
  const {
    provider,
    isLoading,
    isReschedule,
    headerTitle,
    reviews,
    onViewAllReviews,
    openGallery,
    services,
    visibleServices,
    hasMoreServices,
    selectedServices,
    selectedServiceIds,
    toggleService,
    onViewAllServices,
    totalPriceMinor,
    days,
    dayIndex,
    selectDay,
    slots,
    slotGroups,
    dayOpen,
    selectedSlot,
    selectSlot,
    canBook,
    booking,
    onBook,
    dayClosed,
    offer,
    ratingBreakdown,
    hoursRows,
    address,
    depositPercent,
    onDirections,
    onShare,
    goBack,
  } = useProviderDetail();

  const { scrollRef, onBodyLayout, onReviewsLayout, scrollToReviews } = useScrollToReviews();
  const insets = useSafeAreaInsets();
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});

  if (isLoading || !provider) {
    return (
      <View style={styles.container}>
        <ScreenHeader title={headerTitle} />
        <SkeletonDetail />
      </View>
    );
  }

  const subline = [
    provider.subcategory?.name ?? provider.category.name,
    services
      .slice(0, 3)
      .map((s) => s.name)
      .join(', '),
  ]
    .filter(Boolean)
    .join(' • ');
  const primary = selectedServices[0] ?? null;
  const currency = primary?.currency ?? 'INR';
  const priceText = primary ? formatPrice(totalPriceMinor, currency) : null;
  const barHint =
    selectedServices.length === 0 ? 'Select a service' : !selectedSlot ? 'Pick a time slot' : null;
  const selectedLabel = primary
    ? selectedServices.length > 1
      ? `${primary.name} + ${selectedServices.length - 1} more`
      : primary.name
    : '';
  // The code is redeemed on the booking summary; tell the customer how.
  const onApplyOffer = () =>
    offer &&
    Alert.alert(
      `Code ${offer.code}`,
      'Pick a service and a time, then tap Book now — you can apply this code on the next screen.',
    );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={PAGE_BG} />
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <TopCard
          provider={provider}
          subline={subline}
          strip={
            provider.areaCount
              ? {
                  icon: <Users size={16} color={LINK} strokeWidth={2} />,
                  text:
                    provider.areaCount === 1
                      ? '1 person from your area booked here'
                      : `${provider.areaCount} people from your area booked here`,
                }
              : null
          }
          onBack={goBack}
          onShare={onShare}
          onOpenImage={openGallery}
          onPressReviews={isReschedule ? undefined : scrollToReviews}
        />

        <View style={styles.body} onLayout={onBodyLayout}>
          {/* No Call here: the business's number is only shown after a booking/order. */}
          <QuickActions onDirections={onDirections} onShare={onShare} />
          {!isReschedule && !!offer && <OfferCard offer={offer} onApply={onApplyOffer} />}

          {/* ── Services ────────────────────────────────────────────────── */}
          <View style={styles.sectionHeadRow}>
            <Text style={[styles.sectionTitle, styles.sectionTitleInRow]}>
              {isReschedule ? 'Rescheduling' : hasMoreServices ? 'Popular services' : 'Select services'}
            </Text>
            {hasMoreServices && (
              <TouchableOpacity
                onPress={onViewAllServices}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityRole="link"
                accessibilityLabel={`View all ${services.length} services`}
                style={styles.sectionLinkRow}
              >
                <Text style={styles.sectionLink}>View all</Text>
                <ChevronRight size={16} color="#1D4ED8" strokeWidth={2.4} />
              </TouchableOpacity>
            )}
          </View>
          {!isReschedule && services.length > 1 && (
            <Text style={styles.serviceHint}>You can pick more than one service.</Text>
          )}
          {visibleServices.length === 0 ? (
            <Text style={styles.muted}>No services listed yet.</Text>
          ) : (
            <View style={styles.serviceCard}>
              {visibleServices.map((s, i) => (
                <ServiceOptionRow
                  key={s.id}
                  name={s.name}
                  durationMin={s.durationMin}
                  priceMinor={s.priceMinor}
                  currency={s.currency}
                  selected={selectedServiceIds.includes(s.id)}
                  divider={i > 0}
                  popular={!isReschedule && (s.bookedCount ?? 0) > 0 && i < 3}
                  depositPercent={depositPercent > 0 && s.partialPayEnabled !== false ? depositPercent : 0}
                  readOnly={isReschedule}
                  onPress={() => toggleService(s.id)}
                />
              ))}
            </View>
          )}

          {hasMoreServices && (
            <TouchableOpacity
              style={styles.viewAllBtn}
              onPress={onViewAllServices}
              activeOpacity={0.85}
              accessibilityRole="button"
            >
              <Text style={styles.viewAllText}>View all {services.length} services</Text>
              <ChevronRight size={18} color={LINK} strokeWidth={2.2} />
            </TouchableOpacity>
          )}

          {/* ── Date ────────────────────────────────────────────────────── */}
          <Text style={styles.sectionTitle}>Select a date</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.bleed}
            contentContainerStyle={styles.dayRow}
          >
            {days.map((d, i) => {
              const active = i === dayIndex;
              const closed = dayClosed[i];
              return (
                <TouchableOpacity
                  key={d.toISOString()}
                  style={[
                    styles.dayPill,
                    active && styles.dayPillActive,
                    closed && !active && styles.dayPillClosed,
                  ]}
                  activeOpacity={0.85}
                  onPress={() => selectDay(i)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                >
                  <Text
                    style={[
                      styles.dayWeek,
                      active && styles.dayTextActive,
                      closed && !active && styles.dayTextClosed,
                    ]}
                  >
                    {i === 0 ? 'Today' : weekday(d)}
                  </Text>
                  <Text
                    style={[
                      styles.dayNum,
                      active && styles.dayTextActive,
                      closed && !active && styles.dayTextClosed,
                    ]}
                  >
                    {d.getDate()}
                  </Text>
                  {closed && (
                    <Text style={[styles.dayClosed, active && styles.dayTextActive]}>Closed</Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* ── Slots ───────────────────────────────────────────────────── */}
          <Text style={styles.sectionTitle}>Available slots</Text>
          {slots.length === 0 ? (
            <Text style={styles.muted}>
              {!dayOpen
                ? 'Closed on this day — try another date.'
                : selectedServices.length > 0
                  ? 'No open times for this selection — try another day.'
                  : 'Fully booked on this day — try another date.'}
            </Text>
          ) : (
            slotGroups.map((group) => {
              const expanded = !!expandedGroups[group.period];
              const shown = expanded ? group.slots : group.slots.slice(0, SLOTS_PREVIEW);
              const hidden = group.slots.length - shown.length;
              return (
                <View key={group.period} style={styles.slotGroup}>
                  <Text style={styles.periodLabel}>{group.period}</Text>
                  <View style={styles.slotWrap}>
                    {shown.map(({ time, booked }) => {
                      const iso = time.toISOString();
                      const active = iso === selectedSlot;
                      return (
                        <TouchableOpacity
                          key={iso}
                          style={[
                            styles.slot,
                            active && styles.slotActive,
                            booked && styles.slotBooked,
                          ]}
                          activeOpacity={0.85}
                          disabled={booked}
                          onPress={() => selectSlot(iso)}
                          accessibilityLabel={`${timeLabel(time)}${booked ? ', booked' : ''}`}
                        >
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.slotText,
                              active && styles.slotTextActive,
                              booked && styles.slotTextBooked,
                            ]}
                          >
                            {timeLabel(time)}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                  {(hidden > 0 || expanded) && group.slots.length > SLOTS_PREVIEW && (
                    <TouchableOpacity
                      style={styles.moreBtn}
                      onPress={() =>
                        setExpandedGroups((g) => ({ ...g, [group.period]: !expanded }))
                      }
                    >
                      <Text style={styles.moreText}>
                        {expanded ? 'Show less' : `Show ${hidden} more`}
                      </Text>
                      {expanded ? (
                        <ChevronUp size={16} color={LINK} />
                      ) : (
                        <ChevronDown size={16} color={LINK} />
                      )}
                    </TouchableOpacity>
                  )}
                </View>
              );
            })
          )}

          {!!provider.description && (
            <AboutCard name={provider.businessName} description={provider.description} />
          )}
          <LocationHoursCard
            title="Location & Hours"
            address={address}
            hoursRows={hoursRows}
            onDirections={onDirections}
          />
          {!isReschedule && (
            <View onLayout={onReviewsLayout}>
              <ReviewsSection
                provider={provider}
                reviews={reviews}
                ratingBreakdown={ratingBreakdown}
                onViewAll={onViewAllReviews}
              />
            </View>
          )}
        </View>
      </ScrollView>

      {/* ── Sticky book bar ─────────────────────────────────────────────── */}
      <View style={[styles.bookBar, { paddingBottom: Math.max(insets.bottom, 12) + 4 }]}>
        <View style={styles.bookInfo}>
          {barHint ? (
            <Text style={styles.bookHint}>{barHint}</Text>
          ) : (
            <>
              <Text style={styles.bookService} numberOfLines={1}>
                {selectedLabel}
              </Text>
              <Text style={styles.bookSummary} numberOfLines={1}>
                {priceText}
              </Text>
            </>
          )}
        </View>
        <TouchableOpacity
          style={[styles.bookBtn, !canBook && styles.bookBtnDisabled]}
          onPress={onBook}
          disabled={!canBook}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityState={{ disabled: !canBook, busy: booking }}
        >
          {booking ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.bookBtnText}>{isReschedule ? 'Reschedule' : 'Book now'}</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}
