import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StatusBar, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRoute, RouteProp, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { CalendarClock, CreditCard, RotateCcw, ShieldCheck, X } from 'lucide-react-native';

import { LINK, PAGE_BG } from '@/utils/modernTheme';
import { useAppDispatch } from '@/redux/hooks';
import { clearAppliedCoupon } from '@/redux/slices/couponSlice';
import {
  useCreateBookingMutation,
  useCancelBookingMutation,
  useCreatePaymentOrderMutation,
  useSimulatePaymentMutation,
  useVerifyPaymentMutation,
  useSyncPaymentMutation,
} from '@/redux/api/booking/bookingApi';
import { openRazorpayCheckout, simulatedPaymentAllowed } from '@/utils/razorpayCheckout';
import { ROUTES, RootStackParamList } from '@/navigation/routes';

import { StepList } from './parts';
import { styles } from './styles';
import { apiErrorMessage } from '@/utils/apiError';

type Stage = 'booking' | 'awaiting-payment' | 'confirming';
const STAGES: Stage[] = ['booking', 'awaiting-payment', 'confirming'];
type BookingSuccessOutcome = RootStackParamList[typeof ROUTES.BOOKING_SUCCESS]['outcome'];

/**
 * Runs the whole create-booking/pay flow (including opening Razorpay) from a
 * dedicated full screen instead of from inside the payment-method modal —
 * mirrors CheckoutProcessingScreen (the cart's equivalent) and for the same
 * reason: a native checkout sheet needs to open from a plain, fully-settled
 * screen, never mid-transition or from inside another modal.
 */
