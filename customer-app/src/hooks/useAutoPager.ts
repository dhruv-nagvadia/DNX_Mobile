import { useCallback, useEffect, useRef, useState } from 'react';
import { NativeScrollEvent, NativeSyntheticEvent, ScrollView } from 'react-native';
import { useIsFocused } from '@react-navigation/native';

/**
 * Auto-advancing horizontal pager (banners, upcoming bookings…): moves to the
 * next full-width page every `intervalMs`, wrapping back to the first. It stops
 * while the user is touching/dragging it (and for one full interval after they
 * let go), and while the screen isn't focused. Dots read `index`.
 */
export function useAutoPager(count: number, pageWidth: number, intervalMs = 4500) {
  const ref = useRef<ScrollView>(null);
  const [index, setIndex] = useState(0);
  const indexRef = useRef(0);
  const pausedUntil = useRef(0);
  const focused = useIsFocused();

  const set = useCallback((i: number) => {
    indexRef.current = i;
    setIndex(i);
  }, []);

  // The list shrank (e.g. a booking was cancelled) — don't point past the end.
  useEffect(() => {
    if (index >= count && count > 0) {
      set(0);
      ref.current?.scrollTo({ x: 0, animated: false });
    }
  }, [count, index, set]);

  useEffect(() => {
    if (count < 2 || !focused || pageWidth <= 0) {
      return undefined;
    }
    const timer = setInterval(() => {
      if (Date.now() < pausedUntil.current) {
        return;
      }
      const next = (indexRef.current + 1) % count;
      ref.current?.scrollTo({ x: next * pageWidth, animated: true });
      set(next);
    }, intervalMs);
    return () => clearInterval(timer);
  }, [count, focused, pageWidth, intervalMs, set]);

  const pause = useCallback(() => {
    pausedUntil.current = Date.now() + intervalMs * 2;
  }, [intervalMs]);

  const onMomentumScrollEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (pageWidth > 0) {
        set(Math.round(e.nativeEvent.contentOffset.x / pageWidth));
      }
      pause();
    },
    [pageWidth, pause, set],
  );

  return {
    ref,
    index,
    pagerProps: {
      onScrollBeginDrag: pause,
      onMomentumScrollEnd,
      scrollEventThrottle: 16,
    },
  };
}
