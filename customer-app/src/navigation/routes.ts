/** Route name constants — never use raw string route names. */
export const ROUTES = {
  SPLASH: 'SplashScreen',
  ONBOARDING: 'OnboardingScreen',
  LOGIN: 'LoginScreen',
  REGISTER: 'RegisterScreen',
  FORGOT_PASSWORD: 'ForgotPasswordScreen',
  TABS: 'Tabs',
  HOME: 'HomeScreen',
  BOOKINGS: 'BookingsScreen',
  BOOKING_DETAILS: 'BookingDetailsScreen',
  REMINDERS: 'RemindersScreen',
  ADD_REMINDER: 'AddReminderScreen',
  PROFILE: 'ProfileScreen',
  CATEGORY: 'CategoryScreen',
  ALL_CATEGORIES: 'AllCategoriesScreen',
  PRODUCT_TYPE: 'ProductTypeScreen',
  ALL_PRODUCT_TYPES: 'AllProductTypesScreen',
  ALL_BUSINESSES: 'AllBusinessesScreen',
  ALL_SERVICES: 'AllServicesScreen',
  PROVIDER_LIST: 'ProviderListScreen',
  PROVIDER_DETAILS: 'ProviderDetailsScreen',
  SELECT_SERVICES: 'SelectServicesScreen',
  BOOKING_SUMMARY: 'BookingSummaryScreen',
  BOOKING_PROCESSING: 'BookingProcessingScreen',
  BOOKING_SUCCESS: 'BookingSuccessScreen',
  COUPONS: 'CouponsScreen',
  LOCATION_PICKER: 'LocationPickerScreen',
  GALLERY: 'GalleryScreen',
  SEARCH: 'SearchScreen',
  REVIEWS: 'ReviewsScreen',
  PROVIDER_PRODUCTS: 'ProviderProductsScreen',
  ACCOUNT: 'AccountScreen',
  CART: 'CartScreen',
  PRODUCT_DETAILS: 'ProductDetailScreen',
  ORDER_DETAILS: 'OrderDetailScreen',
  CHECKOUT_PROCESSING: 'CheckoutProcessingScreen',
  ORDER_SUCCESS: 'OrderSuccessScreen',
  NOTIFICATIONS: 'NotificationsScreen',
  ADDRESSES: 'AddressesScreen',
  ADD_ADDRESS: 'AddAddressScreen',
  PRIVACY_POLICY: 'PrivacyPolicyScreen',
  TERMS: 'TermsScreen',
  REFUND_POLICY: 'RefundPolicyScreen',
  HELP_SUPPORT: 'HelpSupportScreen',
  ABOUT: 'AboutScreen',
} as const;

