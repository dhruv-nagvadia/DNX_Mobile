import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { launchImageLibrary } from 'react-native-image-picker';

import { useConfirm } from '@/components/ConfirmDialog';
import {
  useCreateBusinessMutation,
  useUploadBusinessImagesMutation,
} from '@/redux/api/business/businessApi';
import { useGetCategoriesQuery } from '@/redux/api/category/categoryApi';
import { Business, BusinessType } from '@/redux/api/business/types';
import { ROUTES } from '@/navigation/routes';
import { lookupPincode } from '@/utils/pincode';
import type { PickedLocation } from '@/components/LocationPickerModal';

import { MAX_IMAGES } from '../BusinessPhotosScreen/useBusinessPhotosScreen';
import {
  BUSINESS_CREATE_STEPS,
  BusinessCreateErrors,
  BusinessCreateForm,
  BusinessCreateNavigationProp,
  BusinessCreateStepId,
  LocalPhoto,
} from './types';
import { apiErrorMessage } from '@/utils/apiError';
import { normalizeMobile } from '@/utils/phone';

const EMPTY: BusinessCreateForm = {
  type: 'SERVICE',
  categoryId: '',
  subcategoryId: '',
  businessName: '',
  phone: '',
  email: '',
  description: '',
  addressLine: '',
  city: '',
  state: '',
  postalCode: '',
  depositPercent: '',
  codEnabled: true,
  partialPayEnabled: true,
};

/** Indian mobile numbers: 10 digits starting 6-9. The +91 prefix is implicit. */
const PHONE_RE = /^[6-9]\d{9}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Backend default when no deposit % is set (`provider.depositPercent || 20`). */
export const DEFAULT_DEPOSIT = 20;
/** Stepper bounds — the API accepts 0–100; 0 would just fall back to the
 * default 20%, so the stepper starts at one step above 0. */
export const DEPOSIT_STEP = 5;
export const DEPOSIT_MIN = DEPOSIT_STEP;
export const DEPOSIT_MAX = 100;
export const MAX_PHOTOS = MAX_IMAGES;

/** A step-by-step wizard — type → details → payments → photos → location,
 * then a "done" view with next steps once the business exists. */
