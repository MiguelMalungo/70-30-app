import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { T, useLang } from '../../context/LanguageContext';
import {
  Briefcase, CheckCircle, XCircle, Euro,
  MapPin, Calendar, ChevronRight, Loader,
  AlertCircle, Hourglass, Banknote, TrendingUp, X,
} from 'lucide-react';
import { bookingsAPI } from '../../services/api';
import useAnalytics from '../../hooks/useAnalytics';
import PageMeta from '../../components/ui/PageMeta';
import Dialog from '../../components/ui/Dialog';
import Button from '../../components/ui/Button';
import { useMoney } from '../../hooks/useMoney';
import './Dashboard.css';

const STATUS_CONFIG = {
  PENDING:   { icon: Hourglass,   cls: 'pro-status-pending pill--wait',   pt: 'Pendente',  en: 'Pending',   sv: 'Väntande' },
  ACCEPTED:  { icon: Calendar,    cls: 'pro-status-active pill--on',      pt: 'Activo',    en: 'Active',    sv: 'Aktivt' },
  COMPLETED: { icon: CheckCircle, cls: 'pro-status-done pill--done',      pt: 'Concluído', en: 'Completed', sv: 'Slutfört' },
  CANCELLED: { icon: XCircle,     cls: 'pro-status-cancelled pill--off',  pt: 'Cancelado', en: 'Cancelled', sv: 'Avbokat' },
  REJECTED:  { icon: XCircle,     cls: 'pro-status-cancelled pill--off',  pt: 'Rejeitado', en: 'Rejected',  sv: 'Avvisat' },
};

// The money model lives in utils/money: the mentor gets 70% of a job's market value (what the
// resident pays), the apprentice 30% (paid by the autarquia), and the platform nothing.
// The backend's MENTEE is the resident; APPRENTICE is the apprentice.
const isApprenticeRole = (role) => role === 'APPRENTICE';
// `split` is a job's split in the currency shown (whole kronor in Swedish)
const myShare = (split, role) => (isApprenticeRole(role) ? split.apprentice : split.mentor);

const mapBooking = (b) => {
  const start = new Date(b.start_time);
  const client = b.mentee_name || b.client_name || 'Morador';
  const initials = client.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  const price = parseFloat(b.price) || 80;
  return {
    id: b.id, clientName: client, clientInitials: initials,
    service: b.skill_name || 'Serviço', category: b.category_name || '',
    categorySlug: b.category_slug || '',
    date: start.toISOString().split('T')[0],
    time: start.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }),
    address: b.address || '', note: b.note || '',
    price, status: b.status,
  };
};

const MOCK_GIGS = [
  { id: 101, clientName: 'Mariana Silva', clientInitials: 'MS', service: 'Reparação de torneira', category: 'Canalização', categorySlug: 'canalizacao', date: '2026-03-18', time: '10:00', address: 'Rua Augusta 22, Lisboa', note: 'Torneira a pingar há 3 dias.', price: 80, status: 'PENDING' },
  { id: 102, clientName: 'Carlos Fonseca', clientInitials: 'CF', service: 'Instalação de tomadas', category: 'Eletricidade', categorySlug: 'eletricidade', date: '2026-03-20', time: '14:00', address: 'Av. da Liberdade 100, Lisboa', note: '', price: 120, status: 'PENDING' },
  { id: 103, clientName: 'Ana Rodrigues', clientInitials: 'AR', service: 'Montagem de móveis IKEA', category: 'Montagem', categorySlug: 'montagem', date: '2026-03-16', time: '09:00', address: 'Rua de Santa Catarina 5, Porto', note: 'Mesa e 2 cadeiras.', price: 60, status: 'ACCEPTED' },
  { id: 104, clientName: 'Pedro Matos', clientInitials: 'PM', service: 'Pintura de quarto', category: 'Pintura', categorySlug: 'pintura', date: '2026-03-10', time: '08:00', address: 'Rua do Carmo 14, Lisboa', note: '', price: 180, status: 'COMPLETED' },
  { id: 105, clientName: 'Sofia Torres', clientInitials: 'ST', service: 'Corte de relva', category: 'Jardim', categorySlug: 'jardim', date: '2026-03-08', time: '11:00', address: 'Rua das Flores 8, Cascais', note: '', price: 50, status: 'COMPLETED' },
];

