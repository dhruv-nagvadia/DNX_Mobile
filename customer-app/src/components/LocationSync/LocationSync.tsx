import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { setLocation } from '@/redux/slices/locationSlice';
import {
  CustomerLocation,
  DEFAULT_LOCATION,
  getStoredLocation,
  saveLocation,
} from '@/utils/location';
import {
  refreshGpsLocation,
  requestLocationPermission,
  resolveGpsLocation,
} from '@/utils/locationApi';
import { consumeStartupGpsChecked } from '@/utils/startupLocation';
import { whenPushPermissionSettled } from '@/utils/push';

// Coming back from the background re-checks GPS at most this often.
const FOREGROUND_REFRESH_MIN_INTERVAL_MS = 2 * 60 * 1000;
// Breather between the notification prompt closing and the location prompt opening.
const PROMPT_GAP_MS = 500;
// First run: how long Home waits for the first GPS fix (after permission is granted)
// before showing the fallback location. A fix that arrives later still takes over.
const FIRST_FIX_WAIT_MS = 12_000;

function sameLocation(a: CustomerLocation | null, b: CustomerLocation | null): boolean {
  return (
    !!a &&
    !!b &&
    a.mode === b.mode &&
    a.label === b.label &&
    a.lat === b.lat &&
    a.lng === b.lng &&
    a.postalCode === b.postalCode
  );
}

/**
 * Keeps the customer's search location current. Renders nothing; mounted once
 * under Redux.
 *
 * • Everything below starts only once the customer is signed in — the location
 *   permission prompt never shows on the login/register screens.
 * • App opens (a fresh launch): the saved location is shown straight away, then
 *   the customer's CURRENT GPS position is read and — if they are somewhere else —
 *   replaces it (header + every nearby section follow). This applies even over a
 *   city/PIN they picked on an earlier visit: every reopen starts from where they are.
 * • App returns from the background: a GPS-based location is re-checked (at most
 *   every couple of minutes); a location they picked by hand is left alone.
 * • While the splash is showing, useSessionBootstrap already reads the saved location
 *   (and a fresh GPS fix when access was granted earlier), so Home opens with it. This
 *   component then skips its own launch GPS read.
 * • Nothing saved yet (first launch): once the notification permission prompt has
 *   been answered, asks for location permission and, once granted, reads GPS automatically — no tap needed. If that is denied
 *   or fails, falls back to the postal code/city/state from signup, and failing that to
 *   Ahmedabad (DEFAULT_LOCATION). Home waits for one of these, so it never searches
 *   with no location. A GPS fix that arrives after the fallback still takes over.
 *
 * Refreshing never prompts for permission, and keeps the saved location whenever GPS
 * can't be read.
 */
