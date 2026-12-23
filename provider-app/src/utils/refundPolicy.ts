/**
 * Cancelling a paid booking at least this many hours before it starts is
 * refunded automatically. Later cancellations become a refund request that
 * the business approves or declines. Mirrors `FREE_CANCEL_HOURS` on the server.
 */
export const FREE_CANCEL_HOURS = 3;
