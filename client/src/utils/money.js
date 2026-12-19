// The 70.30 money model, in one place.
// A job's catalogue price is its market value. The resident pays 70% of it and the autarquia
// (public funding) pays the other 30%. The mentor gets what the resident pays (70%), the
// apprentice gets what the autarquia pays (30%), and the platform takes nothing per job.

export const RESIDENT_SHARE = 0.7;
export const CITY_SHARE = 0.3;
export const MENTOR_SHARE = RESIDENT_SHARE;
export const APPRENTICE_SHARE = CITY_SHARE;
export const PLATFORM_SHARE = 0;

const cents = (n) => Math.round(n * 100) / 100;

/** Split a market value into who pays and who is paid. The two halves always add up to the market value. */
export function splitPrice(market) {
  const value = Number(market) || 0;
  const resident = cents(value * RESIDENT_SHARE);
  const city = cents(value - resident);
  return { market: value, resident, city, mentor: resident, apprentice: city, platform: 0 };
}

/** What the resident pays for a job with this market value. */
export const residentPrice = (market) => splitPrice(market).resident;

/** €34.93 */
export const eur = (n) => `€${(Number(n) || 0).toFixed(2)}`;
