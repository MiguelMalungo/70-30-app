import { T } from '../../context/LanguageContext';
import { useMoney } from '../../hooks/useMoney';

/**
 * A price as the resident sees it: what they pay (70% of the market value) and, struck through,
 * the market value itself. The autarquia pays the difference.
 * `market` is the catalogue price; `from` reads "Pagas a partir de" for a category's lowest price.
 */
export default function Price({ market, from = false, stack = false, className = '' }) {
  const { split, money } = useMoney();
  const shown = split(market);   // in kronor when the language is Swedish
  return (
    <span className={`price${stack ? ' price--stack' : ''} ${className}`.trim()}>
      <span className="price__k">
        {from
          ? <T pt="Pagas a partir de" en="You pay from" sv="Du betalar från" />
          : <T pt="Pagas" en="You pay" sv="Du betalar" />}
      </span>{' '}
      <strong className="price__pay">{money(shown.resident)}</strong>{' '}
      <del className="price__market">
        <span className="sr-only"><T pt="Preço de mercado" en="Market price" sv="Marknadspris" /> </span>
        {money(shown.market)}
      </del>
    </span>
  );
}
