export const DEFAULT_OPEN = '09:00';
export const DEFAULT_CLOSE = '18:00';

/**
 * Hours assumed for a weekday when the business has no saved weekly hours yet
 * (a brand-new business). Mon(1)–Sat(6) open 9 AM – 6 PM, Sun(0) closed — the
 * same defaults the Business Hours form pre-fills, so the form and the calendar
 * agree until the owner saves their own.
 */
export function defaultHoursFor(dayOfWeek: number) {
  return { dayOfWeek, isOpen: dayOfWeek !== 0, openTime: DEFAULT_OPEN, closeTime: DEFAULT_CLOSE };
}
