import { Booking } from '@/redux/api/booking/types';

/** Ids of every service in a booking (falls back to its primary one for older responses). */
export function bookingServiceIds(b: Pick<Booking, 'service' | 'items'>): string[] {
  return b.items && b.items.length > 0 ? b.items.map((i) => i.serviceId) : [b.service.id];
}
