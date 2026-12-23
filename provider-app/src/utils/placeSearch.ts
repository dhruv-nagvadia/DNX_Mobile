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
  /** True when Google supplied the address parts for this exact place, so no re-lookup is needed. */
  verified?: boolean;
}

/**
 * A search row. Google rows carry a `placeId` only (coordinates cost an extra lookup, done when
 * one is picked); free-search rows carry the coordinates straight away.
 */
export interface PlaceSuggestion {
  label: string;
  detail?: string | null;
  placeId?: string;
  latitude?: number;
  longitude?: number;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode?: string | null;
}

/** A fresh id for one search-then-pick, so Google bills the typing and the pick as one session. */
export const newSearchSession = () => `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;

/** Searches India for a place by name, area or landmark (via our backend). Never throws. */
export async function searchPlaces(
  query: string,
  near?: { lat: number; lng: number },
  session?: string,
): Promise<PlaceSuggestion[]> {
  try {
    const res = await networkCall.get<{ data: PlaceSuggestion[] }>(endpoints.geoSearch, {
      // `near` ranks places close to the provider first.
      params: {
        q: query,
        ...(near ? { lat: near.lat, lng: near.lng } : {}),
        ...(session ? { session } : {}),
      },
    });
    return res.data.data ?? [];
  } catch {
    return [];
  }
}

/** Coordinates and address for a Google suggestion. Resolves null when it can't be loaded. */
export async function getPlaceDetails(
  placeId: string,
  session?: string,
): Promise<PlaceResult | null> {
  try {
    const res = await networkCall.get<{ data: PlaceResult }>(endpoints.geoPlace, {
      params: { placeId, ...(session ? { session } : {}) },
    });
    return res.data.data ? { ...res.data.data, verified: true } : null;
  } catch {
    return null;
  }
}
