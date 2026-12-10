export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'READY' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';
export type OrderPaymentStatus = 'PENDING' | 'PARTIAL' | 'PAID' | 'FAILED' | 'REFUNDED';
export type OrderPaymentMethod = 'ONLINE' | 'CASH' | 'PARTIAL';

export interface OrderItem {
  id: string;
  productId?: string | null;
  name: string;
  measure: 'weight' | 'volume' | 'count';
  priceMinor: number; // price for `priceQty` base units
  priceQty: number;
  unit: string;
  quantity: number; // base units
  // Snapshotted at order time — made-to-order (e.g. a restaurant dish), as
  // opposed to a regular tracked-stock item. Drives whether cancelling after
  // the store confirms forfeits this item's share of the payment.
  unlimitedStock?: boolean;
  product?: { imageUrl?: string | null } | null;
}

export interface Order {
  id: string;
  status: OrderStatus;
  amountMinor: number;
  amountPaidMinor: number;
  // How much of amountPaidMinor was actually refunded — can be less than the
  // full amount for a cancelled/no-show order with a mix of made-to-order
  // and static items (only the made-to-order portion is forfeited).
  refundedMinor?: number;
  currency: string;
  paymentMethod: OrderPaymentMethod;
  paymentStatus: OrderPaymentStatus;
  note?: string | null;
  // Message the provider left when they cancelled the order.
  cancelReason?: string | null;
  // Coupon applied at checkout (amountMinor is already the discounted total).
  discountMinor?: number;
  couponCode?: string | null;
  createdAt: string;
  items: OrderItem[];
  provider: {
    id: string;
    businessName: string;
    phone?: string | null;
    images?: string[];
    category: { slug: string; name: string };
  };
  // The customer's review of this order, once left (COMPLETED orders only).
  review?: { id: string; rating: number } | null;
  // Per-product ratings the customer left for items in this order.
  productReviews?: { productId: string; rating: number }[];
}

export interface CreateOrderReviewRequest {
  orderId: string;
  rating: number;
  comment?: string;
}

export interface CreateProductReviewRequest {
  orderId: string;
  productId: string;
  rating: number;
  comment?: string;
}

export interface CreateOrderItem {
  productId: string;
  quantity: number;
}

export interface CreateOrderRequest {
  providerId: string;
  items: CreateOrderItem[];
  paymentMethod: OrderPaymentMethod;
  note?: string;
  couponCode?: string;
}

export interface ValidateCouponRequest {
  providerId: string;
  code: string;
  subtotalMinor: number;
  // Send when booking, so a SERVICE-scoped coupon can be checked against it.
  serviceId?: string;
  // Every service in a booking with its price — a SERVICE-scoped code discounts just its line.
  services?: { serviceId: string; lineTotalMinor: number }[];
  // Send when ordering, so a PRODUCT-scoped coupon discounts just that line.
  items?: { productId: string; lineTotalMinor: number }[];
}

export interface CouponPreview {
  code: string;
  description?: string | null;
  discountType: 'PERCENT' | 'FLAT';
  discountValue: number;
  discountMinor: number;
  finalMinor: number;
}

export type CouponScope = 'ORDER' | 'SERVICE' | 'PRODUCT';

// A coupon as advertised to customers on a business (before applying).
export interface StoreCoupon {
  code: string;
  description?: string | null;
  discountType: 'PERCENT' | 'FLAT';
  discountValue: number;
  scope: CouponScope;
  serviceId?: string | null;
  serviceName?: string | null;
  productId?: string | null;
  productName?: string | null;
  minOrderMinor: number;
  maxDiscountMinor?: number | null;
  expiresAt?: string | null;
}

// An admin-created coupon usable across any business (shown on Home as "Offers for you",
// and — filtered to one business via getApplicablePlatformCoupons — during checkout).
export interface PlatformCoupon {
  code: string;
  description?: string | null;
  // Only present on the general (Home) listing — omitted from the per-business one.
  appliesTo?: 'ANY' | 'BOOKING' | 'ORDER';
  discountType: 'PERCENT' | 'FLAT';
  discountValue: number;
  minOrderMinor: number;
  maxDiscountMinor?: number | null;
  // Only present on the general (Home) listing, when the coupon is category-restricted.
  categoryName?: string | null;
  categorySlug?: string | null;
  expiresAt?: string | null;
}

export interface CreateOrderResponse {
  order: Order;
  simulated: boolean;
}

// A cart can hold items from several stores and is paid for ONCE — each store
// still gets its own order, recording only its share of that one payment.
export interface CartCheckoutRequest {
  paymentMethod: 'ONLINE' | 'PARTIAL';
  groups: { providerId: string; items: CreateOrderItem[]; couponCode?: string }[];
}

// One store's order from a checkout — enough for the "order placed" screen.
export interface PlacedCheckoutOrder {
  id: string;
  providerId: string;
  businessName: string;
  // The order's total (not just what was paid up front).
  amountMinor: number;
  paymentStatus: OrderPaymentStatus;
}

export interface CheckoutConfirmResult {
  paymentStatus: OrderPaymentStatus;
  orderId: string | null;
  // Every order the one payment produced. A store whose order couldn't be
  // placed after payment (e.g. its stock ran out) is listed in `failedStores`
  // and has its share refunded.
  orders: PlacedCheckoutOrder[];
  failedStores: string[];
}

export type CheckoutSyncResult = CheckoutConfirmResult;
