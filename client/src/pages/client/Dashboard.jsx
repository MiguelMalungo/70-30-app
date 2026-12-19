import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { T, useLang } from '../../context/LanguageContext';
import {
  Search, CalendarClock, User, ArrowRight, Landmark,
  Clock, CheckCircle, AlertCircle, ChevronRight, Loader,
} from 'lucide-react';
import { bookingsAPI } from '../../services/api';
import useAnalytics from '../../hooks/useAnalytics';
import { CATEGORIES, MOCK_BOOKINGS, getLabel } from '../../data/mockData';
import PageMeta from '../../components/ui/PageMeta';
import Price from '../../components/ui/Price';
import './Dashboard.css';

const STATUS_CONFIG = {
  PENDING: { label: { pt: 'Pendente', en: 'Pending' }, color: 'warning', pill: 'pill--wait', Icon: AlertCircle },
  ACCEPTED: { label: { pt: 'Confirmado', en: 'Confirmed' }, color: 'success', pill: 'pill--on', Icon: CheckCircle },
  COMPLETED: { label: { pt: 'Concluído', en: 'Completed' }, color: 'muted', pill: 'pill--done', Icon: CheckCircle },
  CANCELLED: { label: { pt: 'Cancelado', en: 'Cancelled' }, color: 'danger', pill: 'pill--off', Icon: AlertCircle },
};

/** Map a backend booking object → frontend card shape */
const mapBackendBooking = (b) => {
  const start = new Date(b.start_time);
  const name = b.mentor_name || 'Professional';
  const initials = name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);

  return {
    id: b.id,
    serviceLabel: { pt: b.skill_name || 'Serviço', en: b.skill_name || 'Service', sv: b.skill_name || 'Tjänst' },
    categoryLabel: { pt: b.category_name || 'Categoria', en: b.category_name || 'Category', sv: b.category_name || 'Kategori' },
    categorySlug: b.category_slug || '',
    professionalName: name,
    professionalAvatar: null,
    professionalInitials: initials,
    date: start.toISOString().split('T')[0],
    time: start.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }),
    address: b.address || '',
    note: b.note || '',
    price: parseFloat(b.price) || 0,
    status: b.status,
    canReview: b.status === 'COMPLETED',
    reviewed: false,
  };
};