/** Type-safe params for every route. `undefined` = no params. */
export type RootStackParamList = {
  [ROUTES.SPLASH]: undefined;
  [ROUTES.ONBOARDING]: undefined;
  [ROUTES.LOGIN]: undefined;
  [ROUTES.REGISTER]: undefined;
  [ROUTES.FORGOT_PASSWORD]: undefined;
  [ROUTES.TABS]: undefined;
  [ROUTES.HOME]: undefined;
  // `tab` opens the Bookings & Orders screen on that list (e.g. from Profile).
  [ROUTES.BOOKINGS]: { tab?: 'bookings' | 'orders' } | undefined;
  [ROUTES.BOOKING_DETAILS]: { bookingId: string };
  [ROUTES.REMINDERS]: undefined;
  [ROUTES.ADD_REMINDER]: {
    id?: string;
    prefillTitle?: string;
    prefillType?: string;
    providerId?: string;
  };
  [ROUTES.PROFILE]: undefined;
  [ROUTES.CATEGORY]: { slug: string; name: string };
  [ROUTES.ALL_CATEGORIES]: { type?: 'SERVICE' | 'STORE' } | undefined;
  [ROUTES.PRODUCT_TYPE]: { slug: string; name: string };
  [ROUTES.ALL_PRODUCT_TYPES]: undefined;
  // Every store ("Order from stores") or service business ("Popular services") near the
  // customer — optionally narrowed to one category ("Top rated in Beauty & Wellness").
  [ROUTES.ALL_BUSINESSES]: {
    type: 'SERVICE' | 'STORE';
    categorySlug?: string;
    title?: string;
    // 'nearest' = closest first (Home "Near you" → View all).
    sort?: 'rating' | 'nearest';
    // Only businesses open right now.
    openNow?: boolean;
    // Open businesses first, closed ones after (Home "Near you" → View all).
    openFirst?: boolean;
  };
  // Every service near the customer (Home "Popular services to book" → View all).
  [ROUTES.ALL_SERVICES]: undefined;
  [ROUTES.PROVIDER_LIST]: { categorySlug?: string; subcategorySlug?: string; title: string };
  [ROUTES.PROVIDER_DETAILS]: {
    providerId: string;
    name?: string;
    // When set, the screen reschedules this booking instead of creating a new one.
    rescheduleBookingId?: string;
    // Services to pre-select (a fresh booking) or that the rescheduled booking
    // already has (fixed). `rescheduleServiceId` is the older single-id form.
    rescheduleServiceId?: string;
    rescheduleServiceIds?: string[];
    // Set by the "all services" picker when it hands the choice back.
    pickedServiceIds?: string[];
  };
  // Every service of a business, to tick any number of them — hands the choice
  // back to the business page (`pickedServiceIds`) and returns there.
  [ROUTES.SELECT_SERVICES]: { providerId: string; name?: string; selectedIds: string[] };
  [ROUTES.BOOKING_SUMMARY]: { providerId: string; serviceIds: string[]; startTime: string };
  [ROUTES.BOOKING_PROCESSING]: {
    providerId: string;
    providerName: string;
    serviceIds: string[];
    // "Haircut + Beard" — what the success screen shows.
    serviceName: string;
    startTime: string;
    method: 'ONLINE' | 'CASH' | 'PARTIAL';
    couponCode?: string;
    currency: string;
    // Required when the service is on-location (Service.travelRequired).
    serviceAddress?: { line: string; latitude?: number; longitude?: number };
  };
  [ROUTES.BOOKING_SUCCESS]: {
    bookingId: string;
    providerName: string;
    serviceName: string;
    startTime: string;
    amountMinor: number;
    amountPaidMinor: number;
    currency: string;
    // 'pending' = booking stands, but the online/partial payment didn't go
    // through — shown as a note, not a failure state (matches ORDER_SUCCESS's
    // `failedNames`, just for the single-booking case).
    outcome: 'paid' | 'partial' | 'cash' | 'pending';
  };
  [ROUTES.COUPONS]: {
    providerId: string;
    subtotalMinor: number;
    currency: string;
    // The service(s) being booked — needed for SERVICE-scoped coupons.
    serviceId?: string;
    services?: { serviceId: string; lineTotalMinor: number }[];
    // Cart line items — needed for PRODUCT-scoped coupons.
    items?: { productId: string; lineTotalMinor: number }[];
  };
  [ROUTES.LOCATION_PICKER]: undefined;
  [ROUTES.GALLERY]: { images: string[]; index?: number };
  [ROUTES.SEARCH]: undefined;
  [ROUTES.REVIEWS]: { providerId: string; businessName?: string };
  [ROUTES.PROVIDER_PRODUCTS]: {
    providerId: string;
    businessName?: string;
    // Scopes the catalog to one tile from the store's "shop by category" row.
    // `null` = the untagged bucket; omitted (with no `section` either) = the
    // full catalog, grouped by section.
    productTypeSlug?: string | null;
    categoryName?: string;
    // Scopes the catalog to one of the store's own section teaser blocks.
    section?: string;
  };
  [ROUTES.ACCOUNT]: undefined;
  [ROUTES.CART]: undefined;
  [ROUTES.PRODUCT_DETAILS]: { providerId: string; productId: string };
  [ROUTES.ORDER_DETAILS]: { orderId: string };
  [ROUTES.CHECKOUT_PROCESSING]: {
    method: 'ONLINE' | 'CASH' | 'PARTIAL';
    currency: string;
    // A snapshot of the cart at the moment "Checkout" was tapped — this
    // screen runs the whole place-order/pay flow itself (including opening
    // Razorpay), so it never has to hand control back to the Cart screen
    // mid-payment.
    groups: {
      providerId: string;
      providerName: string;
      items: { productId: string; quantity: number }[];
      couponCode?: string;
    }[];
  };
  [ROUTES.ORDER_SUCCESS]: {
    currency: string;
    placed: { orderId: string; providerName: string; amountMinor: number }[];
    // Stores whose payment didn't go through — shown as a note, not a failure state.
    failedNames?: string[];
  };
  [ROUTES.NOTIFICATIONS]: undefined;
  [ROUTES.ADDRESSES]: undefined;
  [ROUTES.ADD_ADDRESS]: { id?: string };
  [ROUTES.PRIVACY_POLICY]: undefined;
  [ROUTES.TERMS]: undefined;
  [ROUTES.REFUND_POLICY]: undefined;
  [ROUTES.HELP_SUPPORT]: undefined;
  [ROUTES.ABOUT]: undefined;
};
