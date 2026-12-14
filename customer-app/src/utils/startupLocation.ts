import { CustomerLocation, getStoredLocation, saveLocation } from './location';
import { hasLocationPermission, refreshGpsLocation, resolveGpsLocation } from './locationApi';

/**
 * Set when the splash already looked at the device's GPS, so LocationSync doesn't do
 * the same read again right after. Read once (see consumeStartupGpsChecked).
 */
let startupGpsChecked = false;

/** True once after a startup GPS check, so only the first LocationSync run skips its own. */
export function consumeStartupGpsChecked(): boolean {
  const v = startupGpsChecked;
  startupGpsChecked = false;
  return v;
}

/**
 * Runs while the splash is showing, for a signed-in customer, so Home opens with their
 * location already known instead of fetching it after it mounts.
 *
 * • Never shows a permission prompt (that stays in LocationSync, after the notification
 *   prompt). It only reads GPS when location access was already granted.
 * • Saved location → returned straight away, replaced by a fresh GPS fix when the
 *   customer is more than 200 m from it.
 * • No saved location but access granted → the GPS fix becomes the location.
 * • Otherwise → whatever is saved (possibly null); LocationSync takes it from there.
 * Never throws.
 */
export async function resolveStartupLocation(): Promise<CustomerLocation | null> {
  try {
    const stored = await getStoredLocation();
    if (!(await hasLocationPermission())) {
      return stored;
    }
    startupGpsChecked = true;
    const fresh = stored ? await refreshGpsLocation(stored) : await resolveGpsLocation();
    if (fresh) {
      await saveLocation(fresh);
      return fresh;
    }
    return stored;
  } catch {
    return null;
  }
}
