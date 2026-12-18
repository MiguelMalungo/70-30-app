import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, MapPin, SlidersHorizontal, X } from 'lucide-react';
import { T, useLang } from '../../context/LanguageContext';
import { CATEGORIES, getLabel } from '../../data/mockData';
import PageMeta from '../../components/ui/PageMeta';
import useAnalytics, { AnalyticsEvents } from '../../hooks/useAnalytics';
import useToolStage from '../../three/useToolStage';
import './ServicesPage.css';

const CITIES = [
  { id: 'all', name: { pt: 'Todas as cidades', en: 'All cities', sv: 'Alla städer' } },
  { id: 'lisboa', name: { pt: 'Lisboa', en: 'Lisbon', sv: 'Lissabon' }, lat: 38.7223, lng: -9.1393 },
  { id: 'porto', name: { pt: 'Porto', en: 'Porto', sv: 'Porto' }, lat: 41.1579, lng: -8.6291 },
  { id: 'braga', name: { pt: 'Braga', en: 'Braga', sv: 'Braga' }, lat: 41.5518, lng: -8.4229 },
  { id: 'coimbra', name: { pt: 'Coimbra', en: 'Coimbra', sv: 'Coimbra' }, lat: 40.2033, lng: -8.4103 },
  { id: 'faro', name: { pt: 'Faro', en: 'Faro', sv: 'Faro' }, lat: 37.0194, lng: -7.9304 },
];

const SORT_OPTIONS = [
  { id: 'popular', label: { pt: 'Mais popular', en: 'Most popular', sv: 'Mest populär' } },
  { id: 'price-asc', label: { pt: 'Preço: menor', en: 'Price: low', sv: 'Pris: lågt' } },
  { id: 'price-desc', label: { pt: 'Preço: maior', en: 'Price: high', sv: 'Pris: högt' } },
  { id: 'pros', label: { pt: 'Mais profissionais', en: 'Most pros', sv: 'Flest proffs' } },
];

