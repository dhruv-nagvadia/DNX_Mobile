import { useCallback, useEffect, useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';

import type { PickedLocation } from '@/components/LocationPickerModal';
import { useGetMyBusinessQuery, useUpdateBusinessMutation } from '@/redux/api/business/businessApi';

import { BusinessEditForm, BusinessEditNavigationProp, BusinessEditRouteProp } from './types';
import { apiErrorMessage } from '@/utils/apiError';
import { normalizeMobile } from '@/utils/phone';

const EMPTY: BusinessEditForm = {
  businessName: '',
  phone: '',
  email: '',
  description: '',
  addressLine: '',
  city: '',
  state: '',
  postalCode: '',
};

/**
 * A single-screen edit for a business's own details — a simpler counterpart
 * to the web dashboard's multi-step create/edit wizard (which also handles
 * category/type selection, photos, and location picking; this screen only
 * edits the fields a provider would plausibly change day-to-day from a phone).
 */
export function useBusinessEditScreen() {
  const route = useRoute<BusinessEditRouteProp>();
  const navigation = useNavigation<BusinessEditNavigationProp>();
  const { businessId } = route.params;

  const { data: business, isLoading } = useGetMyBusinessQuery(businessId);
  const [updateBusiness, { isLoading: saving }] = useUpdateBusinessMutation();

  const [form, setForm] = useState<BusinessEditForm>(EMPTY);
  const [error, setError] = useState<string | null>(null);
  // Messages shown right under the field that needs fixing.
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<'phone' | 'location' | 'addressLine' | 'city' | 'state' | 'postalCode', string>>
  >({});

  // The map picker. `picked` is set only when the owner chooses a new spot — an untouched save leaves the
  // saved pin as it is.
  const [mapOpen, setMapOpen] = useState(false);
  const [picked, setPicked] = useState<{ lat: number; lng: number } | null>(null);
  const openMap = useCallback(() => setMapOpen(true), []);
  const closeMap = useCallback(() => setMapOpen(false), []);
  const applyPickedLocation = useCallback((p: PickedLocation) => {
    setMapOpen(false);
    setPicked({ lat: p.lat, lng: p.lng });
    setFieldErrors({});
    // The map is the source of truth for where the business is; the fields stay editable afterwards.
    setForm((prev) => ({
      ...prev,
      addressLine: p.address ?? prev.addressLine,
      city: p.city ?? prev.city,
      state: p.state ?? prev.state,
      postalCode: p.postalCode ?? prev.postalCode,
    }));
  }, []);
  const savedPin =
    business?.latitude != null && business?.longitude != null
      ? { lat: Number(business.latitude), lng: Number(business.longitude) }
      : null;
  const pinCoords = picked ?? savedPin;

  useEffect(() => {
    if (!business) {
      return;
    }
    setForm({
      businessName: business.businessName,
      phone: business.phone,
      email: business.email ?? '',
      description: business.description ?? '',
      addressLine: business.addressLine ?? '',
      city: business.city ?? '',
      state: business.state ?? '',
      postalCode: business.postalCode ?? '',
    });
  }, [business]);

  const onChange = useCallback((key: keyof BusinessEditForm, value: string) => {
    // A pasted "+91 98765 43210" becomes the bare 10-digit mobile number.
    const next = key === 'phone' ? normalizeMobile(value) : value;
    setForm((prev) => ({ ...prev, [key]: next }));
    setFieldErrors((prev) => (prev[key as keyof typeof prev] ? { ...prev, [key]: undefined } : prev));
  }, []);

  const save = useCallback(async () => {
    setError(null);
    if (!form.businessName.trim()) {
      return setError('Business name is required');
    }
    // Location is required: customers find the business, and get directions, from this pin.
    const missing: typeof fieldErrors = {};
    if (!form.phone.trim()) missing.phone = 'Phone is required';
    else if (!/^[6-9]\d{9}$/.test(form.phone.trim()))
      missing.phone = 'Enter a valid 10-digit Indian mobile number starting with 6-9.';
    if (!pinCoords) {
      missing.location =
        'Set your exact location first: tap “Pin location on map”, then use your current location if you are at your business, or search for the place.';
    }
    if (!form.addressLine.trim()) missing.addressLine = 'Address is required';
    if (!form.city.trim()) missing.city = 'City is required';
    if (!form.state.trim()) missing.state = 'State is required';
    if (!form.postalCode.trim()) missing.postalCode = 'PIN code is required';
    else if (!/^\d{6}$/.test(form.postalCode.trim())) missing.postalCode = 'Enter a valid 6-digit PIN code';
    setFieldErrors(missing);
    if (Object.keys(missing).length > 0) {
      return setError('Please complete the location details below.');
    }

    try {
      await updateBusiness({
        id: businessId,
        data: {
          businessName: form.businessName.trim(),
          phone: form.phone.trim(),
          email: form.email.trim() || undefined,
          description: form.description.trim() || undefined,
          addressLine: form.addressLine.trim() || undefined,
          city: form.city.trim() || undefined,
          state: form.state.trim() || undefined,
          postalCode: form.postalCode.trim() || undefined,
          ...(picked ? { latitude: picked.lat, longitude: picked.lng } : {}),
        },
      }).unwrap();
      navigation.goBack();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not save your changes. Please try again.'));
    }
  }, [form, picked, pinCoords, businessId, updateBusiness, navigation]);

  return {
    isLoading,
    saving,
    form,
    onChange,
    error,
    fieldErrors,
    save,
    mapOpen,
    openMap,
    closeMap,
    applyPickedLocation,
    pinCoords,
    pinChanged: !!picked,
  };
}
