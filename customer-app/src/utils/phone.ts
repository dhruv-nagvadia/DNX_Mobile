/**
 * Phone helpers for Indian numbers.
 *
 * People paste numbers copied from WhatsApp, SMS or Contacts that carry a "+91", spaces,
 * dashes or a leading 0 (e.g. "+91 98765 43210"). A hard `maxLength` on the input would chop
 * that string before we ever see it, so the inputs stay uncapped and run the text through here.
 */

/** Bare 10-digit mobile number: drops +91 / 0091 / 91, a trunk 0, spaces and dashes, then caps at 10 digits. */
export function normalizeMobile(raw: string): string {
  let d = raw.replace(/\D/g, '');
  const international = /^\s*(\+|00)\s*91/.test(raw);
  // A 91 is only a country code when it is explicit ("+91" / "0091") or the number is long enough
  // to hold 91 + 10 digits; otherwise it is the start of a real number such as 9198765432.
  if (d.startsWith('00') && d.length >= 12) d = d.slice(2);
  if (d.startsWith('91') && (international || d.length >= 12)) d = d.slice(2);
  if (d.startsWith('0') && d.length >= 11) d = d.slice(1);
  return d.slice(0, 10);
}
