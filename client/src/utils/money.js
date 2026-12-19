// The 70.30 money model, in one place.
// A job's catalogue price is its market value. The resident pays 70% of it and the autarquia
// (public funding) pays the other 30%. The mentor gets what the resident pays (70%), the
// apprentice gets what the autarquia pays (30%), and the platform takes nothing per job.

export const RESIDENT_SHARE = 0.7;
export const CITY_SHARE = 0.3;
export const MENTOR_SHARE = RESIDENT_SHARE;
export const APPRENTICE_SHARE = CITY_SHARE;
export const PLATFORM_SHARE = 0;

/**
 * Split a market value into who pays and who is paid. The two halves always add up to the market value.
 * Works in whole cents and rounds half up, like the backend (backend/payments/money.py), so the
 * price shown is the price Stripe charges: €49.90 → €34.93, €85.00 → €59.50.
 */
export function splitPrice(market) {
  const value = Number(market) || 0;
  const marketCents = Math.round(value * 100);
  const residentCents = Math.round((marketCents * 7) / 10);   // exact: a whole number of tenths of a cent
  const resident = residentCents / 100;
  const city = (marketCents - residentCents) / 100;
  return { market: value, resident, city, mentor: resident, apprentice: city, platform: 0 };
}

/** What the resident pays for a job with this market value. */
export const residentPrice = (market) => splitPrice(market).resident;

/** €34.93 */
export const eur = (n) => `€${(Number(n) || 0).toFixed(2)}`;
