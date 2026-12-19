import { describe, it, expect } from 'vitest';
import { splitPrice, residentPrice } from './money.js';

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
