import { createApi } from '@reduxjs/toolkit/query/react';
import { axiosBaseQuery } from '@/api/apiConfigs';
import { endpoints } from '@/api/APIUtils';
import { ApiEnvelope } from '../types';
import {
  Business,
  BusinessBooking,
  BusinessOrder,
  BookingStatus,
  DashboardBooking,
  DateHour,
  DateHourInput,
  BusinessHour,
  OrderStatus,
  PaymentStatus,
  UpdateBusinessRequest,
  Service,
  ServiceInput,
  Product,
  ProductInput,
  AdjustStockInput,
  StockAdjustment,
  ProductReview,
  OwnerProductReview,
  Coupon,
  CouponInput,
  BusinessReview,
  Earnings,
  EarningsParams,
} from './types';

/**
 * My businesses, bookings, and orders — mirrors
 * `frontend/src/redux/api/provider/providerApi.ts` (same backend, same
 * endpoints). Catalog (services/products/stock), coupons, reviews, and
 * earnings get their own domain files in later phases.
 */
export const businessApi = createApi({
  reducerPath: 'businessApi',
  baseQuery: axiosBaseQuery(),
  tagTypes: [
    'MyBusinesses',
    'MyBusiness',
    'MyBusinessBookings',
    'AllBookings',
    'MyOrders',
    'DateHours',
    'Coupons',
    'BusinessReviews',
    'MyEarnings',
    'StockAdjustments',
    'AllCoupons',
    'AllReviews',
    'AllProductReviews',
  ],
  endpoints: (builder) => ({
    createBusiness: builder.mutation<Business, UpdateBusinessRequest>({
      query: (data) => ({ endpoint: endpoints.myBusinesses, method: 'post', data }),
      transformResponse: (res: ApiEnvelope<Business>) => res.data,
      invalidatesTags: ['MyBusinesses'],
    }),

    getMyBusinesses: builder.query<Business[], void>({
      query: () => ({ endpoint: endpoints.myBusinesses, method: 'get' }),
      transformResponse: (res: ApiEnvelope<Business[]>) => res.data,
      providesTags: ['MyBusinesses'],
    }),

    getMyBusiness: builder.query<Business, string>({
      query: (id) => ({ endpoint: endpoints.myBusinessById(id), method: 'get' }),
      transformResponse: (res: ApiEnvelope<Business>) => res.data,
      providesTags: (_r, _e, id) => [{ type: 'MyBusiness', id }],
    }),

    updateBusiness: builder.mutation<Business, { id: string; data: UpdateBusinessRequest }>({
      query: ({ id, data }) => ({ endpoint: endpoints.myBusinessById(id), method: 'patch', data }),
      transformResponse: (res: ApiEnvelope<Business>) => res.data,
      invalidatesTags: (_r, _e, { id }) => [{ type: 'MyBusiness', id }, 'MyBusinesses'],
    }),

    /** After a rejection: send the business back to Saral for another review. */
    resubmitBusiness: builder.mutation<Business, string>({
      query: (id) => ({ endpoint: endpoints.myBusinessResubmit(id), method: 'post' }),
      transformResponse: (res: ApiEnvelope<Business>) => res.data,
      invalidatesTags: (_r, _e, id) => [{ type: 'MyBusiness', id }, 'MyBusinesses'],
    }),

    /** Reorders/removes gallery images (cover = index 0) — same endpoint as upload, just PUT + a plain array body. */
    setBusinessImages: builder.mutation<Business, { id: string; images: string[] }>({
      query: ({ id, images }) => ({ endpoint: endpoints.myBusinessImages(id), method: 'put', data: { images } }),
      transformResponse: (res: ApiEnvelope<Business>) => res.data,
      invalidatesTags: (_r, _e, { id }) => [{ type: 'MyBusiness', id }, 'MyBusinesses'],
    }),

    /** Uploads new gallery images (multipart/form-data, `images` field per file). */
    uploadBusinessImages: builder.mutation<Business, { id: string; formData: FormData }>({
      query: ({ id, formData }) => ({ endpoint: endpoints.myBusinessImages(id), method: 'post', data: formData }),
      transformResponse: (res: ApiEnvelope<Business>) => res.data,
      invalidatesTags: (_r, _e, { id }) => [{ type: 'MyBusiness', id }, 'MyBusinesses'],
    }),

    getBusinessBookings: builder.query<BusinessBooking[], string>({
      query: (id) => ({ endpoint: endpoints.myBusinessBookings(id), method: 'get' }),
      transformResponse: (res: ApiEnvelope<BusinessBooking[]>) => res.data,
      providesTags: (_r, _e, id) => [{ type: 'MyBusinessBookings', id }],
    }),

    /** Cross-business — every booking across every one of my businesses, in one call. */
    getAllMyBookings: builder.query<DashboardBooking[], void>({
      query: () => ({ endpoint: endpoints.myAllBookings, method: 'get' }),
      transformResponse: (res: ApiEnvelope<DashboardBooking[]>) => res.data,
      providesTags: ['AllBookings'],
    }),

    /** Cross-business — every order across every one of my STORE businesses. */
    getMyOrders: builder.query<BusinessOrder[], void>({
      query: () => ({ endpoint: endpoints.myOrders, method: 'get' }),
      transformResponse: (res: ApiEnvelope<BusinessOrder[]>) => res.data,
      providesTags: ['MyOrders'],
    }),

    updateOrderStatus: builder.mutation<
      BusinessOrder,
      { orderId: string; businessId: string; status: OrderStatus; reason?: string }
    >({
      query: ({ orderId, status, reason }) => ({
        endpoint: endpoints.myOrder(orderId),
        method: 'patch',
        data: { status, reason },
      }),
      transformResponse: (res: ApiEnvelope<BusinessOrder>) => res.data,
      invalidatesTags: (_r, _e, { businessId }) => ['MyOrders', 'MyEarnings', { type: 'MyBusiness', id: businessId }],
    }),

    collectOrderPayment: builder.mutation<BusinessOrder, { orderId: string }>({
      query: ({ orderId }) => ({ endpoint: endpoints.myOrderCollect(orderId), method: 'post' }),
      transformResponse: (res: ApiEnvelope<BusinessOrder>) => res.data,
      invalidatesTags: ['MyOrders', 'MyEarnings'],
    }),

    updateBookingStatus: builder.mutation<
      BusinessBooking,
      { id: string; bookingId: string; status: BookingStatus; reason?: string }
    >({
      query: ({ id, bookingId, status, reason }) => ({
        endpoint: endpoints.myBusinessBooking(id, bookingId),
        method: 'patch',
        data: { status, reason },
      }),
      transformResponse: (res: ApiEnvelope<BusinessBooking>) => res.data,
      invalidatesTags: (_r, _e, { id }) => [{ type: 'MyBusinessBookings', id }, 'AllBookings', 'MyEarnings'],
    }),

    collectBookingPayment: builder.mutation<
      { bookingId: string; paymentStatus: PaymentStatus; amountPaidMinor: number },
      { id: string; bookingId: string }
    >({
      query: ({ id, bookingId }) => ({
        endpoint: endpoints.myBusinessBookingCollect(id, bookingId),
        method: 'post',
      }),
      transformResponse: (
        res: ApiEnvelope<{ bookingId: string; paymentStatus: PaymentStatus; amountPaidMinor: number }>,
      ) => res.data,
      invalidatesTags: (_r, _e, { id }) => [{ type: 'MyBusinessBookings', id }, 'AllBookings', 'MyEarnings'],
    }),

    decideBookingRefund: builder.mutation<
      unknown,
      { id: string; bookingId: string; decision: 'APPROVE' | 'DECLINE'; reason?: string }
    >({
      query: ({ id, bookingId, decision, reason }) => ({
        endpoint: endpoints.myBusinessBookingRefund(id, bookingId),
        method: 'post',
        data: { decision, reason },
      }),
      invalidatesTags: (_r, _e, { id }) => [{ type: 'MyBusinessBookings', id }, 'AllBookings', 'MyEarnings'],
    }),

    setBusinessHours: builder.mutation<Business, { id: string; hours: BusinessHour[] }>({
      query: ({ id, hours }) => ({ endpoint: endpoints.myBusinessHours(id), method: 'put', data: { hours } }),
      transformResponse: (res: ApiEnvelope<Business>) => res.data,
      invalidatesTags: (_r, _e, { id }) => [{ type: 'MyBusiness', id }, 'MyBusinesses'],
    }),

    getDateHours: builder.query<DateHour[], { id: string; from: string; to: string }>({
      query: ({ id, from, to }) => ({
        endpoint: endpoints.myBusinessDateHours(id),
        method: 'get',
        params: { from, to },
      }),
      transformResponse: (res: ApiEnvelope<DateHour[]>) => res.data,
      providesTags: (_r, _e, { id }) => [{ type: 'DateHours', id }],
    }),

    setDateHour: builder.mutation<DateHour, { id: string; data: DateHourInput }>({
      query: ({ id, data }) => ({ endpoint: endpoints.myBusinessDateHours(id), method: 'put', data }),
      transformResponse: (res: ApiEnvelope<DateHour>) => res.data,
      invalidatesTags: (_r, _e, { id }) => [{ type: 'DateHours', id }],
    }),

    deleteDateHour: builder.mutation<{ date: string }, { id: string; date: string }>({
      query: ({ id, date }) => ({ endpoint: `${endpoints.myBusinessDateHours(id)}/${date}`, method: 'delete' }),
      transformResponse: (res: ApiEnvelope<{ date: string }>) => res.data,
      invalidatesTags: (_r, _e, { id }) => [{ type: 'DateHours', id }],
    }),

    // ── Services (SERVICE businesses) — Service[] is embedded on Business,
    // so invalidating MyBusiness/MyBusinesses is enough to refresh the list. ──
    createService: builder.mutation<Service, { businessId: string; data: ServiceInput }>({
      query: ({ businessId, data }) => ({ endpoint: endpoints.businessServices(businessId), method: 'post', data }),
      transformResponse: (res: ApiEnvelope<Service>) => res.data,
      invalidatesTags: (_r, _e, { businessId }) => [{ type: 'MyBusiness', id: businessId }, 'MyBusinesses'],
    }),

    updateService: builder.mutation<
      Service,
      { businessId: string; serviceId: string; data: Partial<ServiceInput> & { isActive?: boolean } }
    >({
      query: ({ businessId, serviceId, data }) => ({
        endpoint: endpoints.businessService(businessId, serviceId),
        method: 'patch',
        data,
      }),
      transformResponse: (res: ApiEnvelope<Service>) => res.data,
      invalidatesTags: (_r, _e, { businessId }) => [{ type: 'MyBusiness', id: businessId }, 'MyBusinesses'],
    }),

    deleteService: builder.mutation<null, { businessId: string; serviceId: string }>({
      query: ({ businessId, serviceId }) => ({
        endpoint: endpoints.businessService(businessId, serviceId),
        method: 'delete',
      }),
      invalidatesTags: (_r, _e, { businessId }) => [{ type: 'MyBusiness', id: businessId }, 'MyBusinesses'],
    }),

    // ── Products & stock (STORE businesses) ──────────────────────────────
    createProduct: builder.mutation<Product, { businessId: string; data: ProductInput }>({
      query: ({ businessId, data }) => ({ endpoint: endpoints.businessProducts(businessId), method: 'post', data }),
      transformResponse: (res: ApiEnvelope<Product>) => res.data,
      invalidatesTags: (_r, _e, { businessId }) => [{ type: 'MyBusiness', id: businessId }, 'MyBusinesses'],
    }),

    updateProduct: builder.mutation<
      Product,
      { businessId: string; productId: string; data: Partial<ProductInput> & { isActive?: boolean } }
    >({
      query: ({ businessId, productId, data }) => ({
        endpoint: endpoints.businessProduct(businessId, productId),
        method: 'patch',
        data,
      }),
      transformResponse: (res: ApiEnvelope<Product>) => res.data,
      invalidatesTags: (_r, _e, { businessId }) => [{ type: 'MyBusiness', id: businessId }, 'MyBusinesses'],
    }),

    deleteProduct: builder.mutation<null, { businessId: string; productId: string }>({
      query: ({ businessId, productId }) => ({
        endpoint: endpoints.businessProduct(businessId, productId),
        method: 'delete',
      }),
      invalidatesTags: (_r, _e, { businessId }) => [{ type: 'MyBusiness', id: businessId }, 'MyBusinesses'],
    }),

    /** Stock change history for one business, newest first. */
    getStockAdjustments: builder.query<
      StockAdjustment[],
      { businessId: string; limit?: number; productId?: string }
    >({
      query: ({ businessId, limit, productId }) => ({
        endpoint: endpoints.businessStockAdjustments(businessId),
        method: 'get',
        params: { ...(limit ? { limit } : {}), ...(productId ? { productId } : {}) },
      }),
      transformResponse: (res: ApiEnvelope<StockAdjustment[]>) => res.data,
      providesTags: (_r, _e, { businessId }) => [{ type: 'StockAdjustments', id: businessId }],
    }),

    /** One product's customer reviews, newest first. */
    getProductReviews: builder.query<ProductReview[], string>({
      query: (productId) => ({ endpoint: endpoints.productReviews(productId), method: 'get' }),
      transformResponse: (res: ApiEnvelope<ProductReview[]>) => res.data,
    }),

    adjustProductStock: builder.mutation<Product, { businessId: string; productId: string; data: AdjustStockInput }>({
      query: ({ businessId, productId, data }) => ({
        endpoint: endpoints.businessProductStock(businessId, productId),
        method: 'patch',
        data,
      }),
      transformResponse: (res: ApiEnvelope<Product>) => res.data,
      invalidatesTags: (_r, _e, { businessId }) => [
        { type: 'MyBusiness', id: businessId },
        'MyBusinesses',
        { type: 'StockAdjustments', id: businessId },
      ],
    }),

    setProductStockStatus: builder.mutation<Product, { businessId: string; productId: string; inStock: boolean }>({
      query: ({ businessId, productId, inStock }) => ({
        endpoint: endpoints.businessProductAvailability(businessId, productId),
        method: 'patch',
        data: { inStock },
      }),
      transformResponse: (res: ApiEnvelope<Product>) => res.data,
      invalidatesTags: (_r, _e, { businessId }) => [
        { type: 'MyBusiness', id: businessId },
        'MyBusinesses',
        { type: 'StockAdjustments', id: businessId },
      ],
    }),

    // ── Coupons — their own tag; unlike services/products they aren't
    // embedded on Business, so they don't invalidate MyBusiness. ──────────
    /** Every coupon across all businesses, each with `provider` (id + name). */
    getAllCoupons: builder.query<Coupon[], void>({
      query: () => ({ endpoint: endpoints.allCoupons, method: 'get' }),
      transformResponse: (res: ApiEnvelope<Coupon[]>) => res.data,
      providesTags: ['AllCoupons'],
    }),

    getCoupons: builder.query<Coupon[], string>({
      query: (businessId) => ({ endpoint: endpoints.businessCoupons(businessId), method: 'get' }),
      transformResponse: (res: ApiEnvelope<Coupon[]>) => res.data,
      providesTags: (_r, _e, businessId) => [{ type: 'Coupons', id: businessId }],
    }),

    createCoupon: builder.mutation<Coupon, { businessId: string; data: CouponInput }>({
      query: ({ businessId, data }) => ({ endpoint: endpoints.businessCoupons(businessId), method: 'post', data }),
      transformResponse: (res: ApiEnvelope<Coupon>) => res.data,
      invalidatesTags: (_r, _e, { businessId }) => [{ type: 'Coupons', id: businessId }, 'AllCoupons'],
    }),

    updateCoupon: builder.mutation<Coupon, { businessId: string; couponId: string; data: Partial<CouponInput> }>({
      query: ({ businessId, couponId, data }) => ({
        endpoint: endpoints.businessCoupon(businessId, couponId),
        method: 'patch',
        data,
      }),
      transformResponse: (res: ApiEnvelope<Coupon>) => res.data,
      invalidatesTags: (_r, _e, { businessId }) => [{ type: 'Coupons', id: businessId }, 'AllCoupons'],
    }),

    deleteCoupon: builder.mutation<{ id: string }, { businessId: string; couponId: string }>({
      query: ({ businessId, couponId }) => ({
        endpoint: endpoints.businessCoupon(businessId, couponId),
        method: 'delete',
      }),
      transformResponse: (res: ApiEnvelope<{ id: string }>) => res.data,
      invalidatesTags: (_r, _e, { businessId }) => [{ type: 'Coupons', id: businessId }, 'AllCoupons'],
    }),

    // ── Reviews — product-review replies aren't wired on the web either
    // (dead endpoint there), so only business-level reviews are ported. ────
    getBusinessReviews: builder.query<BusinessReview[], string>({
      query: (businessId) => ({ endpoint: endpoints.businessReviews(businessId), method: 'get' }),
      transformResponse: (res: ApiEnvelope<BusinessReview[]>) => res.data,
      providesTags: (_r, _e, businessId) => [{ type: 'BusinessReviews', id: businessId }],
    }),

    replyToReview: builder.mutation<BusinessReview, { businessId: string; reviewId: string; reply: string | null }>({
      query: ({ businessId, reviewId, reply }) => ({
        endpoint: endpoints.businessReviewReply(businessId, reviewId),
        method: 'patch',
        data: { reply },
      }),
      transformResponse: (res: ApiEnvelope<BusinessReview>) => res.data,
      invalidatesTags: (_r, _e, { businessId }) => [{ type: 'BusinessReviews', id: businessId }, 'AllReviews'],
    }),

    /** Every business review across all of the owner's businesses. */
    getAllReviews: builder.query<BusinessReview[], void>({
      query: () => ({ endpoint: endpoints.allReviews, method: 'get' }),
      transformResponse: (res: ApiEnvelope<BusinessReview[]>) => res.data,
      providesTags: ['AllReviews'],
    }),

    /** Every product review across all of the owner's stores. */
    getAllProductReviews: builder.query<OwnerProductReview[], void>({
      query: () => ({ endpoint: endpoints.allProductReviews, method: 'get' }),
      transformResponse: (res: ApiEnvelope<OwnerProductReview[]>) => res.data,
      providesTags: ['AllProductReviews'],
    }),

    /** Reply to (or clear the reply on) a product review. */
    replyToProductReview: builder.mutation<
      OwnerProductReview,
      { businessId: string; productId: string; reviewId: string; reply: string | null }
    >({
      query: ({ businessId, productId, reviewId, reply }) => ({
        endpoint: endpoints.businessProductReviewReply(businessId, productId, reviewId),
        method: 'patch',
        data: { reply },
      }),
      transformResponse: (res: ApiEnvelope<OwnerProductReview>) => res.data,
      invalidatesTags: ['AllProductReviews'],
    }),

    getMyEarnings: builder.query<Earnings, EarningsParams | void>({
      query: (params) => ({ endpoint: endpoints.myEarnings, method: 'get', params: params ?? undefined }),
      transformResponse: (res: ApiEnvelope<Earnings>) => res.data,
      providesTags: ['MyEarnings'],
    }),

    deleteBusiness: builder.mutation<null, string>({
      query: (id) => ({ endpoint: endpoints.myBusinessById(id), method: 'delete' }),
      invalidatesTags: ['MyBusinesses'],
    }),
  }),
});