const COLUMNS = [
  { key: 'PENDING',   pt: 'Oportunidades', en: 'Opportunities', sv: 'Möjligheter', color: 'orange' },
  { key: 'ACCEPTED',  pt: 'Em curso',       en: 'In Progress',   sv: 'Pågående',    color: 'blue' },
  { key: 'COMPLETED', pt: 'Histórico',      en: 'History',       sv: 'Historik',    color: 'green' },
];

const JobDetailsModal = ({ booking, onClose, onAccept, onReject, actionLoading, lang, role }) => {
  const { split, money } = useMoney();
  if (!booking) return null;
  const shown = split(booking.price);
  const cfg = STATUS_CONFIG[booking.status] || STATUS_CONFIG.PENDING;
  const StatusIcon = cfg.icon;
  return (
    <Dialog title={booking.clientName} sub={booking.service} onClose={onClose} className="pro-modal">
      <div className="pro-modal-header">
        <span className="avatar pro-modal-avatar" aria-hidden="true">{booking.clientInitials}</span>
        <span className={`pill pro-status-badge ${cfg.cls}`}>
          <StatusIcon size={12} />{cfg[lang] || cfg.en}
        </span>
      </div>
      <ul className="pro-modal-details">
        <li className="pro-modal-detail-row"><Calendar size={16} aria-hidden="true" /><span>{booking.date} · {booking.time}</span></li>
        {booking.address && <li className="pro-modal-detail-row"><MapPin size={16} aria-hidden="true" /><span>{booking.address}</span></li>}
        {booking.note && <li className="pro-modal-detail-row"><AlertCircle size={16} aria-hidden="true" /><span>&ldquo;{booking.note}&rdquo;</span></li>}
      </ul>
      <div className="pro-modal-payout">
        <h3 className="pro-modal-payout-title"><Banknote size={16} aria-hidden="true" /><T pt="Divisão de pagamento" en="Payment split" sv="Betalningsdelning" /></h3>
        <div className="rows pro-modal-payout-rows">
          <div className="pro-modal-payout-row"><span className="k"><T pt="Valor do trabalho" en="Job value" sv="Jobbets värde" /></span><strong className="v">{money(shown.market)}</strong></div>
          <div className={`pro-modal-payout-row is-70${isApprenticeRole(role) ? ' muted' : ' highlight'}`}><span className="k"><span className="dot" aria-hidden="true" />{isApprenticeRole(role) ? <T pt="Mentor (70%)" en="Mentor (70%)" sv="Mentor (70&nbsp;%)" /> : <T pt="O teu ganho (70%)" en="Your payout (70%)" sv="Din utbetalning (70&nbsp;%)" />}</span><span className="v">{money(shown.mentor)}</span></div>
          <div className={`pro-modal-payout-row is-30${isApprenticeRole(role) ? ' highlight' : ' muted'}`}><span className="k"><span className="dot dot--30" aria-hidden="true" />{isApprenticeRole(role) ? <T pt="O teu ganho (30%)" en="Your payout (30%)" sv="Din utbetalning (30&nbsp;%)" /> : <T pt="Aprendiz (30%)" en="Apprentice (30%)" sv="Lärling (30&nbsp;%)" />}</span><span className="v">{money(shown.apprentice)}</span></div>
        </div>
        <p className="money-note pro-modal-note">
          <T
            pt="O morador paga 70% e isso é o ganho do mentor. Os 30% do aprendiz são pagos pela autarquia. A plataforma não fica com nada."
            en="The resident pays 70%, which is the mentor's payout. The apprentice's 30% is paid by the council. The platform keeps nothing."
            sv="Invånaren betalar 70&nbsp;%, vilket är mentorns utbetalning. Lärlingens 30&nbsp;% betalas av kommunen. Plattformen behåller ingenting."
          />
        </p>
      </div>
      {booking.status === 'PENDING' && (
        <div className="modal-actions pro-modal-actions">
          <button type="button" className="btn-ghost pro-modal-btn-reject" onClick={() => onReject(booking.id)} disabled={!!actionLoading}>
            {actionLoading === `reject-${booking.id}` ? <Loader size={16} className="spin" aria-hidden="true" /> : <XCircle size={16} aria-hidden="true" />}
            <T pt="Recusar" en="Decline" sv="Avvisa" />
          </button>
          <Button
            className="btn--inline pro-modal-btn-accept"
            onClick={() => onAccept(booking.id)}
            disabled={!!actionLoading}
            go={actionLoading === `accept-${booking.id}` ? <Loader size={18} className="spin" /> : undefined}
          >
            <T pt="Aceitar gig" en="Accept gig" sv="Acceptera jobb" />
          </Button>
        </div>
      )}
    </Dialog>
  );
};

