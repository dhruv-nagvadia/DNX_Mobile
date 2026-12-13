import { useCallback, useRef } from 'react';
import { LayoutChangeEvent, ScrollView } from 'react-native';

/**
 * Lets the "N reviews" chip at the top of a business page scroll down to the
 * Reviews section at the bottom. Both blocks report their position with
 * onLayout, so no measuring happens at tap time and it works on both platforms.
 */
export function useScrollToReviews() {
  const scrollRef = useRef<ScrollView>(null);
  const bodyY = useRef(0);
  const reviewsY = useRef<number | null>(null);

  const onBodyLayout = useCallback((e: LayoutChangeEvent) => {
    bodyY.current = e.nativeEvent.layout.y;
  }, []);

  const onReviewsLayout = useCallback((e: LayoutChangeEvent) => {
    reviewsY.current = e.nativeEvent.layout.y;
  }, []);

  const scrollToReviews = useCallback(() => {
    if (reviewsY.current == null) {
      return;
    }
    scrollRef.current?.scrollTo({ y: Math.max(0, bodyY.current + reviewsY.current - 12), animated: true });
  }, []);

  return { scrollRef, onBodyLayout, onReviewsLayout, scrollToReviews };
}