export default function BookingProcessingScreen() {
  const insets = useSafeAreaInsets();
  // Centered content: keep it clear of the status bar and the home indicator /
  // Android navigation bar (the app draws edge-to-edge).
  const safePad = { paddingTop: 32 + insets.top, paddingBottom: 32 + insets.bottom };
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { params } = useRoute<RouteProp<RootStackParamList, typeof ROUTES.BOOKING_PROCESSING>>();
  const {
    providerId,
    providerName,
    serviceIds,
    serviceName,
    startTime,
    method,
    couponCode,
    currency,
    serviceAddress,
  } = params;
  const dispatch = useAppDispatch();

  const [createBooking] = useCreateBookingMutation();
  const [cancelBooking] = useCancelBookingMutation();
  const [createPaymentOrder] = useCreatePaymentOrderMutation();
  const [simulatePayment] = useSimulatePaymentMutation();
  const [verifyPayment] = useVerifyPaymentMutation();
  const [syncPayment] = useSyncPaymentMutation();

  const [stage, setStageState] = useState<Stage>('booking');
  // What the unmount cleanup needs to know: which booking (if any) this screen
  // created, and whether it has been settled (paid / failed / already released).
  const stageRef = useRef<Stage>('booking');
  const createdIdRef = useRef<string | null>(null);
  const settledRef = useRef(false);
  const setStage = (next: Stage) => {
    stageRef.current = next;
    setStageState(next);
  };
  const [failure, setFailure] = useState<{
    title: string;
    message: string;
    buttonLabel: string;
    retry: 'reschedule' | 'summary';
  } | null>(null);

  const spin = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const spinLoop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 1100,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.08,
          duration: 650,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 650,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    spinLoop.start();
    pulseLoop.start();
    return () => {
      spinLoop.stop();
      pulseLoop.stop();
    };
  }, [spin, pulse]);

  useEffect(() => {
    let cancelled = false;

    const goToSuccess = (
      bookingId: string,
      amountMinor: number,
      amountPaidMinor: number,
      outcome: BookingSuccessOutcome,
    ) => {
      settledRef.current = true;
      navigation.replace(ROUTES.BOOKING_SUCCESS, {
        bookingId,
        providerName,
        serviceName,
        startTime,
        amountMinor,
        amountPaidMinor,
        currency,
        outcome,
      });
    };

    // Payment didn't go through (cancelled, or still unpaid per Razorpay) —
    // release the slot so it doesn't sit reserved-but-unpaid, and show the
    // same kind of clear failure state the cart's checkout uses, instead of
    // landing on a "booking done" screen with a payment-pending footnote.
    const failPayment = async (bookingId: string) => {
      settledRef.current = true;
      try {
        await cancelBooking({ id: bookingId, providerId }).unwrap();
      } catch {
        // Best-effort cleanup — still show the failure state either way.
      }
      if (!cancelled) {
        setFailure({
          title: 'Payment not completed',
          message:
            "Your booking wasn't confirmed because the payment didn't go through. Please try again.",
          buttonLabel: 'Back to booking summary',
          retry: 'summary',
        });
      }
    };

    const run = async () => {
      let created;
      try {
        created = await createBooking({
          providerId,
          serviceIds,
          startTime,
          paymentMethod: method,
          couponCode,
          serviceAddress,
        }).unwrap();
      } catch (err) {
        if (cancelled) {
          return;
        }
        const status = (err as { status?: number })?.status;
        const message = (err as { data?: { message?: string } })?.data?.message;
        if (status === 409) {
          setFailure({
            title: 'That slot was just taken',
            message: 'Please pick another time for your appointment.',
            buttonLabel: 'Pick another time',
            retry: 'reschedule',
          });
        } else if (status === 400 && message?.toLowerCase().includes('future')) {
          setFailure({
            title: 'This time has passed',
            message: 'Please pick another time for your appointment.',
            buttonLabel: 'Pick another time',
            retry: 'reschedule',
          });
        } else {
          setFailure({
            title: 'Could not book',
            message: apiErrorMessage(err),
            buttonLabel: 'Try again',
            retry: 'summary',
          });
        }
        return;
      }

      createdIdRef.current = created.id;
      if (cancelled) {
        // Left the screen while the booking was being created — give the slot straight back.
        if (method !== 'CASH') {
          settledRef.current = true;
          cancelBooking({ id: created.id, providerId }).catch(() => undefined);
        }
        return;
      }
      dispatch(clearAppliedCoupon(providerId));

      if (method === 'CASH') {
        goToSuccess(created.id, created.amountMinor ?? 0, 0, 'cash');
        return;
      }

      try {
        const order = await createPaymentOrder({ bookingId: created.id }).unwrap();
        if (cancelled) {
          return;
        }

        if (order.simulated) {
          if (!simulatedPaymentAllowed()) {
            // A hosted server must never skip the real checkout — treat it as a failed payment.
            await failPayment(created.id);
            return;
          }
          const res = await simulatePayment({ bookingId: created.id }).unwrap();
          goToSuccess(
            created.id,
            created.amountMinor ?? 0,
            order.amount,
            res.paymentStatus === 'PARTIAL' ? 'partial' : 'paid',
          );
          return;
        }

        setStage('awaiting-payment');
        const result = await openRazorpayCheckout(order);
        if (cancelled) {
          return;
        }

        if (!result) {
          // User dismissed the checkout sheet without paying.
          await failPayment(created.id);
          return;
        }

        setStage('confirming');
        try {
          const verified = await verifyPayment({
            bookingId: created.id,
            razorpayOrderId: result.razorpay_order_id,
            razorpayPaymentId: result.razorpay_payment_id,
            razorpaySignature: result.razorpay_signature,
          }).unwrap();
          if (cancelled) {
            return;
          }
          if (verified.paymentStatus !== 'PAID' && verified.paymentStatus !== 'PARTIAL') {
            // Only a confirmed payment becomes a confirmed booking.
            await failPayment(created.id);
            return;
          }
          goToSuccess(
            created.id,
            created.amountMinor ?? 0,
            order.amount,
            verified.paymentStatus === 'PARTIAL' ? 'partial' : 'paid',
          );
        } catch {
          // Fall back to a server-side check — the checkout sheet closing
          // with an error doesn't necessarily mean the payment didn't land.
          if (cancelled) {
            return;
          }
          try {
            const synced = await syncPayment({ bookingId: created.id }).unwrap();
            if (cancelled) {
              return;
            }
            if (synced.paymentStatus === 'PAID' || synced.paymentStatus === 'PARTIAL') {
              goToSuccess(
                created.id,
                created.amountMinor ?? 0,
                order.amount,
                synced.paymentStatus === 'PARTIAL' ? 'partial' : 'paid',
              );
            } else {
              await failPayment(created.id);
            }
          } catch {
            await failPayment(created.id);
          }
        }
      } catch {
        // The booking was created but the payment step itself failed to even
        // start (e.g. couldn't reach Razorpay) — same treatment as a
        // cancelled/failed payment.
        await failPayment(created.id);
      }
    };

    // Don't open Razorpay until this screen's own enter transition has fully
    // settled — presenting a native modal mid-transition can fail to appear
    // at all. A fallback timer covers the rare case `transitionEnd` never fires.
    let started = false;
    const start = () => {
      if (started) {
        return;
      }
      started = true;
      run();
    };
    const unsubscribe = navigation.addListener('transitionEnd', (e) => {
      if (!e.data.closing) {
        start();
      }
    });
    const fallback = setTimeout(start, 500);

    return () => {
      cancelled = true;
      unsubscribe();
      clearTimeout(fallback);
      // Backed out before paying (Back button / swipe): the booking only exists
      // as a hidden slot hold, so release it now instead of leaving the slot
      // greyed out until the hold times out. Not once payment is being confirmed.
      const heldId = createdIdRef.current;
      if (
        heldId &&
        method !== 'CASH' &&
        !settledRef.current &&
        stageRef.current !== 'confirming'
      ) {
        settledRef.current = true;
        cancelBooking({ id: heldId, providerId }).catch(() => undefined);
      }
    };
    // Runs exactly once — `params` is a one-time snapshot taken when a
    // payment method was chosen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (failure) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor={PAGE_BG} />
        <View style={[styles.content, safePad]}>
          <View style={styles.errorWrap}>
            <View style={styles.errorGlow} />
            <View style={styles.errorBadge}>
              <X size={46} color="#FFFFFF" strokeWidth={3} />
            </View>
          </View>
          <Text style={styles.title} accessibilityRole="header">
            {failure.title}
          </Text>
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>{failure.message}</Text>
          </View>
          <View style={styles.actions}>
            <TouchableOpacity
              style={styles.primaryBtn}
              activeOpacity={0.9}
              accessibilityRole="button"
              onPress={() =>
                failure.retry === 'reschedule'
                  ? navigation.popTo(
                      ROUTES.PROVIDER_DETAILS,
                      { providerId, name: providerName, rescheduleServiceIds: serviceIds },
                      { merge: true },
                    )
                  : navigation.goBack()
              }
            >
              {failure.retry === 'reschedule' ? (
                <CalendarClock size={20} color="#FFFFFF" strokeWidth={2} />
              ) : (
                <RotateCcw size={20} color="#FFFFFF" strokeWidth={2} />
              )}
              <Text style={styles.primaryBtnText}>{failure.buttonLabel}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  const spinDeg = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const label =
    stage === 'booking'
      ? 'Creating your booking…'
      : stage === 'awaiting-payment'
        ? 'Waiting for payment…'
        : 'Confirming your payment…';
  // Pay-now bookings go through three phases; cash ones only the first.
  const stepIndex = STAGES.indexOf(stage);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={PAGE_BG} />
      <View style={[styles.content, safePad]}>
        <View style={styles.spinnerWrap} accessibilityRole="progressbar" accessibilityLabel={label}>
          <View style={styles.glow} />
          <Animated.View style={[styles.ring, { transform: [{ rotate: spinDeg }] }]} />
          <Animated.View style={[styles.badge, { transform: [{ scale: pulse }] }]}>
            {stage === 'booking' ? (
              <CalendarClock size={34} color={LINK} strokeWidth={1.9} />
            ) : (
              <CreditCard size={34} color={LINK} strokeWidth={1.9} />
            )}
          </Animated.View>
        </View>

        <Text style={styles.title} accessibilityLiveRegion="polite">
          {label}
        </Text>
        <Text style={styles.subtitle}>
          {serviceName} at {providerName}
        </Text>

        {method !== 'CASH' && (
          <StepList
            steps={['Creating your booking', 'Completing payment', 'Confirming payment']}
            current={stepIndex}
          />
        )}

        <View style={styles.note}>
          <ShieldCheck size={15} color="#64748B" strokeWidth={2} />
          <Text style={styles.noteText}>Please don't close the app during this step.</Text>
        </View>
      </View>
    </View>
  );
}