const Dashboard = () => {
  const { user } = useAuth();
  const { lang } = useLang();
  const { trackPageView } = useAnalytics();
  const [bookings, setBookings] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(true);

  const firstName = user?.firstName || user?.username || 'Cliente';
  const topCategories = CATEGORIES.slice(0, 8);

  useEffect(() => { trackPageView('client_dashboard'); }, []);

  // Fetch real bookings from API, fall back to mock data
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await bookingsAPI.list();
        if (!cancelled) {
          const results = Array.isArray(data) ? data : data.results || [];
          setBookings(results.map(mapBackendBooking));
        }
      } catch {
        // API unavailable → fall back to mock data so UI still works
        if (!cancelled) setBookings(MOCK_BOOKINGS);
      } finally {
        if (!cancelled) setLoadingBookings(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const upcomingBookings = bookings.filter(b => ['PENDING', 'ACCEPTED'].includes(b.status));

  const formatDate = (dateStr) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString(lang === 'sv' ? 'sv-SE' : lang === 'en' ? 'en-GB' : 'pt-PT', {
      weekday: 'short', day: 'numeric', month: 'short',
    });
  };

  return (
    <div className="dashboard-page">
      <PageMeta title={lang === 'pt' ? 'Painel' : lang === 'sv' ? 'Instrumentpanel' : 'Dashboard'} />

      {/* ── Welcome ── */}
      <section className="page-head dash-hero">
        <div className="container dash-hero-container">
          <div className="bar bar--top" aria-hidden="true" />
          <div className="page-head__in dash-hero-inner">
            <div className="page-head__text dash-hero-text">
              <p className="eyebrow dash-overline">
                <T pt="Bem-vindo de volta" en="Welcome back" sv="Välkommen tillbaka" />
              </p>
              <h1>
                <T pt={`Olá, ${firstName}`} en={`Hello, ${firstName}`} sv={`Hej, ${firstName}`} />
              </h1>
              <p>
                <T
                  pt="O que precisas hoje? Pagas 30% menos do que o preço de mercado. A autarquia paga os outros 30%."
                  en="What do you need today? You pay 30% less than the market price. The council pays the other 30%."
                  sv="Vad behöver du idag? Du betalar 30&nbsp;% mindre än marknadspriset. Kommunen betalar de andra 30&nbsp;%."
                />
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Quick Actions ── */}
      <section className="dash-actions-section">
        <div className="container">
          <div className="dash-quick-actions">
            <Link to="/client/services" className="dash-action-card primary">
              <div className="dash-action-icon"><Search size={26} aria-hidden="true" /></div>
              <div className="dash-action-text">
                <h2><T pt="Pedir um serviço" en="Request a service" sv="Begär en tjänst" /></h2>
                <p><T pt="Explora 12 categorias de serviços" en="Browse 12 service categories" sv="Bläddra bland 12 tjänstkategorier" /></p>
              </div>
              <span className="dash-action-arrow" aria-hidden="true"><ArrowRight size={22} /></span>
            </Link>
            <Link to="/client/bookings" className="dash-action-card">
              <div className="dash-action-icon"><CalendarClock size={26} aria-hidden="true" /></div>
              <div className="dash-action-text">
                <h2><T pt="As minhas marcações" en="My bookings" sv="Mina bokningar" /></h2>
                <p><T pt="Ver o historial e estado das marcações" en="View booking history and status" sv="Visa bokningshistorik och status" /></p>
              </div>
              <span className="dash-action-arrow" aria-hidden="true"><ArrowRight size={22} /></span>
            </Link>
            <Link to="/client/profile" className="dash-action-card">
              <div className="dash-action-icon"><User size={26} aria-hidden="true" /></div>
              <div className="dash-action-text">
                <h2><T pt="O meu perfil" en="My profile" sv="Min profil" /></h2>
                <p><T pt="Actualiza os teus dados e preferências" en="Update your details and preferences" sv="Uppdatera dina uppgifter" /></p>
              </div>
              <span className="dash-action-arrow" aria-hidden="true"><ArrowRight size={22} /></span>
            </Link>
          </div>
        </div>
      </section>

      {/* ── Upcoming Bookings ── */}
      {loadingBookings ? (
        <section className="dash-bookings-section">
          <div className="container">
            <div className="dash-loading">
              <Loader size={24} className="spin" aria-hidden="true" />
              <T pt="A carregar reservas…" en="Loading bookings…" sv="Laddar bokningar…" />
            </div>
          </div>
        </section>
      ) : upcomingBookings.length > 0 && (
        <section className="dash-bookings-section">
          <div className="container">
            <div className="dash-section-header">
              <h2><T pt="Próximas marcações" en="Upcoming bookings" sv="Kommande bokningar" /></h2>
              <Link to="/client/bookings" className="link dash-see-all">
                <T pt="Ver todas" en="See all" sv="Se alla" /> <ChevronRight size={18} aria-hidden="true" />
              </Link>
            </div>
            <div className="dash-bookings-list">
              {upcomingBookings.map(booking => {
                const cfg = STATUS_CONFIG[booking.status];
                return (
                  <div key={booking.id} className="dash-booking-card">
                    <div className="avatar dash-booking-avatar">
                      {booking.professionalAvatar
                        ? <img src={booking.professionalAvatar} alt="" loading="lazy" />
                        : <span>{booking.professionalInitials}</span>
                      }
                    </div>
                    <div className="dash-booking-info">
                      <div className="dash-booking-service">
                        {getLabel(booking.serviceLabel, lang)}
                      </div>
                      <div className="dash-booking-pro">
                        {booking.professionalName} · {getLabel(booking.categoryLabel, lang)}
                      </div>
                      <div className="dash-booking-meta">
                        <Clock size={14} aria-hidden="true" />
                        <span>{formatDate(booking.date)} · {booking.time}</span>
                      </div>
                    </div>
                    <div className="dash-booking-right">
                      <div className={`pill ${cfg.pill} dash-status-badge status-${cfg.color}`}>
                        <cfg.Icon size={12} aria-hidden="true" />
                        {getLabel(cfg.label, lang)}
                      </div>
                      <Price market={booking.price} stack className="dash-booking-price" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ── Categories Grid ── */}
      <section className="dash-categories-section">
        <div className="container">
          <div className="dash-section-header">
            <h2><T pt="Categorias populares" en="Popular categories" sv="Populära kategorier" /></h2>
            <Link to="/client/services" className="link dash-see-all">
              <T pt="Ver todas" en="See all" sv="Se alla" /> <ChevronRight size={18} aria-hidden="true" />
            </Link>
          </div>
          <div className="dash-categories-grid">
            {topCategories.map(cat => (
              <Link
                key={cat.slug}
                to={`/client/services/${cat.slug}`}
                className="dash-cat-card"
              >
                <span className="dash-cat-icon" aria-hidden="true"><cat.Icon size={22} /></span>
                <span className="dash-cat-info">
                  <span className="dash-cat-name">{getLabel(cat.name, lang)}</span>
                  <Price market={cat.startingFrom} from className="dash-cat-price" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── Trust Strip ── */}
      <section className="facts dash-trust-strip">
        <div className="container">
          <div className="facts__in dash-trust-items">
            <div className="facts__item dash-trust-item">
              <Landmark size={20} aria-hidden="true" />
              <strong><T pt="A autarquia paga 30%" en="The council pays 30%" sv="Kommunen betalar 30&nbsp;%" /></strong>
            </div>
            <div className="facts__item dash-trust-item">
              <CheckCircle size={20} aria-hidden="true" />
              <strong><T pt="Profissionais 100% verificados" en="100% verified professionals" sv="100&nbsp;% verifierade proffs" /></strong>
            </div>
            <div className="facts__item dash-trust-item">
              <AlertCircle size={20} aria-hidden="true" />
              <strong><T pt="Cancelamento gratuito até 24h" en="Free cancellation up to 24h" sv="Gratis avbokning upp till 24h" /></strong>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Dashboard;
