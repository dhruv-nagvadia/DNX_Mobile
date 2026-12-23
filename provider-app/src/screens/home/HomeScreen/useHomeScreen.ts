import { useCallback, useMemo, useState } from 'react';

import { useAppSelector } from '@/redux/hooks';
import {
  useGetAllCouponsQuery,
  useGetAllMyBookingsQuery,
  useGetMyBusinessesQuery,
  useGetMyEarningsQuery,
  useGetMyOrdersQuery,
} from '@/redux/api/business/businessApi';
import { Business, DashboardBooking, BusinessOrder } from '@/redux/api/business/types';
import { periodRange } from '@/screens/earnings/EarningsScreen/helpers';
import { stockLevel } from '@/utils/units';

import { AttentionItem, LowStockItem } from './types';

/**
 * Ports `frontend/src/pages/provider/DashboardPage/useDashboard.ts` 1:1 — same
 * aggregation logic, same two cross-business endpoints (no per-business
 * filtering; the web dashboard has no "active business" concept either, it
 * always shows everything across every business at once).
 */
const outstanding = (b: DashboardBooking) => b.amountMinor - (b.amountPaidMinor ?? 0);

const needsCollection = (b: DashboardBooking) =>
  b.status !== 'CANCELLED' &&
  (b.paymentMethod === 'CASH' || b.paymentMethod === 'PARTIAL') &&
  b.paymentStatus !== 'PAID' &&
  b.paymentStatus !== 'REFUNDED' &&
  outstanding(b) > 0;

const orderOutstanding = (o: BusinessOrder) => o.amountMinor - (o.amountPaidMinor ?? 0);
const orderNeedsCollection = (o: BusinessOrder) =>
  o.status !== 'CANCELLED' &&
  (o.paymentMethod === 'CASH' || o.paymentMethod === 'PARTIAL') &&
  o.paymentStatus !== 'PAID' &&
  o.paymentStatus !== 'REFUNDED' &&
  orderOutstanding(o) > 0;

const isOpenOrder = (o: BusinessOrder) =>
  o.status === 'PENDING' || o.status === 'CONFIRMED' || o.status === 'READY';

const productStockLevel = (stockQty: number, stepQty: number, unlimitedStock?: boolean) =>
  unlimitedStock ? (stockQty <= 0 ? 'out' : 'ok') : stockLevel(stockQty, stepQty);

function deriveLowStock(businesses: Business[]): LowStockItem[] {
  const items: LowStockItem[] = [];
  businesses.forEach((b) => {
    (b.products ?? []).forEach((p) => {
      if (p.isActive === false) return;
      const level = productStockLevel(p.stockQty, p.stepQty, p.unlimitedStock);
      if (level === 'ok') return;
      items.push({ product: p, businessId: b.id, businessName: b.businessName, level });
    });
  });
  return items
    .sort((a, b) => {
      if (a.level !== b.level) return a.level === 'out' ? -1 : 1;
      return a.product.stockQty - b.product.stockQty;
    })
    .slice(0, 6);
}

