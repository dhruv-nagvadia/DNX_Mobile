import React from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CalendarClock, CircleX, RotateCcw, Share2 } from 'lucide-react-native';

import { ScreenHeader } from '@/components/ScreenHeader';
import { isUpcomingBooking } from '@/utils/bookingStatus';
import {
  cancelRefundMode,
  FREE_CANCEL_HOURS,
  REFUND_ETA,
  REFUND_REQUEST_RULE,
} from '@/utils/refund';
import { Color } from '@/utils/Theme';
import { INK, LINK } from '@/utils/modernTheme';

import { bookingRef, useBookingDetail } from './useBookingDetail';
import {
  AddressCard,
  AppointmentCard,
  BookAgainCard,
  BusinessCard,
  InfoStrip,
  money,
  NoteCard,
  PaymentCard,
  RateCard,
  StatusHero,
  YourReviewCard,
} from './parts';
import { styles } from './styles';
import { SkeletonSections } from '@/components/Skeleton';

const RED = '#DC2626';

/** Full detail of a single booking + its actions. */
export default function BookingDetailScreen() {
  const insets = useSafeAreaInsets();
  const {
    booking,
    business,
    isLoading,
    cancelling,
    onCancel,
    onReschedule,
    onBookAgain,
    onRemind,
    onCallProvider,
    onDirections,
    onShare,
    openProvider,
    onPay,
    paying,
    rating,
    setRating,
    comment,
    setComment,
    submitReview,
    submittingReview,
    reviewComment,
    providerReply,
  } = useBookingDetail();

  if (!booking) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Booking details" />
        {isLoading ? (
          <SkeletonSections count={4} />
        ) : (
          <View style={styles.center}>
            <Text style={styles.notFound}>This booking is no longer available.</Text>
          </View>
        )}
      </View>
    );
  }

  const upcoming = isUpcomingBooking(booking.status, booking.endTime);
  const canReview = booking.status === 'COMPLETED' && !booking.review;
  const canPay =
    booking.paymentStatus === 'PENDING' &&
    booking.paymentMethod !== 'CASH' &&
    booking.status !== 'CANCELLED';
  // Not once the service has started (the server rejects both then).
  const canChange = upcoming && booking.status !== 'IN_PROGRESS';
  // Server rule (cancelByCustomer): cancelling at least FREE_CANCEL_HOURS before the start refunds
  // what was paid online in full; later than that it becomes a refund request the business answers.
  const refundMode = cancelRefundMode(booking);
  const cancelNote = !canChange
    ? null
    : refundMode === 'full'
      ? `Free cancellation until ${FREE_CANCEL_HOURS} hours before your slot — what you paid online is refunded in full, and it usually shows in your account within ${REFUND_ETA}.`
      : refundMode === 'request'
        ? `Your slot starts in less than ${FREE_CANCEL_HOURS} hours, so cancelling won't refund you automatically. ${REFUND_REQUEST_RULE}`
        : 'You can cancel any time before your slot starts.';

  // A paid booking that was cancelled (by the business, by us when it wasn't confirmed, or by the
  // customer in time) and refunded: tell them it's on its way and how long the bank takes.
  const refundText =
    booking.status === 'CANCELLED' && booking.paymentStatus === 'REFUNDED' && booking.amountPaidMinor > 0
      ? `${booking.refundRequestStatus === 'APPROVED' ? 'The business approved your refund request. ' : ''}${money(booking.amountPaidMinor, booking.currency ?? 'INR')} has been refunded to your original payment method. It usually shows in your account within ${REFUND_ETA}, depending on your bank. If you don't see it after that, please contact support.`
      : null;

  // A late cancellation: the money is waiting on (or was settled by) the business's answer.
  const refundRequestTitle =
    booking.refundRequestStatus === 'REQUESTED'
      ? 'Refund requested'
      : booking.refundRequestStatus === 'DECLINED'
        ? 'Refund declined'
        : null;
  const refundRequestText =
    booking.refundRequestStatus === 'REQUESTED'
      ? `You cancelled less than ${FREE_CANCEL_HOURS} hours before the start time, so your ${money(booking.amountPaidMinor, booking.currency ?? 'INR')} refund is waiting for the business to approve or decline it. If they approve, you get the full amount back (usually within ${REFUND_ETA}). We'll notify you as soon as they decide.`
      : booking.refundRequestStatus === 'DECLINED'
        ? `The business declined your refund request, so this payment isn't refunded.${booking.refundDeclineReason ? ` Their reason: ${booking.refundDeclineReason}` : ''}`
        : null;

  const noShowText =
    booking.paymentMethod === 'CASH'
      ? 'You were marked as a no-show. Repeated no-shows may lead to charges or your account being blocked.'
      : booking.amountPaidMinor > 0
        ? "You were marked as a no-show. Your payment isn't refundable — reschedule next time instead of risking a no-show."
        : 'You were marked as a no-show.';

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScreenHeader
        title="Booking details"
        subtitle={`Booking #${bookingRef(booking.id)}`}
        right={
          <TouchableOpacity
            style={styles.headerBtn}
            onPress={onShare}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Share booking"
          >
            <Share2 size={19} color={INK} strokeWidth={2} />
          </TouchableOpacity>
        }
      />

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <StatusHero booking={booking} upcoming={upcoming} />

        <BusinessCard
          booking={booking}
          business={business}
          onCall={onCallProvider}
          onDirections={onDirections}
          onView={openProvider}
        />

        <AppointmentCard booking={booking} />

        {/* On-location service — where the provider is coming to */}
        {!!booking.serviceAddressLine && <AddressCard address={booking.serviceAddressLine} />}

        <PaymentCard booking={booking} canPay={canPay} paying={paying} onPay={onPay} />

        {!!refundText && <NoteCard title="Your refund" text={refundText} />}

        {!!refundRequestTitle && !!refundRequestText && (
          <NoteCard title={refundRequestTitle} text={refundRequestText} />
        )}

        {!!cancelNote && <InfoStrip text={cancelNote} />}

        {/* No-show — no refund if paid, just a warning if it was cash */}
        {booking.status === 'NO_SHOW' && <NoteCard title="No-show" text={noShowText} />}

        {(booking.status === 'CANCELLED' || booking.status === 'NO_SHOW') &&
          !!booking.cancelReason && (
            <NoteCard title="Provider’s note" text={booking.cancelReason} />
          )}

        {canReview && (
          <RateCard
            rating={rating}
            setRating={setRating}
            comment={comment}
            setComment={setComment}
            onSubmit={submitReview}
            submitting={submittingReview}
          />
        )}

        {booking.review && (
          <YourReviewCard
            rating={booking.review.rating}
            comment={reviewComment}
            reply={providerReply}
            businessName={booking.provider.businessName}
          />
        )}

        {booking.status === 'COMPLETED' && (
          <BookAgainCard onRebook={onBookAgain} onRemind={onRemind} />
        )}
      </ScrollView>

      {canChange ? (
        <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 12 }]}>
          <TouchableOpacity
            style={styles.outlineBtn}
            activeOpacity={0.85}
            onPress={onReschedule}
            accessibilityRole="button"
          >
            <CalendarClock size={18} color={LINK} strokeWidth={2} />
            <Text style={styles.outlineText}>Reschedule</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.outlineBtn, styles.outlineDanger, cancelling && styles.disabled]}
            activeOpacity={0.85}
            onPress={onCancel}
            disabled={cancelling}
            accessibilityRole="button"
            accessibilityState={{ busy: cancelling, disabled: cancelling }}
          >
            {cancelling ? (
              <ActivityIndicator color={RED} />
            ) : (
              <>
                <CircleX size={18} color={RED} strokeWidth={2} />
                <Text style={[styles.outlineText, styles.dangerText]}>Cancel booking</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      ) : !upcoming ? (
        // Rebook any booking that's finished — completed, cancelled, no-show or past.
        <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 12 }]}>
          <TouchableOpacity
            style={[styles.primaryBtn, styles.flex]}
            activeOpacity={0.85}
            onPress={onBookAgain}
            accessibilityRole="button"
            accessibilityLabel={`Rebook ${booking.service.name}`}
          >
            <RotateCcw size={18} color={Color.white} strokeWidth={2} />
            <Text style={styles.primaryText}>Rebook this service</Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}
