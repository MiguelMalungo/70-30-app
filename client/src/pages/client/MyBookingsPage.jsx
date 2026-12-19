import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar, Clock, MapPin, Star, X, ChevronRight,
  CheckCircle, XCircle, Hourglass, Loader,
} from 'lucide-react';
import { T, useLang } from '../../context/LanguageContext';
import { bookingsAPI, reviewsAPI } from '../../services/api';
import useAnalytics, { AnalyticsEvents } from '../../hooks/useAnalytics';
import { MOCK_BOOKINGS, CATEGORIES, getLabel } from '../../data/mockData';
import PageMeta from '../../components/ui/PageMeta';
import Price from '../../components/ui/Price';
import Button from '../../components/ui/Button';
import Dialog from '../../components/ui/Dialog';
import StarInput from '../../components/ui/StarInput';
import './MyBookingsPage.css';

/* ── Tab definitions ── */
const TABS = [
  { key: 'ALL',       pt: 'Todos',     en: 'All',       sv: 'Alla' },
  { key: 'PENDING',   pt: 'Pendentes', en: 'Pending',   sv: 'Väntande' },
  { key: 'ACCEPTED',  pt: 'Próximas',  en: 'Upcoming',  sv: 'Kommande' },
  { key: 'COMPLETED', pt: 'Concluídas', en: 'Completed', sv: 'Slutförda' },
  { key: 'CANCELLED', pt: 'Canceladas', en: 'Cancelled', sv: 'Avbokade' },
];