const ProDashboard = () => {
  const { split, money, sek } = useMoney();
  const { user } = useAuth();
  const { lang } = useLang();
  const { trackPageView } = useAnalytics();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);
  const firstName = user?.firstName || user?.username || 'Pro';
  const t = (pt, en, sv) => (lang === 'pt' ? pt : lang === 'sv' ? sv : en);

  useEffect(() => { trackPageView('pro_dashboard'); }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await bookingsAPI.list();
        if (!cancelled) {
          const results = Array.isArray(data) ? data : data.results || [];
          setBookings(results.map(mapBooking));
        }
      } catch {
        if (!cancelled) setBookings(MOCK_GIGS);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const handleAccept = async (id) => {
    setActionLoading(`accept-${id}`);
    try { await bookingsAPI.accept(id); } catch { /* fall through */ }
    setBookings(prev => prev.map(b => b.id === id ? { ...b, status: 'ACCEPTED' } : b));
    setActionLoading(null);
    setSelectedBooking(null);
  };

  const handleReject = async (id) => {
    setActionLoading(`reject-${id}`);
    try { await bookingsAPI.reject(id); } catch { /* fall through */ }
    setBookings(prev => prev.map(b => b.id === id ? { ...b, status: 'REJECTED' } : b));
    setActionLoading(null);
    setSelectedBooking(null);
  };

  const totalEarned  = bookings.filter(b => b.status === 'COMPLETED').reduce((s, b) => s + myShare(split(b.price), user?.role), 0);
  const activeCount  = bookings.filter(b => b.status === 'ACCEPTED').length;
  const pendingCount = bookings.filter(b => b.status === 'PENDING').length;
  const doneCount    = bookings.filter(b => ['COMPLETED', 'CANCELLED', 'REJECTED'].includes(b.status)).length;

  return (
    <div className="pro-dashboard">
      <PageMeta title={lang === 'pt' ? 'Painel Pro' : lang === 'sv' ? 'Pro Instrumentpanel' : 'Pro Dashboard'} />
      <header className="page-head band pro-hero">
        <div className="container page-head__in pro-hero-inner">
          <div className="page-head__text pro-hero-text">
            <div className="bar bar--top" aria-hidden="true" />
            <p className="eyebrow pro-hero-overline"><T pt="Painel profissional" en="Professional panel" sv="Professionell panel" /></p>
            <h1><T pt={`Olá, ${firstName}`} en={`Hello, ${firstName}`} sv={`Hej, ${firstName}`} /></h1>
            <p className="pro-hero-sub"><T pt="Gere os teus gigs, aceita novas oportunidades e acompanha os teus ganhos." en="Manage your gigs, accept new opportunities and track your earnings." sv="Hantera dina jobb, acceptera nya möjligheter och följ dina intäkter." /></p>
          </div>
          <div className="stats pro-hero-stats">
            <div className="stat pro-stat"><Hourglass size={20} aria-hidden="true" /><strong>{pendingCount}</strong><span><T pt="Pendentes" en="Pending" sv="Väntande" /></span></div>
            <div className="stat pro-stat"><Briefcase size={20} aria-hidden="true" /><strong>{activeCount}</strong><span><T pt="Em curso" en="Active" sv="Aktiva" /></span></div>
            <div className="stat pro-stat"><TrendingUp size={20} aria-hidden="true" /><strong>{doneCount}</strong><span><T pt="Concluídos" en="Done" sv="Klara" /></span></div>
            <div className="stat pro-stat highlight">{sek ? <Banknote size={20} aria-hidden="true" /> : <Euro size={20} aria-hidden="true" />}<strong>{sek ? money(totalEarned) : `€${totalEarned.toFixed(0)}`}</strong><span><T pt="Ganhos totais" en="Total earned" sv="Totalt" /></span></div>
          </div>
        </div>
      </header>

      <div className="container pro-kanban-container">
        {loading ? (
          <div className="dash-loading pro-loading" role="status"><Loader size={24} className="spin" aria-hidden="true" /><span><T pt="A carregar gigs…" en="Loading gigs…" sv="Laddar jobb…" /></span></div>
        ) : (
          <div className="pro-kanban">
            {COLUMNS.map(col => {
              const colItems = bookings.filter(b =>
                col.key === 'COMPLETED'
                  ? ['COMPLETED', 'CANCELLED', 'REJECTED'].includes(b.status)
                  : b.status === col.key
              );
              return (
                <section key={col.key} className={`pro-col pro-col-${col.color}`} aria-labelledby={`pro-col-${col.key}`}>
                  <h2 className="pro-col-header">
                    <span className="pro-col-title" id={`pro-col-${col.key}`}>{col[lang] || col.en}</span>
                    <span className="chip__n pro-col-count">{colItems.length}</span>
                  </h2>
                  <div className="pro-col-body">
                    {colItems.length === 0 ? (
                      <p className="pro-col-empty">
                        {col.key === 'PENDING' ? <T pt="Sem oportunidades de momento" en="No opportunities right now" sv="Inga möjligheter" />
                          : col.key === 'ACCEPTED' ? <T pt="Nenhum gig activo" en="No active gigs" sv="Inga aktiva jobb" />
                          : <T pt="Sem histórico ainda" en="No history yet" sv="Ingen historik än" />}
                      </p>
                    ) : colItems.map((booking, i) => (
                      <motion.article
                        key={booking.id}
                        className="pro-gig-card"
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.06, duration: 0.25 }}
                      >
                        <button type="button" className="pro-gig-header pro-gig-open" onClick={() => setSelectedBooking(booking)}>
                          <span className="avatar avatar--sm pro-gig-avatar" aria-hidden="true">{booking.clientInitials}</span>
                          <span className="pro-gig-info">
                            <span className="pro-gig-client">{booking.clientName}</span>
                            <span className="pro-gig-service">{booking.service}</span>
                          </span>
                          <ChevronRight size={18} className="pro-gig-arrow" aria-hidden="true" />
                        </button>
                        <div className="pro-gig-meta">
                          <span className="pro-gig-meta-item"><Calendar size={14} aria-hidden="true" /><span>{booking.date}</span></span>
                          {booking.address && <span className="pro-gig-meta-item"><MapPin size={14} aria-hidden="true" /><span>{booking.address.split(',')[0]}</span></span>}
                        </div>
                        <div className="pro-gig-footer">
                          <span className="pro-gig-payout"><Banknote size={15} aria-hidden="true" />{money(myShare(split(booking.price), user?.role))}</span>
                          {col.key === 'PENDING' && (
                            <div className="pro-gig-quick-actions">
                              <button
                                type="button"
                                className="iconbtn pro-quick-reject"
                                aria-label={`${t('Recusar', 'Decline', 'Avvisa')}: ${booking.clientName}`}
                                onClick={e => { e.stopPropagation(); handleReject(booking.id); }}
                                disabled={!!actionLoading}
                              ><X size={18} aria-hidden="true" /></button>
                              <button
                                type="button"
                                className="iconbtn pro-quick-accept"
                                aria-label={`${t('Aceitar gig', 'Accept gig', 'Acceptera jobb')}: ${booking.clientName}`}
                                onClick={e => { e.stopPropagation(); handleAccept(booking.id); }}
                                disabled={!!actionLoading}
                              ><CheckCircle size={18} aria-hidden="true" /></button>
                            </div>
                          )}
                        </div>
                      </motion.article>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>

      <JobDetailsModal booking={selectedBooking} onClose={() => setSelectedBooking(null)} onAccept={handleAccept} onReject={handleReject} actionLoading={actionLoading} lang={lang} role={user?.role} />
    </div>
  );
};

export default ProDashboard;
