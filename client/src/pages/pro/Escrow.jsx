import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { T, useLang } from '../../context/LanguageContext';
import { useNotifications } from '../../context/NotificationContext';
import {
  Shield, ArrowRight, CheckCircle, Clock, AlertTriangle,
  CreditCard, Lock, Unlock, ArrowDown, Banknote, UserCheck,
  Wallet, Building2
} from 'lucide-react';
import PageMeta from '../../components/ui/PageMeta';
import Button from '../../components/ui/Button';
import { useMoney } from '../../hooks/useMoney';
import useAnalytics, { AnalyticsEvents } from '../../hooks/useAnalytics';
import { createRateLimiter, sanitizeCardNumber, sanitizeExpiry, sanitizeCVC } from '../../utils/sanitize';
import './Escrow.css';

const paymentLimiter = createRateLimiter(3, 30000); // max 3 payment attempts per 30s

const STEPS = [
  { key: 'booked',    icon: CreditCard,   pt: 'Reserva feita',        en: 'Booking placed',     sv: 'Bokning gjord' },
  { key: 'held',      icon: Lock,         pt: 'Pagamento retido',     en: 'Payment held',       sv: 'Betalning hållen' },
  { key: 'service',   icon: UserCheck,    pt: 'Serviço realizado',    en: 'Service completed',  sv: 'Tjänst utförd' },
  { key: 'released',  icon: Unlock,       pt: 'Pagamento libertado',  en: 'Payment released',   sv: 'Betalning frigiven' },
  { key: 'paid',      icon: Banknote,     pt: 'Mentor e aprendiz recebem', en: 'Mentor and apprentice paid', sv: 'Mentor och lärling får betalt' },
];

const MOCK_ESCROW = {
  id: 'ESC-20260315-001',
  service: { pt: 'Reparação de canalização', en: 'Plumbing repair', sv: 'VVS-reparation' },
  client: 'Carlos M.',
  pro: 'Vítor Costa',
  market: 85.00,   // the job's market value; the resident pays 70% of it and the autarquia the other 30%
  status: 'held',
  createdAt: '2026-03-14T10:30:00',
};