const ServicesPage = () => {
  const { lang } = useLang();
  const { track } = useAnalytics();
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('all');
  const [sort, setSort] = useState('popular');
  const t = (pt, en, sv) => ({ pt, en, sv }[lang] ?? en);

  let filtered = CATEGORIES.filter(cat =>
    getLabel(cat.name, lang).toLowerCase().includes(query.toLowerCase()) ||
    getLabel(cat.desc, lang).toLowerCase().includes(query.toLowerCase())
  );

  // Sort
  if (sort === 'price-asc') filtered = [...filtered].sort((a, b) => a.startingFrom - b.startingFrom);
  if (sort === 'price-desc') filtered = [...filtered].sort((a, b) => b.startingFrom - a.startingFrom);
  if (sort === 'pros') filtered = [...filtered].sort((a, b) => b.proCount - a.proCount);

  const selectedCity = CITIES.find(c => c.id === city);

  // The one place in the app with 3D: each category tile gets the site's tool for its trade.
  const { hostRef, slotRef, live } = useToolStage(filtered.map(c => c.slug).join(','));

  return (
    <div className="services-page">
      <PageMeta
        title={lang === 'pt' ? 'Serviços' : lang === 'sv' ? 'Tjänster' : 'Services'}
        description={lang === 'pt' ? 'Descobre todos os serviços domésticos disponíveis.' : 'Discover all available home services.'}
      />

      <section className="page-head sp-hero">
        <div className="container">
          <div className="bar bar--top" aria-hidden="true" />
          <div className="page-head__in sp-hero-inner">
            <div className="page-head__text sp-hero-text">
              <p className="eyebrow sp-overline"><T pt="Todos os serviços" en="All services" sv="Alla tjänster" /></p>
              <h1>
                <T pt="O que precisas hoje?" en="What do you need today?" sv="Vad behöver du idag?" />
              </h1>
              <p>
                <T
                  pt="Profissionais verificados para todos os serviços domésticos — rápido, fixo e garantido."
                  en="Verified professionals for all home services — fast, fixed price and guaranteed."
                  sv="Verifierade proffs för alla hemtjänster — snabbt, fast pris och garanterat."
                />
              </p>
            </div>
            <label className="input-wrap sp-search-bar">
              <span className="sr-only"><T pt="Pesquisar serviço" en="Search service" sv="Sök tjänst" /></span>
              <Search size={20} className="sp-search-icon" aria-hidden="true" />
              <input
                type="search"
                placeholder={lang === 'sv' ? 'Sök tjänst…' : lang === 'en' ? 'Search service…' : 'Pesquisar serviço…'}
                value={query}
                onChange={e => setQuery(e.target.value)}
                className="input sp-search-input"
              />
            </label>
          </div>
        </div>
      </section>

      {/* Filters bar */}
      <section className="sp-filters-bar">
        <div className="container sp-filters-inner">
          <label className="input-wrap sp-filter-group">
            <span className="sr-only"><T pt="Cidade" en="City" sv="Stad" /></span>
            <MapPin size={16} aria-hidden="true" />
            <select
              value={city}
              onChange={e => { setCity(e.target.value); track(AnalyticsEvents.FILTER_APPLIED, { type: 'city', value: e.target.value }); }}
              className="input sp-filter-select"
            >
              {CITIES.map(c => (
                <option key={c.id} value={c.id}>{getLabel(c.name, lang)}</option>
              ))}
            </select>
          </label>

          <label className="input-wrap sp-filter-group">
            <span className="sr-only"><T pt="Ordenar por" en="Sort by" sv="Sortera efter" /></span>
            <SlidersHorizontal size={16} aria-hidden="true" />
            <select
              value={sort}
              onChange={e => { setSort(e.target.value); track(AnalyticsEvents.FILTER_APPLIED, { type: 'sort', value: e.target.value }); }}
              className="input sp-filter-select"
            >
              {SORT_OPTIONS.map(s => (
                <option key={s.id} value={s.id}>{getLabel(s.label, lang)}</option>
              ))}
            </select>
          </label>

          {city !== 'all' && (
            <span className="chip active sp-filter-tag">
              <MapPin size={14} aria-hidden="true" />
              {getLabel(selectedCity.name, lang)}
              <button
                type="button"
                onClick={() => setCity('all')}
                className="sp-filter-tag-x"
                aria-label={t('Ver todas as cidades', 'Show all cities', 'Visa alla städer')}
              >
                <X size={14} aria-hidden="true" />
              </button>
            </span>
          )}

          {filtered.length > 0 && (
            <p className="sp-results-count" aria-live="polite">
              {filtered.length} <T pt="categorias disponíveis" en="categories available" sv="kategorier tillgängliga" />
              {city !== 'all' && (
                <span className="sp-results-city">
                  {' '}<T pt="em" en="in" sv="i" /> {getLabel(selectedCity.name, lang)}
                </span>
              )}
            </p>
          )}
        </div>
      </section>

      {/* Category grid: flat icons at first, the 3D tools once they are drawn */}
      <section className="sp-grid-section">
        <div className="container">
          <div className={`tools ${live ? 'is-live' : ''}`} ref={hostRef}>
            {filtered.length === 0 ? (
              <div className="empty sp-empty">
                <p><T pt="Nenhuma categoria encontrada." en="No categories found." sv="Inga kategorier hittades." /></p>
              </div>
            ) : (
              <div className="areas sp-categories-grid">
                {filtered.map(cat => (
                  <Link
                    key={cat.slug}
                    to={`/client/services/${cat.slug}`}
                    className="area sp-cat-card"
                    data-tool={cat.slug}
                  >
                    <span className="area__stage" aria-hidden="true"><cat.Icon /></span>
                    <h3 className="area__name sp-cat-name">{getLabel(cat.name, lang)}</h3>
                    <p className="area__from sp-cat-price">
                      <span className="sp-cat-price-from"><T pt="A partir de" en="From" sv="Från" /></span>{' '}
                      <span className="sp-cat-price-val">€{cat.startingFrom.toFixed(2)}</span>
                    </p>
                    <p className="sp-cat-desc">{getLabel(cat.desc, lang)}</p>
                    <p className="sp-cat-meta">
                      <span className="sp-cat-subs">{cat.subCount} <T pt="serviços" en="services" sv="tjänster" /></span>
                      <span className="sp-cat-pros">{cat.proCount} <T pt="profissionais" en="professionals" sv="proffs" /></span>
                      {city !== 'all' && (
                        <span className="sp-cat-location">
                          <MapPin size={12} aria-hidden="true" /> {getLabel(selectedCity.name, lang)}
                        </span>
                      )}
                    </p>
                  </Link>
                ))}
              </div>
            )}
            <div className="tools__gl" ref={slotRef} aria-hidden="true" />
          </div>
        </div>
      </section>

      {/* Bottom Trust */}
      <section className="facts sp-trust">
        <div className="container facts__in sp-trust-inner">
          <div className="facts__item sp-trust-item">
            <strong><T pt="Preço fixo antes de confirmar" en="Fixed price before confirming" sv="Fast pris innan bekräftelse" /></strong>
            <span><T pt="Sem surpresas ni orçamentos" en="No price surprises" sv="Inga prisöverraskningar" /></span>
          </div>
          <div className="facts__item sp-trust-item">
            <strong><T pt="Cancelamento gratuito" en="Free cancellation" sv="Gratis avbokning" /></strong>
            <span><T pt="Até 24h antes do serviço" en="Up to 24h before service" sv="Upp till 24h innan" /></span>
          </div>
          <div className="facts__item sp-trust-item">
            <strong><T pt="Suporte em tempo real" en="Real-time support" sv="Support i realtid" /></strong>
            <span><T pt="Equipa disponível durante o serviço" en="Team available during service" sv="Team tillgängligt under tjänst" /></span>
          </div>
        </div>
      </section>
    </div>
  );
};

export default ServicesPage;
