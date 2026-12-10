import { ApiEnvelope, Paginated } from '../types';

/** Which tier of the postal-code → city → state fallback actually matched. */
export type LocationScope = 'postalCode' | 'city' | 'state' | null;
import { Category, Subcategory } from '../category/types';

export interface Service {
  id: string;
  name: string;
  description?: string | null;
  // The service's own photo (absolute URL); cards fall back to the business photo.
  imageUrl?: string | null;
  priceMinor: number;
  currency: string;
  durationMin: number;
  // On-location service — the provider travels to the customer, so booking
  // it requires an address and adds a distance-based travel fee.
  travelRequired?: boolean;
  travelBaseFeeMinor?: number;
  travelPerKmMinor?: number;
  // Effective Partial Pay eligibility for this service — the business's own
  // partialPayEnabled AND this service's. Missing/undefined is treated as
  // available.
  partialPayEnabled?: boolean;
  // How many bookings this service has been in — services arrive most-booked first.
  bookedCount?: number;
}

export type BusinessType = 'SERVICE' | 'STORE';

export type Measure = 'weight' | 'volume' | 'count';

/** A sellable item in a STORE business's catalog (amounts in base units). */
export interface Product {
  id: string;
  name: string;
  description?: string | null;
  measure: Measure;
  priceMinor: number; // price for `priceQty` base units
  priceQty: number;
  currency: string;
  unit: string; // base unit label (g / ml / piece)
  section?: string | null;
  stockQty: number; // base units
  // Made-to-order / no fixed quantity (e.g. a restaurant dish) — stockQty is
  // ignored and this item never shows as out of stock.
  unlimitedStock?: boolean;
  stepQty: number; // minimum + increment, base units
  imageUrl?: string | null;
  ratingAvg?: number;
  ratingCount?: number;
  // The sitewide product-type taxonomy (e.g. "bath-body"), if tagged — drives
  // the "shop by category" tiles on a store's detail page.
  productType?: { slug: string; name: string; iconUrl?: string | null } | null;
  // The best coupon that already applies to this product bought on its own
  // (a provider PRODUCT-scope coupon targeting it, or an ORDER-scope/platform
  // coupon whose minimum this item's own price already clears) — informational
  // only, the customer still enters the code manually at checkout.
  coupon?: {
    source: 'PROVIDER' | 'PLATFORM';
    code: string;
    discountMinor: number;
    finalPriceMinor: number;
  } | null;
  // Effective Cash on Delivery eligibility — the store's own codEnabled AND
  // this product's (a product can only narrow it, never re-enable it for a
  // store that's opted out). Missing/undefined is treated as available.
  codEnabled?: boolean;
  // Same idea for Partial Pay.
  partialPayEnabled?: boolean;
}

export interface BusinessHour {
  id?: string;
  dayOfWeek: number; // 0 = Sunday ... 6 = Saturday
  isOpen: boolean;
  openTime: string; // "HH:MM"
  closeTime: string;
  // Optional midday break — both set together or neither. No slots are
  // offered to customers during this window.
  breakStart?: string | null;
  breakEnd?: string | null;
}

/** A date-specific override of the weekly hours (future dates only). */
export interface DateHour {
  id: string;
  date: string; // ISO date (may include a T00:00:00Z suffix)
  isOpen: boolean;
  openTime: string; // "HH:MM"
  closeTime: string;
}