const Escrow = () => {
  const { lang } = useLang();
  const { split: splitShown, money } = useMoney();
  const { addToast } = useNotifications();
  const { track } = useAnalytics();
  const t = (pt, en, sv) => ({ pt, en, sv }[lang] ?? en);

  const [escrow, setEscrow] = useState(MOCK_ESCROW);
  const [animating, setAnimating] = useState(false);
  const [payMethod, setPayMethod] = useState('card');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [paymentDone, setPaymentDone] = useState(false);

  const currentIdx = STEPS.findIndex(s => s.key === escrow.status);
  const split = splitShown(escrow.market);   // in kronor in Swedish; the charge itself is in euros

  const advanceStep = () => {
    if (animating || currentIdx >= STEPS.length - 1) return;
    setAnimating(true);
    setTimeout(() => {
      setEscrow(prev => ({ ...prev, status: STEPS[currentIdx + 1].key }));
      setAnimating(false);
    }, 600);
  };

  const resetDemo = () => {
    setEscrow({ ...MOCK_ESCROW, status: 'booked' });
    setPaymentDone(false);
    setCardNumber('');
    setCardExpiry('');
    setCardCvc('');
  };

  const handlePayment = (e) => {
    e.preventDefault();
    if (paymentLimiter()) {
      addToast(t('Demasiadas tentativas. Aguarda 30s.', 'Too many attempts. Wait 30s.', 'För många försök. Vänta 30s.'), 'error');
      return;
    }
    track(AnalyticsEvents.PAYMENT_STARTED, { method: payMethod, amount: split.resident });
    setPaymentProcessing(true);
    setTimeout(() => {
      setPaymentProcessing(false);
      setPaymentDone(true);
      setEscrow(prev => ({ ...prev, status: 'held' }));
      track(AnalyticsEvents.PAYMENT_COMPLETED, { method: payMethod, amount: split.resident });
      addToast(t('Pagamento processado com sucesso!', 'Payment processed successfully!', 'Betalning genomförd!'), 'success');
    }, 2000);
  };

  const formatCardNumber = (val) => {
    const digits = sanitizeCardNumber(val);
    return digits.replace(/(.{4})/g, '$1 ').trim();
  };

  const formatExpiry = (val) => {
    return sanitizeExpiry(val);
  };

  const statusColor = (idx) => {
    if (idx < currentIdx) return 'step-done';
    if (idx === currentIdx) return 'step-active';
    return 'step-pending';
  };

  const processingLabel = <T pt="A processar…" en="Processing…" sv="Bearbetar…" />;
  const spinner = <Clock size={18} className="spin" />;

  return (
    <div className="escrow-page">
      <PageMeta title={t('Pagamento', 'Payment', 'Betalning')} />
      {/* Head */}
      <header className="page-head escrow-hero">
        <div className="container escrow-hero-inner">
          <div className="page-head__text escrow-hero-text">
            <div className="bar bar--top" aria-hidden="true" />
            <p className="eyebrow escrow-overline">
              <Shield size={16} aria-hidden="true" />
              <T pt="Pagamento protegido" en="Protected payment" sv="Skyddad betalning" />
            </p>
            <h1><T pt="Sistema de Escrow" en="Escrow System" sv="Spärrsystem" /></h1>
            <p><T
              pt="Pagamentos seguros processados via Stripe com escrow integrado."
              en="Secure payments processed via Stripe with integrated escrow."
              sv="Säkra betalningar via Stripe med integrerad spärr."
            /></p>
          </div>
        </div>
      </header>

      <div className="container escrow-body">
        {/* Payment Checkout Card */}
        <section className="panel escrow-checkout-card" aria-labelledby="escrow-checkout-title">
          <div className="escrow-checkout-header">
            <Shield size={20} aria-hidden="true" />
            <h2 id="escrow-checkout-title"><T pt="Checkout seguro" en="Secure checkout" sv="Säker utcheckning" /></h2>
            <div className="escrow-checkout-badges">
              <span className="escrow-badge-stripe">Stripe</span>
              <Lock size={14} aria-hidden="true" />
            </div>
          </div>

          {/* Method selector */}
          <div className="escrow-pay-methods" role="group" aria-label={t('Método de pagamento', 'Payment method', 'Betalningsmetod')}>
            <button type="button" aria-pressed={payMethod === 'card'} className={`escrow-method-btn ${payMethod === 'card' ? 'active' : ''}`} onClick={() => { setPayMethod('card'); track(AnalyticsEvents.PAYMENT_METHOD_SELECTED, { method: 'card' }); }}>
              <CreditCard size={20} aria-hidden="true" />
              <T pt="Cartão" en="Card" sv="Kort" />
            </button>
            <button type="button" aria-pressed={payMethod === 'paypal'} className={`escrow-method-btn ${payMethod === 'paypal' ? 'active' : ''}`} onClick={() => { setPayMethod('paypal'); track(AnalyticsEvents.PAYMENT_METHOD_SELECTED, { method: 'paypal' }); }}>
              <Wallet size={20} aria-hidden="true" />
              PayPal
            </button>
            <button type="button" aria-pressed={payMethod === 'bank'} className={`escrow-method-btn ${payMethod === 'bank' ? 'active' : ''}`} onClick={() => { setPayMethod('bank'); track(AnalyticsEvents.PAYMENT_METHOD_SELECTED, { method: 'bank' }); }}>
              <Building2 size={20} aria-hidden="true" />
              MB Way
            </button>
          </div>

          {payMethod === 'card' && !paymentDone && (
            <form className="form escrow-card-form" onSubmit={handlePayment}>
              <div className="field escrow-field">
                <label htmlFor="escrow-card-number"><T pt="Número do cartão" en="Card number" sv="Kortnummer" /></label>
                <div className="escrow-input-wrap">
                  <CreditCard size={18} className="escrow-input-icon" aria-hidden="true" />
                  <input
                    id="escrow-card-number"
                    type="text"
                    inputMode="numeric"
                    autoComplete="cc-number"
                    placeholder="4242 4242 4242 4242"
                    value={cardNumber}
                    onChange={e => setCardNumber(formatCardNumber(e.target.value))}
                    className="input escrow-input"
                  />
                </div>
              </div>
              <div className="form__row escrow-field-row">
                <div className="field escrow-field">
                  <label htmlFor="escrow-card-expiry"><T pt="Validade" en="Expiry" sv="Utgångsdatum" /></label>
                  <input
                    id="escrow-card-expiry"
                    type="text"
                    inputMode="numeric"
                    autoComplete="cc-exp"
                    placeholder="MM/YY"
                    value={cardExpiry}
                    onChange={e => setCardExpiry(formatExpiry(e.target.value))}
                    className="input escrow-input"
                  />
                </div>
                <div className="field escrow-field">
                  <label htmlFor="escrow-card-cvc">CVC</label>
                  <input
                    id="escrow-card-cvc"
                    type="text"
                    inputMode="numeric"
                    autoComplete="cc-csc"
                    placeholder="123"
                    value={cardCvc}
                    onChange={e => setCardCvc(sanitizeCVC(e.target.value))}
                    className="input escrow-input"
                  />
                </div>
              </div>
              <Button type="submit" block className="escrow-pay-btn" disabled={paymentProcessing} go={paymentProcessing ? spinner : <Lock size={18} />}>
                {paymentProcessing ? processingLabel : <><T pt="Pagar" en="Pay" sv="Betala" /> {money(split.resident)}</>}
              </Button>
              <p className="escrow-secure-note">
                <Lock size={14} aria-hidden="true" />
                <T pt="Encriptação SSL de 256 bits. Os dados nunca são armazenados." en="256-bit SSL encryption. Data is never stored." sv="256-bitars SSL-kryptering. Data lagras aldrig." />
              </p>
            </form>
          )}

          {payMethod === 'paypal' && !paymentDone && (
            <div className="escrow-alt-pay">
              <Button block className="escrow-paypal-btn" onClick={handlePayment} disabled={paymentProcessing} go={paymentProcessing ? spinner : undefined}>
                {paymentProcessing ? processingLabel : <><T pt="Pagar" en="Pay" sv="Betala" /> {money(split.resident)} <T pt="com PayPal" en="with PayPal" sv="med PayPal" /></>}
              </Button>
            </div>
          )}

          {payMethod === 'bank' && !paymentDone && (
            <div className="escrow-alt-pay">
              <Button block className="escrow-mbway-btn" onClick={handlePayment} disabled={paymentProcessing} go={paymentProcessing ? spinner : undefined}>
                {paymentProcessing ? processingLabel : <><T pt="Pagar" en="Pay" sv="Betala" /> {money(split.resident)} <T pt="com MB Way" en="with MB Way" sv="med MB Way" /></>}
              </Button>
            </div>
          )}

          {paymentDone && (
            <motion.div className="escrow-pay-success" role="status" initial={{ scale: 0.96, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
              <CheckCircle size={32} aria-hidden="true" />
              <h3><T pt="Pagamento confirmado" en="Payment confirmed" sv="Betalning bekräftad" /></h3>
              <p><T pt="Os fundos foram retidos em escrow até conclusão do serviço." en="Funds are held in escrow until service completion." sv="Medel hålls i spärr tills tjänsten är slutförd." /></p>
            </motion.div>
          )}
        </section>

        {/* Transaction Detail Card */}
        <section className="panel panel--tone escrow-detail-card" aria-labelledby="escrow-detail-title">
          <h2 id="escrow-detail-title"><T pt="Detalhes da transação" en="Transaction details" sv="Transaktionsdetaljer" /></h2>

          <div className="rows escrow-detail-grid">
            <div className="escrow-detail-row">
              <span className="k escrow-detail-label">ID</span>
              <span className="v escrow-detail-value mono">{escrow.id}</span>
            </div>
            <div className="escrow-detail-row">
              <span className="k escrow-detail-label"><T pt="Serviço" en="Service" sv="Tjänst" /></span>
              <span className="v escrow-detail-value">{escrow.service[lang] ?? escrow.service.en}</span>
            </div>
            <div className="escrow-detail-row">
              <span className="k escrow-detail-label"><T pt="Morador" en="Resident" sv="Invånare" /></span>
              <span className="v escrow-detail-value">{escrow.client}</span>
            </div>
            <div className="escrow-detail-row">
              <span className="k escrow-detail-label"><T pt="Profissional" en="Professional" sv="Yrkesman" /></span>
              <span className="v escrow-detail-value">{escrow.pro}</span>
            </div>
            <div className="escrow-detail-row total">
              <span className="k escrow-detail-label"><T pt="Preço de mercado" en="Market price" sv="Marknadspris" /></span>
              <span className="v escrow-detail-value">{money(split.market)}</span>
            </div>
            <div className="escrow-detail-row highlight">
              <span className="k escrow-detail-label"><T pt="Pagas (70%)" en="You pay (70%)" sv="Du betalar (70&nbsp;%)" /></span>
              <span className="v escrow-detail-value bold">{money(split.resident)}</span>
            </div>
            <div className="escrow-detail-row is-30">
              <span className="k escrow-detail-label"><T pt="A autarquia paga (30%)" en="The council pays (30%)" sv="Kommunen betalar (30&nbsp;%)" /></span>
              <span className="v escrow-detail-value">{money(split.city)}</span>
            </div>
            <div className="escrow-detail-row is-70 escrow-share">
              <span className="k escrow-detail-label"><span className="dot" aria-hidden="true" /><span><T pt="O mentor recebe (70%)" en="The mentor gets (70%)" sv="Mentorn får (70&nbsp;%)" /></span></span>
              <span className="v escrow-detail-value payout">{money(split.mentor)}</span>
            </div>
            <div className="escrow-detail-row is-30">
              <span className="k escrow-detail-label"><span className="dot dot--30" aria-hidden="true" /><span><T pt="O aprendiz recebe (30%, pago pela autarquia)" en="The apprentice gets (30%, paid by the council)" sv="Lärlingen får (30&nbsp;%, betalt av kommunen)" /></span></span>
              <span className="v escrow-detail-value">{money(split.apprentice)}</span>
            </div>
          </div>

          <p className="money-note">
            <T
              pt="Pagas 30% menos do que o preço de mercado. A autarquia paga os outros 30%, que são o salário do aprendiz. O mentor recebe o que pagas. A plataforma não fica com nada."
              en="You pay 30% less than the market price. The council pays the other 30%, which is the apprentice's wage. The mentor gets what you pay. The platform keeps nothing."
              sv="Du betalar 30&nbsp;% mindre än marknadspriset. Kommunen betalar de andra 30&nbsp;%, som är lärlingens lön. Mentorn får det du betalar. Plattformen behåller ingenting."
            />
          </p>

          <div className={`escrow-status-bar status-${escrow.status}`} role="status">
            {escrow.status === 'paid' ? <CheckCircle size={18} aria-hidden="true" /> : escrow.status === 'held' ? <Lock size={18} aria-hidden="true" /> : <Clock size={18} aria-hidden="true" />}
            <span>
              {escrow.status === 'booked' && t('Reserva confirmada', 'Booking confirmed', 'Bokning bekräftad')}
              {escrow.status === 'held' && t('Fundos retidos em escrow', 'Funds held in escrow', 'Medel hålls i spärr')}
              {escrow.status === 'service' && t('Serviço em curso', 'Service in progress', 'Tjänst pågår')}
              {escrow.status === 'released' && t('Pagamento a ser transferido', 'Payment being transferred', 'Betalning överförs')}
              {escrow.status === 'paid' && t('Pagamento recebido', 'Payment received', 'Betalning mottagen')}
            </span>
          </div>
        </section>

        {/* Flow Visualiser */}
        <section className="panel escrow-flow-card" aria-labelledby="escrow-flow-title">
          <h2 id="escrow-flow-title"><T pt="Fluxo de pagamento" en="Payment flow" sv="Betalningsflöde" /></h2>

          <div className="escrow-steps">
            {STEPS.map((step, idx) => {
              const Icon = step.icon;
              const cls = statusColor(idx);
              return (
                <React.Fragment key={step.key}>
                  <motion.div
                    className={`escrow-step ${cls}`}
                    aria-current={cls === 'step-active' ? 'step' : undefined}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.06 }}
                  >
                    <span className="escrow-step-icon" aria-hidden="true">
                      {cls === 'step-done' ? <CheckCircle size={20} /> : <Icon size={20} />}
                    </span>
                    <span className="escrow-step-label">{step[lang] ?? step.en}</span>
                  </motion.div>
                  {idx < STEPS.length - 1 && (
                    <div className={`escrow-arrow ${idx < currentIdx ? 'arrow-done' : ''}`} aria-hidden="true">
                      <ArrowRight size={18} />
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>

          <div className="escrow-actions">
            {currentIdx < STEPS.length - 1 ? (
              <button type="button" className="btn-solid escrow-btn-advance" onClick={advanceStep} disabled={animating}>
                {animating ? (
                  <><Clock size={18} className="spin" aria-hidden="true" /> {processingLabel}</>
                ) : (
                  <><ArrowDown size={18} aria-hidden="true" /> <T pt="Avançar etapa" en="Advance step" sv="Gå vidare" /></>
                )}
              </button>
            ) : (
              <motion.div
                className="pill pill--on escrow-complete-badge"
                role="status"
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
              >
                <T pt="Pagamento concluído!" en="Payment complete!" sv="Betalning klar!" />
              </motion.div>
            )}
            <button type="button" className="btn-ghost escrow-btn-reset" onClick={resetDemo}>
              <T pt="Reiniciar demo" en="Reset demo" sv="Starta om demo" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Escrow;
