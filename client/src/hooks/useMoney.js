import { useLang } from '../context/LanguageContext';
import { splitIn, formatMoney, usesSek } from '../utils/money';

/**
 * Prices in the currency of the UI language: euros, or whole kronor in Swedish.
 * `split(market)` takes a catalogue price in euros and returns the 70/30 split in that currency;
 * `money(n)` formats an amount that is already in it.
 */
export function useMoney() {
  const { lang } = useLang();
  return {
    sek: usesSek(lang),
    split: (market) => splitIn(market, lang),
    money: (n) => formatMoney(n, lang),
  };
}
