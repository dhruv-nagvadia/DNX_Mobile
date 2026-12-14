import { useEffect, useState } from 'react';

import { useAppDispatch } from '@/redux/hooks';
import { loadTokenFromStorage } from '@/api/apiConfigs';
import { authApi } from '@/redux/api/auth/authApi';
import { setCurrentUser } from '@/redux/slices/userSlice';
import { setLocation } from '@/redux/slices/locationSlice';
import { resolveStartupLocation } from '@/utils/startupLocation';

/** After the session is restored, wait at most this long more for the location. */
const LOCATION_WAIT_MS = 3500;

/**
 * Restores the session on app launch (and after a full reload): loads the saved
 * token, then fetches /me to rehydrate the current user. Returns `true` once the
 * check is done, so the UI doesn't flash the login screen while restoring.
 *
 * For a signed-in customer it also works out their location in parallel, so Home opens
 * already knowing where they are. If that is slow it stops holding the splash after
 * LOCATION_WAIT_MS and the location still lands when it arrives.
 */
export function useSessionBootstrap(): boolean {
  const dispatch = useAppDispatch();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      const token = await loadTokenFromStorage();
      let locationTask: Promise<unknown> = Promise.resolve();
      if (token) {
        locationTask = resolveStartupLocation().then((loc) => {
          if (active && loc) dispatch(setLocation(loc));
        });
        try {
          const user = await dispatch(
            authApi.endpoints.getMe.initiate(undefined, { forceRefetch: true }),
          ).unwrap();
          if (active) dispatch(setCurrentUser(user));
        } catch {
          // Expired/invalid token: the 401 interceptor tries a refresh; if that
          // also fails the user simply stays logged out.
        }
        await Promise.race([
          locationTask,
          new Promise<void>((resolve) => setTimeout(resolve, LOCATION_WAIT_MS)),
        ]);
      }
      if (active) setReady(true);
    })();
    return () => {
      active = false;
    };
  }, [dispatch]);

  return ready;
}
