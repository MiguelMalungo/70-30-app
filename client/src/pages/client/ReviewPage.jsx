import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { T, useLang } from '../../context/LanguageContext';
import { useNotifications } from '../../context/NotificationContext';
import { Star, Wrench, Calendar } from 'lucide-react';
import PageMeta from '../../components/ui/PageMeta';
import Button from '../../components/ui/Button';
import Dialog from '../../components/ui/Dialog';
import StarInput from '../../components/ui/StarInput';
import './ReviewPage.css';

const MOCK_COMPLETED = [
  { id: 1, pro: 'Vítor Costa', initials: 'VC', service: { pt: 'Canalização', en: 'Plumbing', sv: 'VVS' }, date: '2026-03-12', reviewed: false },
  { id: 2, pro: 'Manuel Rodrigues', initials: 'MR', service: { pt: 'Eletricidade', en: 'Electrical', sv: 'El' }, date: '2026-03-08', reviewed: true, rating: 5 },
  { id: 3, pro: 'João Ferreira', initials: 'JF', service: { pt: 'Carpintaria', en: 'Carpentry', sv: 'Snickeri' }, date: '2026-03-01', reviewed: false },
];

const ReviewPage = () => {
  const { lang } = useLang();
  const { addToast } = useNotifications();
  const t = (pt, en, sv) => ({ pt, en, sv }[lang] ?? en);

  const [bookings, setBookings] = useState(MOCK_COMPLETED);
  const [activeReview, setActiveReview] = useState(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (rating === 0) return;
    setBookings(prev => prev.map(b => b.id === activeReview ? { ...b, reviewed: true, rating } : b));
    setSubmitted(true);
    addToast(t('Avaliação enviada!', 'Review submitted!', 'Omdöme skickat!'), 'success');
    setTimeout(() => {
      setActiveReview(null);
      setRating(0);
      setComment('');
      setSubmitted(false);
    }, 2000);
  };

  const pending = bookings.filter(b => !b.reviewed);
  const done = bookings.filter(b => b.reviewed);
  const booking = activeReview ? bookings.find(b => b.id === activeReview) : null;

  return (
    <div className="review-page">
      <PageMeta title={lang === 'pt' ? 'Avaliações' : lang === 'sv' ? 'Omdömen' : 'Reviews'} />

      <section className="page-head review-hero">
        <div className="container">
          <div className="bar bar--top" aria-hidden="true" />
          <div className="page-head__text">
            <p className="eyebrow review-overline"><T pt="Feedback" en="Feedback" sv="Feedback" /></p>
            <h1><T pt="Avaliar serviços" en="Rate services" sv="Betygsätt tjänster" /></h1>
            <p><T pt="Ajuda a comunidade avaliando os profissionais." en="Help the community by rating professionals." sv="Hjälp gemenskapen genom att betygsätta yrkesmän." /></p>
          </div>
        </div>
      </section>

      <div className="container review-body">
        {/* Pending reviews */}
        {pending.length > 0 && (
          <section className="review-section">
            <h2><T pt="Aguardam avaliação" en="Awaiting review" sv="Väntar på omdöme" /> ({pending.length})</h2>
            <div className="review-cards">
              {pending.map(b => (
                <motion.div key={b.id} className="review-card pending" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                  <div className="avatar review-card-avatar" aria-hidden="true">{b.initials}</div>
                  <div className="review-card-info">
                    <span className="review-card-pro">{b.pro}</span>
                    <span className="review-card-service"><Wrench size={14} aria-hidden="true" /> {b.service[lang] ?? b.service.en}</span>
                    <span className="review-card-date"><Calendar size={14} aria-hidden="true" /> {b.date}</span>
                  </div>
                  <button
                    type="button"
                    className="btn-solid btn-sm review-card-btn"
                    onClick={() => { setActiveReview(b.id); setRating(0); setComment(''); setSubmitted(false); }}
                  >
                    <Star size={16} aria-hidden="true" /> <T pt="Avaliar" en="Review" sv="Betygsätt" />
                  </button>
                </motion.div>
              ))}
            </div>
          </section>
        )}

        {/* Review form */}
        {booking && !submitted && (
          <Dialog
            className="review-form-card"
            onClose={() => setActiveReview(null)}
            title={<><T pt="Avaliar" en="Rate" sv="Betygsätt" /> {booking.pro}</>}
            sub={<span className="review-form-service">{booking.service[lang] ?? booking.service.en} — {booking.date}</span>}
          >
            <form className="form" onSubmit={handleSubmit}>
              <div className="review-star-block">
                <StarInput
                  value={rating}
                  onChange={setRating}
                  className="review-stars-input"
                  btnClassName="review-star-btn"
                  label={t('Avaliação', 'Rating', 'Betyg')}
                />
                <p className="review-rating-label" aria-live="polite">
                  {rating === 5 && t('Excelente!', 'Excellent!', 'Utmärkt!')}
                  {rating === 4 && t('Muito bom', 'Very good', 'Mycket bra')}
                  {rating === 3 && t('Bom', 'Good', 'Bra')}
                  {rating === 2 && t('Razoável', 'Fair', 'Okej')}
                  {rating === 1 && t('Fraco', 'Poor', 'Dålig')}
                </p>
              </div>

              <textarea
                className="input review-textarea"
                rows={4}
                value={comment}
                onChange={e => setComment(e.target.value)}
                aria-label={t('Comentário', 'Comment', 'Kommentar')}
                placeholder={t('Escreve um comentário (opcional)…', 'Write a comment (optional)…', 'Skriv en kommentar (valfritt)…')}
              />

              <div className="modal-actions review-form-actions">
                <button type="button" className="btn-ghost review-btn-cancel" onClick={() => setActiveReview(null)}>
                  <T pt="Cancelar" en="Cancel" sv="Avbryt" />
                </button>
                <Button type="submit" className="btn--inline review-btn-submit" disabled={rating === 0}>
                  <T pt="Enviar avaliação" en="Submit review" sv="Skicka omdöme" />
                </Button>
              </div>
            </form>
          </Dialog>
        )}

        {/* Success */}
        {submitted && (
          <div className="modal-overlay review-form-overlay">
            <div className="modal-card review-success" role="status">
              <div className="modal-bar" aria-hidden="true" />
              <div className="modal-body">
                <div className="modal-head">
                  <div>
                    <h2><T pt="Obrigado!" en="Thank you!" sv="Tack!" /></h2>
                    <p><T pt="A tua avaliação foi enviada." en="Your review has been submitted." sv="Ditt omdöme har skickats." /></p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Completed reviews */}
        {done.length > 0 && (
          <section className="review-section">
            <h2><T pt="Já avaliados" en="Already reviewed" sv="Redan betygsatt" /></h2>
            <div className="review-cards">
              {done.map(b => (
                <div key={b.id} className="review-card done">
                  <div className="avatar review-card-avatar" aria-hidden="true">{b.initials}</div>
                  <div className="review-card-info">
                    <span className="review-card-pro">{b.pro}</span>
                    <span className="review-card-service"><Wrench size={14} aria-hidden="true" /> {b.service[lang] ?? b.service.en}</span>
                  </div>
                  <div className="stars review-card-stars" role="img" aria-label={`${b.rating}/5`}>
                    {[1, 2, 3, 4, 5].map(n => (
                      <Star key={n} size={16} className={n <= b.rating ? '' : 'off'} fill={n <= b.rating ? 'currentColor' : 'none'} aria-hidden="true" />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default ReviewPage;
