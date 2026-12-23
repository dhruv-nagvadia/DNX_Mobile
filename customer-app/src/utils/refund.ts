/**
 * How long a refund usually takes to reach the customer. Saral asks Razorpay for a normal refund,
 * which Razorpay says arrives in 5–7 working days depending on the bank. Shown wherever a refund is
 * mentioned so nobody thinks their money is lost. Keep in step with the server's `REFUND_ETA`.
 */
export const REFUND_ETA = '5–7 working days';

/**
 * Cancelling at least this long before the slot starts refunds a paid booking in full, automatically.
 * Later than that, the cancellation becomes a refund request the business answers. Keep in step with
 * the server's `FREE_CANCEL_HOURS`.
 */
export const FREE_CANCEL_HOURS = 3;
const FREE_CANCEL_MS = FREE_CANCEL_HOURS * 60 * 60 * 1000;

/** True while there's still enough time before `startTime` for an automatic full refund. */
export const isFreeCancellation = (startTime: string | Date, now = Date.now()): boolean =>
  new Date(startTime).getTime() - now >= FREE_CANCEL_MS;

/** What cancelling a booking does with the customer's money. */
export type CancelRefundMode =
  | 'none' // nothing was paid online, so nothing to refund
  | 'full' // early enough: refunded in full, automatically
  | 'request'; // too late: becomes a refund request for the business to approve or decline

export function cancelRefundMode(
  b: { paymentMethod: string; paymentStatus: string; amountPaidMinor: number; startTime: string },
  now = Date.now(),
): CancelRefundMode {
  const paidOnline =
    b.paymentMethod !== 'CASH' && b.amountPaidMinor > 0 && b.paymentStatus !== 'REFUNDED';
  if (!paidOnline) {
    return 'none';
  }
  return isFreeCancellation(b.startTime, now) ? 'full' : 'request';
}

/** The refund-request rule in one sentence, reused wherever a late cancellation is explained. */
export const REFUND_REQUEST_RULE =
  "We'll send a refund request to the business. If they approve it, you get the full amount back; if they decline, the payment isn't refunded.";