export function useHomeScreen() {
  const currentUser = useAppSelector((state) => state.user.currentUser);
  const [refreshing, setRefreshing] = useState(false);

  const businesses = useGetMyBusinessesQuery();
  const bookingsQuery = useGetAllMyBookingsQuery();
  const ordersQuery = useGetMyOrdersQuery();

  const bookingsData = bookingsQuery.data;
  const ordersData = ordersQuery.data;
  const businessesData = businesses.data;

  // "You earn this month" comes from the same Earnings ledger as the Earnings screen, so the two
  // always agree: only finished sales, counted on the day they finished, after Saral's commission and
  // the online payment fee, in exact paise. The same stretch of last month drives the trend line.
  const monthRange = useMemo(() => periodRange('month'), []);
  const earnedQuery = useGetMyEarningsQuery(
    { from: monthRange.from, to: monthRange.to },
    { refetchOnMountOrArgChange: true },
  );
  const earnedBeforeQuery = useGetMyEarningsQuery(
    { from: monthRange.prevFrom, to: monthRange.prevTo },
    { refetchOnMountOrArgChange: true },
  );
  const earnedThisMonth = earnedQuery.data ? earnedQuery.data.summary.netMinor : null;
  const earnedLastMonth = earnedBeforeQuery.data ? earnedBeforeQuery.data.summary.netMinor : null;
  // null = nothing to compare (the UI shows no trend line rather than a misleading 0%/Infinity%).
  const monthTrendPct =
    earnedThisMonth !== null && earnedLastMonth !== null && earnedLastMonth > 0
      ? ((earnedThisMonth - earnedLastMonth) / earnedLastMonth) * 100
      : null;
  const isNewMonthTrend =
    earnedThisMonth !== null && earnedLastMonth !== null && earnedLastMonth <= 0 && earnedThisMonth > 0;

  const hasStore = useMemo(() => (businessesData ?? []).some((b) => b.type === 'STORE'), [businessesData]);
  const lowStock = useMemo(() => deriveLowStock(businessesData ?? []), [businessesData]);

  const derived = useMemo(() => {
    const bookings = bookingsData ?? [];
    const orders = ordersData ?? [];
    const now = Date.now();
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date(todayStart);
    todayEnd.setDate(todayEnd.getDate() + 1);

    const active = bookings.filter((b) => b.status !== 'CANCELLED');

    const todays = active
      .filter((b) => {
        const t = new Date(b.startTime).getTime();
        return t >= todayStart.getTime() && t < todayEnd.getTime();
      })
      .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

    const upcomingCount = active.filter((b) => new Date(b.endTime).getTime() >= now).length;

    const byStart = (a: AttentionItem, b: AttentionItem) =>
      new Date(a.booking.startTime).getTime() - new Date(b.booking.startTime).getTime();
    // Late-cancel refund requests are CANCELLED bookings, so they are not in `active`.
    const refundRequests: AttentionItem[] = bookings
      .filter((b) => b.refundRequestStatus === 'REQUESTED')
      .map((b) => ({ booking: b, confirm: false, collect: false, refund: true, due: b.amountPaidMinor ?? 0 }))
      .sort(byStart);
    const attention: AttentionItem[] = [
      ...refundRequests,
      ...active
        .map((b) => ({
          booking: b,
          confirm: b.status === 'PENDING',
          collect: needsCollection(b),
          refund: false,
          due: outstanding(b),
        }))
        .filter((i) => i.confirm || i.collect)
        .sort(byStart),
    ];

    const openOrders = orders
      .filter(isOpenOrder)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    const orderAttentionCount = orders.filter((o) => o.status === 'PENDING' || orderNeedsCollection(o)).length;

    return {
      todays,
      upcomingCount,
      attention,
      openOrders,
      openOrdersCount: openOrders.length,
      needsActionCount: attention.length + orderAttentionCount,
      currency: bookings[0]?.currency ?? orders[0]?.currency ?? 'INR',
    };
  }, [bookingsData, ordersData]);

  // Offers quick card: live offers = switched on, not expired, not used up.
  const couponsQuery = useGetAllCouponsQuery();
  const couponsData = couponsQuery.data;
  const activeOffersCount = useMemo(() => {
    const now = Date.now();
    return (couponsData ?? []).filter(
      (c) =>
        c.isActive &&
        !(c.expiresAt && new Date(c.expiresAt).getTime() < now) &&
        !(c.usageLimit != null && c.usedCount >= c.usageLimit),
    ).length;
  }, [couponsData]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([
      businesses.refetch(),
      bookingsQuery.refetch(),
      ordersQuery.refetch(),
      couponsQuery.refetch(),
      earnedQuery.refetch(),
      earnedBeforeQuery.refetch(),
    ]).finally(() => setRefreshing(false));
  }, [businesses, bookingsQuery, ordersQuery, couponsQuery, earnedQuery, earnedBeforeQuery]);

  return {
    currentUser,
    businesses: businesses.data ?? [],
    hasBusinesses: (businesses.data?.length ?? 0) > 0,
    isLoading: businesses.isLoading || bookingsQuery.isLoading || ordersQuery.isLoading,
    hasStore,
    lowStock,
    activeOffersCount,
    totalOffersCount: couponsData?.length ?? 0,
    refreshing,
    refresh,
    earnedThisMonth,
    monthTrendPct,
    isNewMonthTrend,
    ...derived,
  };
}
