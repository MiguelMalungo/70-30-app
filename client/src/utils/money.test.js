import { describe, it, expect } from 'vitest';
import { splitPrice, residentPrice, SEK_PER_EUR, toSek, splitSek, splitIn, kr, formatMoney } from './money.js';

// The same cases as backend/payments/tests: the price shown is the price Stripe charges.
describe('splitPrice', () => {
  it.each([
    [49.9, 34.93, 14.97],
    [85, 59.5, 25.5],
    [80, 56, 24],
    [12.35, 8.65, 3.7], // 8.645 rounds half up, like the backend
  ])('splits €%s into resident €%s and autarquia €%s', (market, resident, city) => {
    const split = splitPrice(market);
    expect(split.resident).toBe(resident);
    expect(split.city).toBe(city);
    expect(split.mentor).toBe(resident);
    expect(split.apprentice).toBe(city);
    expect(split.platform).toBe(0);
    expect(Math.round((split.resident + split.city) * 100)).toBe(Math.round(market * 100));
  });

  it('treats a missing price as zero', () => {
    expect(residentPrice(undefined)).toBe(0);
  });

  it('runs in jsdom with jest-dom matchers', () => {
    document.body.innerHTML = '<p>Pagas</p>';
    expect(document.querySelector('p')).toBeInTheDocument();
  });
});

describe('kronor (Swedish)', () => {
  it.each([
    [49.9, 561, 393, 168],
    [85, 956, 669, 287],
    [80, 900, 630, 270],
  ])('shows €%s as %s kr: the resident pays %s kr, the autarquia %s kr', (market, sek, resident, city) => {
    expect(toSek(market)).toBe(sek);
    expect(splitSek(market)).toEqual({ market: sek, resident, city, mentor: resident, apprentice: city, platform: 0 });
  });

  it('uses a fixed rate and whole kronor', () => {
    expect(SEK_PER_EUR).toBe(11.25);
    expect(toSek(30)).toBe(338);            // 337.5 rounds up
    expect(splitSek(0.4444).market).toBe(5); // 0.44 → 4.95 → 5 kr
    expect(splitSek(0.4444).resident).toBe(4); // 3.5 rounds up, not down to 3
  });

  it('formats like sv-SE, with a non-breaking space', () => {
    expect(kr(393)).toBe('393 kr');
    expect(kr(1250)).toBe('1 250 kr');
  });

  it('picks the currency from the language', () => {
    expect(splitIn(49.9, 'sv').resident).toBe(393);
    expect(splitIn(49.9, 'pt').resident).toBe(34.93);
    expect(splitIn(49.9, 'en').resident).toBe(34.93);
    expect(formatMoney(393, 'sv')).toBe('393 kr');
    expect(formatMoney(34.93, 'en')).toBe('€34.93');
  });
});