export interface Provider {
  id: string;
  businessName: string;
  type?: BusinessType;
  description?: string | null;
  // Not sent on public business endpoints — the phone only comes with the
  // customer's own bookings/orders (booking.provider.phone / order.provider.phone).
  phone?: string;
  email?: string | null;
  addressLine?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  // Present when the list was fetched with sort=nearest and coordinates.
  distanceKm?: number | null;
  // Distinct customers from the viewer's postal code who completed a
  // booking/order here — "N people from your area used this provider".
  // null when no postal code was sent with the request.
  areaCount?: number | null;
  images: string[];
  ratingAvg: number;
  ratingCount: number;
  isVerified: boolean;
  depositPercent?: number;
  // Whether this business accepts Partial Pay at all — combine with a
  // specific service's own partialPayEnabled for the effective availability
  // (a service can only narrow it, never re-enable it). Missing/undefined is
  // treated as available.
  partialPayEnabled?: boolean;
  category: Category;
  subcategory?: Subcategory | null;
  services: Service[];
  products?: Product[];
  businessHours: BusinessHour[];
  dateHours?: DateHour[];
}

export interface Review {
  id: string;
  rating: number;
  comment?: string | null;
  providerReply?: string | null;
  repliedAt?: string | null;
  createdAt: string;
  user: { fullName: string };
}

export type ProviderSort = 'rating' | 'reviews' | 'newest' | 'nearest';

/** A product search hit — the product plus which store sells it. */
export interface ProductSearchResult extends Product {
  providerId: string;
  provider: {
    id: string;
    businessName: string;
    city?: string | null;
    isVerified: boolean;
    latitude?: number | null;
    longitude?: number | null;
  };
  // Present when the search was made with sort=nearest and coordinates.
  distanceKm?: number | null;
  // What kind of product this is (e.g. "Bath & Body"), if tagged.
  productType?: { slug: string; name: string } | null;
}

export interface SearchProductsParams {
  search?: string;
  // Filters by the selling store's business category.
  categorySlug?: string;
  // Filters by the product's own type (e.g. "bath-body") — pools matching
  // products across every store that sells them, regardless of category.
  productTypeSlug?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  minRating?: number;
  openNow?: boolean;
  sort?: ProviderSort;
  lat?: number;
  lng?: number;
  page?: number;
  limit?: number;
}

export type ProductSearchListResult = Paginated<ProductSearchResult>;
export type ProductSearchResponse = ApiEnvelope<ProductSearchListResult>;

/** A service search hit — the service plus the business offering it. */
export interface ServiceSearchResult extends Service {
  providerId: string;
  category: Category;
  provider: {
    id: string;
    businessName: string;
    // Photo fallbacks for service cards: business photo → sub-category → category.
    images?: string[];
    subcategory?: { slug: string; name: string; imageUrl?: string | null } | null;
    city?: string | null;
    isVerified: boolean;
    ratingAvg: number;
    ratingCount: number;
    latitude?: number | null;
    longitude?: number | null;
  };
  // Present when the search was made with sort=nearest and coordinates.
  distanceKm?: number | null;
}

export interface SearchServicesParams {
  search?: string;
  categorySlug?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  minRating?: number;
  openNow?: boolean;
  sort?: ProviderSort;
  lat?: number;
  lng?: number;
  // At most one service per business — its most-booked one.
  onePerProvider?: boolean;
  page?: number;
  limit?: number;
}

export interface ServiceSearchListResult extends Paginated<ServiceSearchResult> {
  // Same distance ring as ProviderListResult.radiusKm.
  radiusKm?: number | null;
}
export type ServiceSearchResponse = ApiEnvelope<ServiceSearchListResult>;

export interface ListProvidersParams {
  categorySlug?: string;
  subcategorySlug?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  search?: string;
  type?: BusinessType;
  minRating?: number;
  openNow?: boolean;
  sort?: ProviderSort;
  lat?: number;
  lng?: number;
  page?: number;
  limit?: number;
}

export interface ProviderListResult extends Paginated<Provider> {
  // null when no location filter was given at all (e.g. never fetched with
  // a postal/city/state param).
  locationScope: LocationScope;
  // Distance ring the results came from (10 / 20 / 50 / 100 km) — null when
  // the backend couldn't place the customer and matched by postal/city/state.
  radiusKm?: number | null;
}

export type ProvidersResponse = ApiEnvelope<ProviderListResult>;
export type ProviderResponse = ApiEnvelope<Provider>;