export const {
  useCreateBusinessMutation,
  useGetMyBusinessesQuery,
  useGetMyBusinessQuery,
  useUpdateBusinessMutation,
  useResubmitBusinessMutation,
  useSetBusinessImagesMutation,
  useUploadBusinessImagesMutation,
  useDeleteBusinessMutation,
  useGetBusinessBookingsQuery,
  useGetAllMyBookingsQuery,
  useGetMyOrdersQuery,
  useUpdateOrderStatusMutation,
  useCollectOrderPaymentMutation,
  useUpdateBookingStatusMutation,
  useCollectBookingPaymentMutation,
  useDecideBookingRefundMutation,
  useSetBusinessHoursMutation,
  useGetDateHoursQuery,
  useSetDateHourMutation,
  useDeleteDateHourMutation,
  useCreateServiceMutation,
  useUpdateServiceMutation,
  useDeleteServiceMutation,
  useCreateProductMutation,
  useUpdateProductMutation,
  useDeleteProductMutation,
  useGetStockAdjustmentsQuery,
  useGetProductReviewsQuery,
  useAdjustProductStockMutation,
  useSetProductStockStatusMutation,
  useGetAllCouponsQuery,
  useGetCouponsQuery,
  useCreateCouponMutation,
  useUpdateCouponMutation,
  useDeleteCouponMutation,
  useGetBusinessReviewsQuery,
  useGetAllReviewsQuery,
  useGetAllProductReviewsQuery,
  useReplyToProductReviewMutation,
  useReplyToReviewMutation,
  useGetMyEarningsQuery,
} = businessApi;
