import React, { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  Clock, CheckCircle, XCircle,
  ShieldCheck, CalendarClock, Headphones, ArrowRight, Loader,
} from 'lucide-react';
import { T, useLang } from '../../context/LanguageContext';
import { CATEGORIES, SUBCATEGORIES, PROFESSIONALS, getLabel } from '../../data/mockData';
import { mentorSearchAPI } from '../../services/api';
import useAnalytics, { AnalyticsEvents } from '../../hooks/useAnalytics';
import PageMeta from '../../components/ui/PageMeta';
import { useMoney } from '../../hooks/useMoney';
import Button from '../../components/ui/Button';
import './ServiceDetailPage.css';

/* Map a backend mentor-search result → frontend pro card shape */
const mapBackendPro = (item) => {
  const name = `${item.first_name || ''} ${item.last_name || ''}`.trim() || item.username;
  const initials = name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  return {
    id: item.user_id,
    backendId: item.user_id,
    name,
    initials,
    avatar: item.avatar || null,
    bio: item.bio || '',
    yearsExp: item.years_of_experience || 0,
    location: item.distance_km != null ? `${item.distance_km} km` : '',
    badge: item.proficiency === 'MASTER' ? 'MASTER' : 'EXPERT',
    verifiedSince: 2024,
    completedJobs: 0,
  };
};

