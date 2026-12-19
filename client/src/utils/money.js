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

// Swedish shows kronor. Catalogue and backend prices stay in euros, and Stripe charges in euros;
// kronor are for display only, at a fixed rate (mid-market, December 2026), in whole kronor.
export const SEK_PER_EUR = 11.25;
export const usesSek = (lang) => lang === 'sv';

/** A market price in euros, in whole kronor: €49.90 → 561. Works in cents so halves round up. */
export const toSek = (market) => Math.round((Math.round((Number(market) || 0) * 100) * SEK_PER_EUR * 100) / 10000);

/** The 70/30 split in whole kronor: €49.90 → 561 kr, the resident pays 393 kr and the autarquia 168 kr. */
export function splitSek(market) {
  const sek = toSek(market);
  const resident = Math.round((sek * 7) / 10);   // exact: a whole number of tenths
  const city = sek - resident;
  return { market: sek, resident, city, mentor: resident, apprentice: city, platform: 0 };
}

const SEK_FORMAT = new Intl.NumberFormat('sv-SE', { style: 'currency', currency: 'SEK', maximumFractionDigits: 0 });

/** 393 kr (with a non-breaking space, so the amount never wraps from its unit) */
export const kr = (n) => SEK_FORMAT.format(Number(n) || 0);

/** The split in the currency the language shows. */
export const splitIn = (market, lang) => (usesSek(lang) ? splitSek(market) : splitPrice(market));

/** An amount already in the currency the language shows, formatted. */
export const formatMoney = (n, lang) => (usesSek(lang) ? kr(n) : eur(n));