/* ── Status config ── */
const STATUS_CONFIG = {
  PENDING:   { icon: Hourglass,    cls: 'pill--wait status-pending',   pt: 'Pendente',  en: 'Pending',   sv: 'Väntande' },
  ACCEPTED:  { icon: Calendar,     cls: 'pill--on status-upcoming',    pt: 'Confirmada', en: 'Confirmed', sv: 'Bekräftad' },
  COMPLETED: { icon: CheckCircle,  cls: 'pill--done status-completed', pt: 'Concluída', en: 'Completed', sv: 'Slutförd' },
  CANCELLED: { icon: XCircle,      cls: 'pill--off status-cancelled',  pt: 'Cancelada', en: 'Cancelled', sv: 'Avbokad' },
  REJECTED:  { icon: XCircle,      cls: 'pill--off status-cancelled',  pt: 'Rejeitada', en: 'Rejected',  sv: 'Avvisad' },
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

const MyBookingsPage = () => {
  const { lang } = useLang();
  const { track, trackPageView } = useAnalytics();
  const [activeTab, setActiveTab] = useState('ALL');
  const [reviewBooking, setReviewBooking] = useState(null);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [reviewedIds, setReviewedIds] = useState(new Set());
  const [cancelConfirm, setCancelConfirm] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null); // id of booking being acted on

  useEffect(() => { trackPageView('my_bookings'); }, []);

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
        if (!cancelled) setBookings(MOCK_BOOKINGS);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const filtered = activeTab === 'ALL'
    ? bookings
    : bookings.filter(b => b.status === activeTab);

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString(
      lang === 'en' ? 'en-GB' : lang === 'sv' ? 'sv-SE' : 'pt-PT',
      { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }
    );
  };

  const handleCancelBooking = async (id) => {
    setActionLoading(id);
    try {
      await bookingsAPI.cancel(id);
      setBookings(prev => prev.map(b => b.id === id ? { ...b, status: 'CANCELLED' } : b));
    } catch {
      // If API fails (e.g. backend not running), still update locally
      setBookings(prev => prev.map(b => b.id === id ? { ...b, status: 'CANCELLED' } : b));
    } finally {
      setActionLoading(null);
      setCancelConfirm(null);
    }
  };

  const handleSubmitReview = async () => {
    if (!reviewRating) return;
    track(AnalyticsEvents.REVIEW_SUBMITTED, { bookingId: reviewBooking.id });
    setActionLoading(reviewBooking.id);
    try {
      await reviewsAPI.create({
        booking: reviewBooking.id,
        rating: reviewRating,
        comment: reviewText,
      });
    } catch {
      // If API fails, still update UI locally
    } finally {
      setReviewedIds(prev => new Set([...prev, reviewBooking.id]));
      setBookings(prev => prev.map(b =>
        b.id === reviewBooking.id ? { ...b, canReview: false, reviewed: true } : b
      ));
      setActionLoading(null);
      setReviewBooking(null);
      setReviewRating(0);
      setReviewText('');
    }
  };

  const getCatIcon = (slug) => {
    const cat = CATEGORIES.find(c => c.slug === slug);
    return cat ? cat.Icon : null;
  };

  return (
    <div className="bookings-page">
      <PageMeta title={lang === 'pt' ? 'Reservas' : lang === 'sv' ? 'Bokningar' : 'Bookings'} />

      <section className="page-head mbp-hero">
        <div className="container">
          <div className="bar bar--top" aria-hidden="true" />
          <div className="page-head__in mbp-hero-content">
            <div className="page-head__text">
              <h1 className="mbp-hero-title"><T pt="As minhas reservas" en="My bookings" sv="Mina bokningar" /></h1>
              <p className="mbp-hero-sub">
                <T pt="Gere e acompanha todos os teus serviços agendados." en="Manage and track all your scheduled services." sv="Hantera och spåra alla dina schemalagda tjänster." />
              </p>
            </div>
            <div className="page-head__aside">
              <Button as={Link} to="/client/services" className="mbp-hero-btn">
                <T pt="+ Nova reserva" en="+ New booking" sv="+ Ny bokning" />
              </Button>
            </div>
          </div>
        </div>
      </section>

      <div className="container mbp-body">

        {/* Tabs */}
        <div className="chips mbp-tabs">
          {TABS.map(tab => {
            const count = tab.key === 'ALL'
              ? bookings.length
              : bookings.filter(b => b.status === tab.key).length;
            return (
              <button
                key={tab.key}
                type="button"
                className={`chip mbp-tab ${activeTab === tab.key ? 'active' : ''}`}
                aria-pressed={activeTab === tab.key}
                onClick={() => setActiveTab(tab.key)}
              >
                {tab[lang] || tab.en}
                {count > 0 && <span className="chip__n mbp-tab-count">{count}</span>}
              </button>
            );
          })}
        </div>

        {/* Booking list */}
        {loading ? (
          <div className="empty mbp-empty">
            <Loader size={32} className="spin" aria-hidden="true" />
            <h3><T pt="A carregar reservas…" en="Loading bookings…" sv="Laddar bokningar…" /></h3>
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty mbp-empty">
            <Calendar size={48} strokeWidth={1.5} aria-hidden="true" />
            <h3><T pt="Nenhuma reserva encontrada" en="No bookings found" sv="Inga bokningar hittades" /></h3>
            <p>
              <T
                pt="Ainda não tens reservas nesta categoria."
                en="You don't have any bookings in this category."
                sv="Du har inga bokningar i den här kategorin."
              />
            </p>
            <Link to="/client/services" className="btn-primary">
              <T pt="Explorar serviços" en="Browse services" sv="Utforska tjänster" />
            </Link>
          </div>
        ) : (
          <div className="mbp-list">
            {filtered.map(booking => {
              const cfg = STATUS_CONFIG[booking.status] || STATUS_CONFIG.PENDING;
              const StatusIcon = cfg.icon;
              const CatIcon = getCatIcon(booking.categorySlug);
              const isReviewed = booking.reviewed || reviewedIds.has(booking.id);

              return (
                <article key={booking.id} className={`panel mbp-card ${booking.status.toLowerCase()}`}>
                  {/* Card header */}
                  <div className="mbp-card-header">
                    <div className="mbp-cat-icon" aria-hidden="true">
                      {CatIcon && <CatIcon size={22} />}
                    </div>
                    <div className="mbp-card-info">
                      <h2 className="mbp-service-name">{getLabel(booking.serviceLabel, lang)}</h2>
                      <span className="mbp-cat-name">{getLabel(booking.categoryLabel, lang)}</span>
                    </div>
                    <div className={`pill mbp-status-badge ${cfg.cls}`}>
                      <StatusIcon size={13} aria-hidden="true" />
                      {cfg[lang] || cfg.en}
                    </div>
                  </div>

                  {/* Card body */}
                  <div className="mbp-card-body">
                    <div className="mbp-pro-row">
                      <div className="avatar avatar--sm mbp-pro-avatar">
                        {booking.professionalAvatar
                          ? <img src={booking.professionalAvatar} alt="" loading="lazy" />
                          : <span>{booking.professionalInitials}</span>
                        }
                      </div>
                      <span className="mbp-pro-name">{booking.professionalName}</span>
                    </div>

                    <div className="mbp-meta-grid">
                      <div className="mbp-meta-item">
                        <Calendar size={16} aria-hidden="true" />
                        <span>{formatDate(booking.date)}</span>
                      </div>
                      <div className="mbp-meta-item">
                        <Clock size={16} aria-hidden="true" />
                        <span>{booking.time}</span>
                      </div>
                      <div className="mbp-meta-item">
                        <MapPin size={16} aria-hidden="true" />
                        <span>{booking.address}</span>
                      </div>
                    </div>

                    {booking.note && (
                      <p className="mbp-note">&ldquo;{booking.note}&rdquo;</p>
                    )}
                  </div>

                  {/* Card footer */}
                  <div className="mbp-card-footer">
                    <Price market={booking.price} className="mbp-price" />
                    <div className="mbp-actions">
                      {booking.status === 'PENDING' && (
                        <button
                          type="button"
                          className="btn-danger btn-sm mbp-btn-cancel"
                          onClick={() => setCancelConfirm(booking)}
                        >
                          <X size={16} aria-hidden="true" />
                          <T pt="Cancelar" en="Cancel" sv="Avboka" />
                        </button>
                      )}
                      {booking.status === 'COMPLETED' && !isReviewed && booking.canReview && (
                        <button
                          type="button"
                          className="btn-solid btn-sm mbp-btn-review"
                          onClick={() => { setReviewBooking(booking); setReviewRating(0); setReviewText(''); }}
                        >
                          <Star size={16} aria-hidden="true" />
                          <T pt="Avaliar" en="Leave review" sv="Lämna omdöme" />
                        </button>
                      )}
                      {booking.status === 'COMPLETED' && isReviewed && (
                        <span className="pill pill--done mbp-reviewed-badge">
                          <T pt="Avaliado" en="Reviewed" sv="Omdöme lämnat" />
                        </span>
                      )}
                      <Link
                        to={`/client/services/${booking.categorySlug}`}
                        className="btn-ghost btn-sm mbp-btn-rebook"
                      >
                        <T pt="Reservar de novo" en="Book again" sv="Boka igen" />
                        <ChevronRight size={16} aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Cancel Confirm Modal ── */}
      {cancelConfirm && (
        <Dialog
          className="mbp-modal"
          onClose={() => setCancelConfirm(null)}
          title={<T pt="Cancelar reserva?" en="Cancel booking?" sv="Avboka bokning?" />}
          sub={
            <T
              pt="Tens a certeza que queres cancelar esta reserva? Esta ação não pode ser desfeita."
              en="Are you sure you want to cancel this booking? This action cannot be undone."
              sv="Är du säker på att du vill avboka denna bokning? Åtgärden kan inte ångras."
            />
          }
        >
          <div className="modal-line mbp-modal-service">
            {getLabel(cancelConfirm.serviceLabel, lang)} · {cancelConfirm.date} {cancelConfirm.time}
          </div>
          <div className="modal-actions mbp-modal-actions">
            <button type="button" className="btn-ghost mbp-modal-btn-secondary" onClick={() => setCancelConfirm(null)}>
              <T pt="Voltar" en="Go back" sv="Tillbaka" />
            </button>
            <button
              type="button"
              className="btn-danger mbp-modal-btn-danger"
              onClick={() => handleCancelBooking(cancelConfirm.id)}
              disabled={actionLoading === cancelConfirm.id}
            >
              {actionLoading === cancelConfirm.id
                ? <Loader size={16} className="spin" aria-hidden="true" />
                : <X size={16} aria-hidden="true" />}
              <T pt="Confirmar cancelamento" en="Confirm cancellation" sv="Bekräfta avbokning" />
            </button>
          </div>
        </Dialog>
      )}

      {/* ── Review Modal ── */}
      {reviewBooking && (
        <Dialog
          className="mbp-modal"
          onClose={() => setReviewBooking(null)}
          title={<T pt="Avaliar serviço" en="Review service" sv="Betygsätt tjänst" />}
          sub={<>{getLabel(reviewBooking.serviceLabel, lang)} · {reviewBooking.professionalName}</>}
        >
          {/* Star selector */}
          <div className="mbp-star-block">
            <StarInput
              value={reviewRating}
              onChange={setReviewRating}
              className="mbp-star-row"
              btnClassName="mbp-star-btn"
              label={lang === 'pt' ? 'Avaliação' : lang === 'sv' ? 'Betyg' : 'Rating'}
            />
            <p className="mbp-star-label" aria-live="polite">
              {reviewRating === 5 ? <T pt="Excelente!" en="Excellent!" sv="Utmärkt!" />
                : reviewRating === 4 ? <T pt="Muito bom" en="Very good" sv="Mycket bra" />
                : reviewRating === 3 ? <T pt="Satisfatório" en="Satisfactory" sv="Tillfredsställande" />
                : reviewRating === 2 ? <T pt="Razoável" en="Fair" sv="Okej" />
                : reviewRating === 1 ? <T pt="Mau" en="Poor" sv="Dåligt" />
                : null}
            </p>
          </div>

          <textarea
            className="input mbp-review-textarea"
            rows={4}
            aria-label={lang === 'pt' ? 'Comentário' : lang === 'sv' ? 'Kommentar' : 'Comment'}
            placeholder={
              lang === 'en'
                ? 'Share your experience with this professional...'
                : lang === 'sv'
                ? 'Dela din erfarenhet av detta proffs...'
                : 'Partilha a tua experiência com este profissional...'
            }
            value={reviewText}
            onChange={e => setReviewText(e.target.value)}
          />

          <div className="modal-actions mbp-modal-actions">
            <button type="button" className="btn-ghost mbp-modal-btn-secondary" onClick={() => setReviewBooking(null)}>
              <T pt="Cancelar" en="Cancel" sv="Avbryt" />
            </button>
            <Button
              className="btn--inline mbp-modal-btn-primary"
              disabled={!reviewRating || !!actionLoading}
              onClick={handleSubmitReview}
              go={actionLoading ? <Loader size={20} className="spin" /> : undefined}
            >
              <T pt="Submeter avaliação" en="Submit review" sv="Skicka omdöme" />
            </Button>
          </div>
        </Dialog>
      )}
    </div>
  );
};

export default MyBookingsPage;