export function LocationSync(): null {
  const dispatch = useAppDispatch();
  const currentUser = useAppSelector((s) => s.user.currentUser);
  const isLoggedIn = useAppSelector((s) => s.user.isLoggedIn);
  const location = useAppSelector((s) => s.location.current);
  const locationRef = useRef<CustomerLocation | null>(location);
  locationRef.current = location;
  const isLoggedInRef = useRef(isLoggedIn);
  isLoggedInRef.current = isLoggedIn;
  const lastRefreshRef = useRef(0);
  const launchRefreshDoneRef = useRef(false);

  /** Re-read GPS and, if the customer is somewhere new, make that the location. */
  const refreshFromGps = useCallback(
    async (base: CustomerLocation, opts: { launch: boolean }) => {
      // On resume, only GPS-based locations follow the customer (and the default, in case
      // they have since allowed location access); picked ones stay.
      if (!opts.launch && base.mode !== 'gps' && base.mode !== 'default') {
        return;
      }
      const now = Date.now();
      if (!opts.launch && now - lastRefreshRef.current < FOREGROUND_REFRESH_MIN_INTERVAL_MS) {
        return;
      }
      lastRefreshRef.current = now;

      const fresh = await refreshGpsLocation(base);
      if (!fresh) {
        return;
      }
      // The customer may have picked another location while we waited — don't override it.
      const latest = locationRef.current;
      if (latest && !sameLocation(latest, base)) {
        return;
      }
      dispatch(setLocation(fresh));
      await saveLocation(fresh);
    },
    [dispatch],
  );

  // Coming back to the app (from background) → check again.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      const current = locationRef.current;
      if (state === 'active' && current && isLoggedInRef.current) {
        refreshFromGps(current, { launch: false });
      }
    });
    return () => sub.remove();
  }, [refreshFromGps]);

  const currentUserRef = useRef(currentUser);
  currentUserRef.current = currentUser;
  // The first-run GPS attempt has finished (so a missing location means it failed).
  const gpsAttemptDoneRef = useRef(false);

  /**
   * Used only when GPS can't provide a location: the postal code/city/state from signup,
   * and if there is none of that either, the Ahmedabad default.
   */
  const applyProfileFallback = useCallback(() => {
    const user = currentUserRef.current;
    if (locationRef.current || !user) {
      return;
    }
    if (user.postalCode || user.city || user.state) {
      const label =
        [user.city, user.state].filter(Boolean).join(', ') || user.postalCode || 'Your area';
      dispatch(
        setLocation({
          mode: 'profile',
          label,
          postalCode: user.postalCode ?? undefined,
          city: user.city ?? undefined,
          state: user.state ?? undefined,
        }),
      );
      return;
    }
    dispatch(setLocation(DEFAULT_LOCATION));
  }, [dispatch]);

  // Runs once per sign-in (app launch while signed in, or right after login). It must not depend on the signed-in user: that loads
  // while the permission dialog / GPS fix is still pending, and re-running this
  // would throw the first attempt's result away and fire a second, competing
  // permission request.
  useEffect(() => {
    // Nothing happens before sign-in — the permission prompt must not appear on
    // the login screens. Each new sign-in starts a fresh run.
    if (!isLoggedIn) {
      launchRefreshDoneRef.current = false;
      gpsAttemptDoneRef.current = false;
      return;
    }
    let active = true;

    /** Permission → GPS fix → location, falling back to signup city/PIN, then Ahmedabad. */
    const requestAndResolve = async () => {
      // Ask first, so the time the customer spends on the permission dialog doesn't
      // count against the GPS wait below.
      const allowed = await requestLocationPermission();
      if (!active) {
        return;
      }
      if (!allowed) {
        gpsAttemptDoneRef.current = true;
        applyProfileFallback();
        return;
      }
      const gpsPromise = resolveGpsLocation();
      const gps = await Promise.race([
        gpsPromise,
        new Promise<null>((resolve) => setTimeout(() => resolve(null), FIRST_FIX_WAIT_MS)),
      ]);
      gpsAttemptDoneRef.current = true;
      if (!active) {
        return;
      }
      if (gps) {
        // Don't override a location the customer picked by hand while we waited.
        if (
          !locationRef.current ||
          locationRef.current.mode === 'profile' ||
          locationRef.current.mode === 'default'
        ) {
          dispatch(setLocation(gps));
          await saveLocation(gps);
        }
        launchRefreshDoneRef.current = true;
        return;
      }

      // GPS was slow or failed. Show the fallback now so Home isn't left waiting. It is
      // not persisted, so GPS is retried (and can take over) the next time the app opens.
      applyProfileFallback();
      // A fix that turns up after the wait still replaces the fallback.
      gpsPromise.then(async (late) => {
        const current = locationRef.current;
        if (
          late &&
          isLoggedInRef.current &&
          (!current || current.mode === 'profile' || current.mode === 'default')
        ) {
          dispatch(setLocation(late));
          await saveLocation(late);
        }
      });
    };

    (async () => {
      // The splash may already have read the GPS for this launch.
      const startupChecked = consumeStartupGpsChecked();
      const stored = await getStoredLocation();
      if (!active) {
        return;
      }

      if (stored) {
        if (!locationRef.current) {
          dispatch(setLocation(stored));
        }
        // Fresh launch: look at where the customer is NOW (unless the splash just did).
        launchRefreshDoneRef.current = true;
        gpsAttemptDoneRef.current = true;
        if (!startupChecked) {
          refreshFromGps(stored, { launch: true });
        }
        return;
      }

      // First run (or the customer cleared their location) — ask for permission
      // and read GPS straight away, no tap needed. The notification permission
      // prompt comes first: the OS shows one dialog at a time and would auto-deny
      // a second request made while it is open.
      await whenPushPermissionSettled();
      await new Promise<void>((resolve) => setTimeout(resolve, PROMPT_GAP_MS));
      if (!active) {
        return;
      }
      await requestAndResolve();
    })();

    return () => {
      active = false;
    };
  }, [isLoggedIn, dispatch, refreshFromGps, applyProfileFallback]);

  // Signed in (or profile loaded) after GPS already failed → use the signup location.
  useEffect(() => {
    if (gpsAttemptDoneRef.current && !locationRef.current) {
      applyProfileFallback();
    }
  }, [currentUser, applyProfileFallback]);

  return null;
}
