/**
 * Formats a minor-unit amount (paise) as a currency string: "₹1,234" for whole rupees and
 * "₹100.67" when there are paise. Never rounds to a whole rupee, so the figure shown is the exact
 * amount.
 */
export function formatMoney(minor: number, currency = 'INR'): string {
  const symbol = currency === 'INR' ? '₹' : `${currency} `;
  const negative = minor < 0;
  const abs = Math.abs(minor);
  const rupees = Math.floor(abs / 100);
  const paise = abs % 100;
  const whole = rupees.toLocaleString('en-IN');
  const text = paise === 0 ? whole : `${whole}.${String(paise).padStart(2, '0')}`;
  return `${negative ? '-' : ''}${symbol}${text}`;
}
