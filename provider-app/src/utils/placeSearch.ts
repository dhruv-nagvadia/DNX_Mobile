import { networkCall } from '@/api/apiConfigs';
import { endpoints } from '@/api/APIUtils';

/** A place found by name/address, with the coordinates and address parts needed to pin it and fill the form. */
export interface PlaceResult {
  label: string;
  latitude: number;
  longitude: number;
  address: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
}

/** Searches India for a place by name, area or landmark (via our backend). Never throws. */
export async function searchPlaces(
  query: string,
  near?: { lat: number; lng: number },
): Promise<PlaceResult[]> {
  try {
    const res = await networkCall.get<{ data: PlaceResult[] }>(endpoints.geoSearch, {
      // `near` ranks places close to the provider first.
      params: { q: query, ...(near ? { lat: near.lat, lng: near.lng } : {}) },
    });
    return res.data.data ?? [];
  } catch {
    return [];
  }
}