export function useBusinessCreateScreen() {
  const navigation = useNavigation<BusinessCreateNavigationProp>();
  const { confirm, notify } = useConfirm();
  const { data: categories = [], isLoading: categoriesLoading } = useGetCategoriesQuery();
  const [createBusiness, { isLoading: creating }] = useCreateBusinessMutation();
  const [uploadImages, { isLoading: uploading }] = useUploadBusinessImagesMutation();

  const [step, setStep] = useState(0);
  const [form, setForm] = useState<BusinessCreateForm>(EMPTY);
  const [errors, setErrors] = useState<BusinessCreateErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [photos, setPhotos] = useState<LocalPhoto[]>([]);
  const [created, setCreated] = useState<Business | null>(null);

  const saving = creating || uploading;

  const categoriesForType = useMemo(
    () => categories.filter((c) => !c.type || c.type === form.type),
    [categories, form.type],
  );
  const selectedCategory = categoriesForType.find((c) => c.id === form.categoryId);
  const subcategories = selectedCategory?.subcategories ?? [];

  // PIN-code auto-fill: the India Post match for the current PIN, and which of
  // City/State were filled by it (typing in either clears its "Auto-filled" tag).
  const [pinMatch, setPinMatch] = useState<{ city: string; state: string } | null>(null);
  const [autoFilled, setAutoFilled] = useState({ city: false, state: false });

  // The map picker: the coordinates saved with the business (so it shows on the map / in "nearest"
  // search) and the address that goes with the chosen spot.
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [pinnedAddress, setPinnedAddress] = useState('');
  const openMap = useCallback(() => setMapOpen(true), []);
  const closeMap = useCallback(() => setMapOpen(false), []);
  const applyPickedLocation = useCallback((picked: PickedLocation) => {
    setMapOpen(false);
    setCoords({ lat: picked.lat, lng: picked.lng });
    setErrors((prev) => ({
      ...prev,
      location: undefined,
      addressLine: undefined,
      postalCode: undefined,
      city: undefined,
      state: undefined,
    }));
    setPinnedAddress(
      [picked.address, picked.city, picked.state, picked.postalCode].filter(Boolean).join(', '),
    );
    // The map is the source of truth for where the business is, so its address replaces what was
    // typed; every field stays editable afterwards.
    setForm((prev) => ({
      ...prev,
      addressLine: picked.address ?? prev.addressLine,
      postalCode: picked.postalCode ?? prev.postalCode,
      city: picked.city ?? prev.city,
      state: picked.state ?? prev.state,
    }));
    setAutoFilled((prev) => ({
      city: picked.city ? true : prev.city,
      state: picked.state ? true : prev.state,
    }));
  }, []);

  const onChange = useCallback(
    <K extends keyof BusinessCreateForm>(key: K, value: BusinessCreateForm[K]) => {
      // A pasted "+91 98765 43210" becomes the bare 10-digit mobile number.
      const next = key === 'phone' ? (normalizeMobile(value as string) as typeof value) : value;
      setForm((prev) => ({ ...prev, [key]: next }));
      setErrors((prev) => ({ ...prev, [key]: undefined }));
      if (key === 'city' || key === 'state') {
        setAutoFilled((prev) => ({ ...prev, [key]: false }));
      }
    },
    [],
  );

  // Latest values for the async lookup below, without re-running it on every keystroke.
  const cityRef = useRef(form.city);
  const stateRef = useRef(form.state);
  const autoFilledRef = useRef(autoFilled);
  cityRef.current = form.city;
  stateRef.current = form.state;
  autoFilledRef.current = autoFilled;

  const pin = form.postalCode.trim();
  useEffect(() => {
    if (!/^\d{6}$/.test(pin)) {
      setPinMatch(null);
      return;
    }
    let cancelled = false;
    lookupPincode(pin).then((match) => {
      if (cancelled) {
        return;
      }
      setPinMatch(match);
      if (!match) {
        return;
      }
      // Fill only fields that are empty or were auto-filled before — never
      // overwrite something the owner typed themselves.
      const fillCity = !cityRef.current.trim() || autoFilledRef.current.city;
      const fillState = !stateRef.current.trim() || autoFilledRef.current.state;
      setForm((prev) => ({
        ...prev,
        city: fillCity ? match.city : prev.city,
        state: fillState ? match.state : prev.state,
      }));
      setAutoFilled({ city: fillCity, state: fillState });
    });
    return () => {
      cancelled = true;
    };
  }, [pin]);

  const setType = useCallback((type: BusinessType) => {
    setForm((prev) =>
      prev.type === type ? prev : { ...prev, type, categoryId: '', subcategoryId: '' },
    );
  }, []);

  const setCategory = useCallback((categoryId: string) => {
    setForm((prev) => ({ ...prev, categoryId, subcategoryId: '' }));
    setErrors((prev) => ({ ...prev, categoryId: undefined, subcategoryId: undefined }));
  }, []);

  // ── Deposit stepper ─────────────────────────────────────────────────────
  const depositValue =
    Number(form.depositPercent) > 0 ? Number(form.depositPercent) : DEFAULT_DEPOSIT;
  const changeDeposit = useCallback(
    (direction: -1 | 1) => {
      const nextValue = Math.min(
        DEPOSIT_MAX,
        Math.max(DEPOSIT_MIN, depositValue + direction * DEPOSIT_STEP),
      );
      onChange('depositPercent', String(nextValue));
    },
    [depositValue, onChange],
  );

  // ── Photos (local until the business exists) ───────────────────────────
  const addPhotos = useCallback(async () => {
    const remaining = MAX_PHOTOS - photos.length;
    if (remaining <= 0) {
      notify({
        title: 'Photo limit reached',
        message: `Maximum of ${MAX_PHOTOS} photos — remove one to add another.`,
        tone: 'warning',
      });
      return;
    }
    const result = await launchImageLibrary({
      mediaType: 'photo',
      selectionLimit: remaining,
      quality: 0.8,
      maxWidth: 1600,
      maxHeight: 1600,
    });
    if (result.didCancel || !result.assets?.length) {
      return;
    }
    const stamp = Date.now();
    const picked: LocalPhoto[] = [];
    result.assets.forEach((asset, i) => {
      if (asset.uri) {
        picked.push({
          uri: asset.uri,
          name: asset.fileName ?? `photo-${stamp}-${i}.jpg`,
          type: asset.type ?? 'image/jpeg',
        });
      }
    });
    if (result.assets.length > remaining) {
      notify({
        title: 'Too many photos',
        message: `Only the first ${remaining} photo${remaining === 1 ? '' : 's'} were added (up to ${MAX_PHOTOS} in total).`,
        tone: 'warning',
      });
    }
    setPhotos((prev) => [...prev, ...picked].slice(0, MAX_PHOTOS));
  }, [photos.length, notify]);

  const removePhoto = useCallback((index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  }, []);

  /** The first photo is the cover, so making one the cover moves it to the front. */
  const makeCover = useCallback((index: number) => {
    setPhotos((prev) => {
      if (index <= 0 || index >= prev.length) {
        return prev;
      }
      return [prev[index], ...prev.filter((_, i) => i !== index)];
    });
  }, []);

  // ── Validation / navigation between steps ───────────────────────────────
  const validateStep = useCallback(
    (id: BusinessCreateStepId): BusinessCreateErrors => {
      const next: BusinessCreateErrors = {};
      if (id === 'type') {
        if (!form.categoryId) {
          next.categoryId = 'Please choose a category';
        } else if (subcategories.length > 0 && !form.subcategoryId) {
          next.subcategoryId = 'Please choose your business type';
        }
      }
      if (id === 'details') {
        if (!form.businessName.trim() || form.businessName.trim().length < 2) {
          next.businessName = 'Enter a valid business name';
        }
        if (!form.phone.trim()) {
          next.phone = 'Business phone is required';
        } else if (!PHONE_RE.test(form.phone.trim())) {
          next.phone = 'Enter a valid 10-digit Indian mobile number starting with 6-9.';
        }
        if (form.email.trim() && !EMAIL_RE.test(form.email.trim())) {
          next.email = 'Enter a valid email';
        }
      }
      if (id === 'location') {
        // Required: customers find the business, and get directions, from this pin.
        if (!coords) {
          next.location =
            'Set your exact location first: tap “Choose on map”, then use your current location if you are at your business, or search for the place.';
        }
        if (!form.addressLine.trim()) next.addressLine = 'Address is required';
        if (!form.postalCode.trim()) next.postalCode = 'PIN code is required';
        else if (!/^\d{6}$/.test(form.postalCode.trim())) {
          next.postalCode = 'Enter a valid 6-digit PIN code';
        }
        if (!form.city.trim()) next.city = 'City is required';
        if (!form.state.trim()) next.state = 'State is required';
      }
      return next;
    },
    [form, subcategories.length, coords],
  );

  const stepId = BUSINESS_CREATE_STEPS[step];
  const isLastStep = step === BUSINESS_CREATE_STEPS.length - 1;

  const next = useCallback(() => {
    const stepErrors = validateStep(stepId);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      return;
    }
    setErrors({});
    setStep((s) => Math.min(s + 1, BUSINESS_CREATE_STEPS.length - 1));
  }, [stepId, validateStep]);

  const back = useCallback(() => {
    setErrors({});
    setServerError(null);
    setStep((s) => Math.max(s - 1, 0));
  }, []);

  /** Anything entered yet? Decides whether ✕ asks before discarding. */
  const isDirty = useMemo(
    () =>
      photos.length > 0 ||
      (Object.keys(EMPTY) as (keyof BusinessCreateForm)[]).some((k) => form[k] !== EMPTY[k]),
    [form, photos.length],
  );

  const close = useCallback(() => {
    if (!isDirty) {
      navigation.goBack();
      return;
    }
    confirm({
      title: 'Discard this business?',
      message: "What you've entered so far will be lost.",
      confirmText: 'Discard',
      cancelText: 'Keep editing',
      tone: 'danger',
    }).then((ok) => {
      if (ok) {
        navigation.goBack();
      }
    });
  }, [isDirty, navigation, confirm]);

  // ── Create (+ upload photos) ────────────────────────────────────────────
  const submit = useCallback(async () => {
    setServerError(null);
    const typeErrors = validateStep('type');
    const detailErrors = validateStep('details');
    const locationErrors = validateStep('location');
    const allErrors = { ...typeErrors, ...detailErrors, ...locationErrors };
    if (Object.keys(allErrors).length > 0) {
      setErrors(allErrors);
      setStep(
        Object.keys(typeErrors).length > 0
          ? 0
          : Object.keys(detailErrors).length > 0
            ? 1
            : BUSINESS_CREATE_STEPS.indexOf('location'),
      );
      return;
    }

    let business: Business;
    try {
      business = await createBusiness({
        businessName: form.businessName.trim(),
        type: form.type,
        categoryId: form.categoryId,
        subcategoryId: form.subcategoryId || undefined,
        phone: form.phone.trim(),
        email: form.email.trim() || undefined,
        description: form.description.trim() || undefined,
        addressLine: form.addressLine.trim() || undefined,
        city: form.city.trim() || undefined,
        state: form.state.trim() || undefined,
        postalCode: form.postalCode.trim() || undefined,
        latitude: coords?.lat,
        longitude: coords?.lng,
        depositPercent: form.depositPercent.trim() ? Number(form.depositPercent) : undefined,
        codEnabled: form.type === 'STORE' ? form.codEnabled : undefined,
        partialPayEnabled: form.partialPayEnabled,
      }).unwrap();
    } catch (err) {
      setServerError(apiErrorMessage(err, 'Could not create this business. Please try again.'));
      return;
    }

    if (photos.length > 0) {
      // Same multipart shape as BusinessPhotosScreen: one `images` part per file,
      // in batches of 8 — the server accepts at most 8 files per request.
      try {
        for (let i = 0; i < photos.length; i += 8) {
          const formData = new FormData();
          photos.slice(i, i + 8).forEach((photo) => {
            formData.append('images', {
              uri: photo.uri,
              name: photo.name,
              type: photo.type,
            } as unknown as Blob);
          });
          business = await uploadImages({ id: business.id, formData }).unwrap();
        }
      } catch {
        notify({
          title: 'Photos not uploaded',
          message:
            "Business created, but photos couldn't be uploaded — add them from the Photos screen.",
          tone: 'warning',
        });
      }
    }
    setCreated(business);
  }, [form, photos, coords, createBusiness, uploadImages, validateStep, notify]);

  // ── Done view actions ───────────────────────────────────────────────────
  const goToBusiness = useCallback(() => {
    if (created) {
      navigation.replace(ROUTES.BUSINESS_DETAIL, { businessId: created.id });
    }
  }, [created, navigation]);

  const goToCatalog = useCallback(() => {
    if (!created) {
      return;
    }
    const isStore = (created.type ?? form.type) === 'STORE';
    navigation.navigate(isStore ? ROUTES.PRODUCTS : ROUTES.SERVICES, { businessId: created.id });
  }, [created, form.type, navigation]);

  const goToHours = useCallback(() => {
    if (created) {
      navigation.navigate(ROUTES.BUSINESS_HOURS, { businessId: created.id });
    }
  }, [created, navigation]);

  const goToPhotos = useCallback(() => {
    if (created) {
      navigation.navigate(ROUTES.BUSINESS_PHOTOS, { businessId: created.id });
    }
  }, [created, navigation]);

  const backToList = useCallback(() => navigation.goBack(), [navigation]);

  return {
    step,
    stepId,
    steps: BUSINESS_CREATE_STEPS,
    isLastStep,
    next,
    back,
    close,
    form,
    onChange,
    pinMatch,
    autoFilled,
    locationSaved: !!coords,
    pinnedAddress,
    pinnedCoords: coords,
    mapOpen,
    openMap,
    closeMap,
    applyPickedLocation,
    setType,
    setCategory,
    categoriesForType,
    categoriesLoading,
    subcategories,
    errors,
    serverError,
    saving,
    submit,
    depositValue,
    changeDeposit,
    photos,
    addPhotos,
    removePhoto,
    makeCover,
    created,
    goToBusiness,
    goToCatalog,
    goToHours,
    goToPhotos,
    backToList,
  };
}