const ServiceDetailPage = () => {
  const { category, sub } = useParams();
  const { lang } = useLang();
  const { split, money } = useMoney();
  const navigate = useNavigate();
  const { track, trackPageView } = useAnalytics();

  const cat = CATEGORIES.find(c => c.slug === category);
  const subs = SUBCATEGORIES[category] || [];
  const service = subs.find(s => s.slug === sub);

  const serviceLabel = service ? getLabel(service.name, lang) : '';
  useEffect(() => { trackPageView('service_detail'); }, []);
  useEffect(() => {
    if (category && sub) {
      track(AnalyticsEvents.SERVICE_VIEWED, { category, sub });
    }
  }, [category, sub]);

  // ── Professionals: real API with mock fallback ──
  const [availablePros, setAvailablePros] = useState([]);
  const [loadingPros, setLoadingPros] = useState(true);

  useEffect(() => {
    if (!category) return;
    let cancelled = false;
    (async () => {
      try {
        const { data } = await mentorSearchAPI.byCategory(category);
        const results = Array.isArray(data) ? data : data.results || [];
        if (!cancelled) {
          // De-duplicate by user_id (API may return multiple UserSkill rows per user)
          const seen = new Set();
          const unique = [];
          for (const item of results) {
            if (!seen.has(item.user_id)) {
              seen.add(item.user_id);
              unique.push(mapBackendPro(item));
            }
          }
          setAvailablePros(unique.slice(0, 4));
        }
      } catch {
        // Fallback to mock data
        if (!cancelled) {
          setAvailablePros(PROFESSIONALS.filter(p => p.skills.includes(category)).slice(0, 4));
        }
      } finally {
        if (!cancelled) setLoadingPros(false);
      }
    })();
    return () => { cancelled = true; };
  }, [category]);

  if (!cat || !service) {
    return (
      <div className="sdp-not-found container empty">
        <h2><T pt="Serviço não encontrado." en="Service not found." sv="Tjänst ej hittad." /></h2>
        <Link to={`/client/services/${category || ''}`} className="btn-primary">
          <T pt="← Voltar" en="← Back" sv="← Tillbaka" />
        </Link>
      </div>
    );
  }

  const handleBookNow = (proId) => {
    const params = new URLSearchParams({ service: sub, category, ...(proId ? { pro: proId } : {}) });
    navigate(`/client/wizard?${params.toString()}`);
  };

  return (
    <div className="service-detail-page">
      <PageMeta title={serviceLabel || (lang === 'pt' ? 'Detalhes' : lang === 'sv' ? 'Detaljer' : 'Details')} />

      <section className="page-head sdp-head">
        <div className="container">
          <div className="bar bar--top" aria-hidden="true" />
          <div className="page-head__text sdp-header">
            <Link to={`/client/services/${category}`} className="eyebrow sdp-category-tag">
              <cat.Icon size={18} aria-hidden="true" />
              {getLabel(cat.name, lang)}
            </Link>
            <h1>{getLabel(service.name, lang)}</h1>
          </div>
        </div>
      </section>

      <div className="container">
        <div className="sdp-layout">
          {/* ── Main Content ── */}
          <div className="sdp-main">
            {/* Description */}
            <div className="sdp-section">
              <h2><T pt="Sobre este serviço" en="About this service" sv="Om denna tjänst" /></h2>
              <p className="sdp-full-desc">{getLabel(service.fullDesc, lang)}</p>
            </div>

            {/* Included */}
            <div className="sdp-section">
              <h2><T pt="O que está incluído" en="What's included" sv="Vad ingår" /></h2>
              <ul className="sdp-included-list">
                {(getLabel(service.included, lang) || []).map((item, i) => (
                  <li key={i}>
                    <CheckCircle size={18} className="sdp-check" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Not included */}
            <div className="sdp-section">
              <h2><T pt="Não incluído" en="Not included" sv="Ingår ej" /></h2>
              <ul className="sdp-excluded-list">
                {(getLabel(service.notIncluded, lang) || []).map((item, i) => (
                  <li key={i}>
                    <XCircle size={18} className="sdp-x" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

          </div>

          {/* ── Sidebar ── */}
          <aside className="sdp-sidebar">
            <div className="panel sdp-price-box">
              <div className="sdp-price-label">
                <T pt="Pagas a partir de" en="You pay from" sv="Du betalar från" />
              </div>
              <div className="sdp-price-value">{money(split(service.price).resident)}</div>
              <dl className="rows sdp-price-split">
                <div>
                  <dt><T pt="Preço de mercado" en="Market price" sv="Marknadspris" /></dt>
                  <dd><del>{money(split(service.price).market)}</del></dd>
                </div>
                <div className="is-city">
                  <dt><T pt="A autarquia paga" en="The council pays" sv="Kommunen betalar" /></dt>
                  <dd>{money(split(service.price).city)}</dd>
                </div>
              </dl>
              <div className="sdp-duration-pill">
                <Clock size={16} aria-hidden="true" />
                {getLabel(service.duration, lang)}
              </div>
              <p className="sdp-price-note">
                <T
                  pt="Preço fixo, confirmado antes de iniciar. A autarquia paga os outros 30%, que são o salário do aprendiz. O mentor recebe o que pagas."
                  en="Fixed price, confirmed before starting. The council pays the other 30%, which is the apprentice's wage. The mentor gets what you pay."
                  sv="Fast pris, bekräftat innan start. Kommunen betalar de andra 30&nbsp;%, som är lärlingens lön. Mentorn får det du betalar."
                />
              </p>
              <Button
                block
                className="sdp-book-btn"
                onClick={() => handleBookNow(null)}
              >
                <T pt="Reservar agora" en="Book now" sv="Boka nu" />
              </Button>
              <ul className="sdp-trust-badges">
                <li className="sdp-trust-badge">
                  <ShieldCheck size={17} aria-hidden="true" />
                  <T pt="100% Verificado" en="100% Verified" sv="100&nbsp;% Verifierad" />
                </li>
                <li className="sdp-trust-badge">
                  <CalendarClock size={17} aria-hidden="true" />
                  <T pt="Cancelamento gratuito" en="Free cancellation" sv="Gratis avbokning" />
                </li>
                <li className="sdp-trust-badge">
                  <Headphones size={17} aria-hidden="true" />
                  <T pt="Suporte 24/7" en="24/7 Support" sv="Support 24/7" />
                </li>
              </ul>
            </div>
          </aside>
        </div>

        {/* ── Available Professionals ── */}
        <section className="sdp-pros-section">
          <h2 className="sdp-pros-title">
            <T pt="Profissionais disponíveis" en="Available professionals" sv="Tillgängliga proffs" />
          </h2>
          {loadingPros ? (
            <div className="sdp-pros-loading">
              <Loader size={24} className="sdp-spinner spin" aria-hidden="true" />
              <T pt="A procurar profissionais..." en="Searching professionals..." sv="Söker proffs..." />
            </div>
          ) : availablePros.length === 0 ? (
            <p className="sdp-no-pros">
              <T
                pt="Nenhum profissional disponível de momento. Tente mais tarde."
                en="No professionals available at the moment. Try again later."
                sv="Inga proffs tillgängliga just nu. Försök igen senare."
              />
            </p>
          ) : (
            <div className="sdp-pros-grid">
              {availablePros.map(pro => (
                <div key={pro.id} className="sdp-pro-card">
                  <div className="avatar avatar--lg sdp-pro-avatar">
                    {pro.avatar
                      ? <img src={pro.avatar} alt="" loading="lazy" />
                      : <span>{pro.initials}</span>
                    }
                  </div>
                  <div className="sdp-pro-info">
                    <div className="sdp-pro-name">{pro.name}</div>
                    <div className="sdp-pro-location">{pro.location}</div>
                    <div className="sdp-pro-meta">
                      <span className="tag tag--70 sdp-pro-badge">
                        {pro.badge === 'MASTER'
                          ? <T pt="Mestre" en="Master" sv="Mästare" />
                          : <T pt="Mentor" en="Mentor" sv="Mentor" />}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-solid btn-sm sdp-pro-book-btn"
                    onClick={() => handleBookNow(pro.id)}
                  >
                    <T pt="Reservar" en="Book" sv="Boka" />
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default ServiceDetailPage;
