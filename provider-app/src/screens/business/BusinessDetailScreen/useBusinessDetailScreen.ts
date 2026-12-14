import { useMemo } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';

import {
  useDeleteBusinessMutation,
  useGetBusinessReviewsQuery,
  useGetMyBusinessQuery,
  useResubmitBusinessMutation,
} from '@/redux/api/business/businessApi';
import { Trash2 } from 'lucide-react-native';
import { useConfirm } from '@/components/ConfirmDialog';
import { ROUTES } from '@/navigation/routes';
import { apiErrorMessage } from '@/utils/apiError';

import { BusinessDetailNavigationProp, BusinessDetailRouteProp } from './types';

const RECENT_REVIEWS_LIMIT = 2;

export function useBusinessDetailScreen() {
  const route = useRoute<BusinessDetailRouteProp>();
  const navigation = useNavigation<BusinessDetailNavigationProp>();
  const { confirm, notify } = useConfirm();
  const { businessId } = route.params;

  const { data: business, isLoading, isFetching, refetch } = useGetMyBusinessQuery(businessId);
  const [deleteBusiness, { isLoading: deleting }] = useDeleteBusinessMutation();
  const [resubmitBusiness, { isLoading: resubmitting }] = useResubmitBusinessMutation();
  const { data: reviews = [] } = useGetBusinessReviewsQuery(businessId, { skip: !business || business.ratingCount === 0 });

  const recentReviews = useMemo(
    () =>
      [...reviews]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, RECENT_REVIEWS_LIMIT),
    [reviews],
  );

  // Businesses with no `type` set behave as SERVICE (mirrors the web form's default).
  // SERVICES-ONLY: product businesses disabled for launch — restore the line below and drop the `false` one
  // const isStore = business?.type === 'STORE';
  const isStore = false; // SERVICES-ONLY

  /** After a rejection: the owner has fixed what was asked and sends the business back for review. */
  const resubmit = async () => {
    try {
      await resubmitBusiness(businessId).unwrap();
      notify({
        title: 'Sent for review',
        message: "We'll let you know as soon as Saral has looked at it.",
        tone: 'success',
      });
    } catch (err) {
      notify({ title: 'Could not resubmit', message: apiErrorMessage(err, 'Please try again.'), tone: 'danger' });
    }
  };

  const confirmDelete = async () => {
    if (!business) {
      return;
    }
    const ok = await confirm({
      title: `Delete "${business.businessName}"?`,
      message:
        'This permanently removes the business, its services or products, and its booking/order history. This cannot be undone.',
      confirmText: 'Delete',
      tone: 'danger',
      icon: Trash2,
    });
    if (!ok) {
      return;
    }
    try {
      await deleteBusiness(businessId).unwrap();
      navigation.goBack();
    } catch {
      notify({ title: 'Could not delete the business', message: 'Please try again.', tone: 'danger' });
    }
  };

  return {
    business,
    isStore,
    isLoading,
    refreshing: isFetching,
    deleting,
    resubmit,
    resubmitting,
    recentReviews,
    refresh: refetch,
    goToHours: () => navigation.navigate(ROUTES.BUSINESS_HOURS, { businessId }),
    goToCalendar: () => navigation.navigate(ROUTES.BUSINESS_CALENDAR, { businessId }),
    goToPhotos: () => navigation.navigate(ROUTES.BUSINESS_PHOTOS, { businessId }),
    goToBookingsOrders: () =>
      navigation.navigate(ROUTES.BOOKINGS_ORDERS, { businessId, tab: isStore ? 'orders' : 'bookings' }),
    goToEdit: () => navigation.navigate(ROUTES.BUSINESS_EDIT, { businessId }),
    goToServices: () => navigation.navigate(ROUTES.SERVICES, { businessId }),
    goToProducts: () => navigation.navigate(ROUTES.PRODUCTS, { businessId }),
    goToStock: () => navigation.navigate(ROUTES.STOCK, { businessId }),
    goToCoupons: () => navigation.navigate(ROUTES.COUPONS, { businessId }),
    goToReviews: () => navigation.navigate(ROUTES.REVIEWS, { businessId }),
    confirmDelete,
    goBack: () => navigation.goBack(),
  };
}
