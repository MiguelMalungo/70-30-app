import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { T, useLang } from '../../context/LanguageContext';
import {
  Briefcase, Check,
  CreditCard, Bell, Wrench, BookOpen, Leaf, Zap,
  Hammer, Paintbrush, Droplets, Settings2,
} from 'lucide-react';
import PageMeta from '../../components/ui/PageMeta';
import Button from '../../components/ui/Button';
import './Onboarding.css';

const INTEREST_AREAS = [
  { key: 'plumbing',    Icon: Droplets,  pt: 'Canalização',  en: 'Plumbing',  sv: 'VVS' },
  { key: 'electrical',  Icon: Zap,       pt: 'Eletricidade', en: 'Electrical', sv: 'El' },
  { key: 'carpentry',   Icon: Hammer,    pt: 'Carpintaria',  en: 'Carpentry', sv: 'Snickeri' },
  { key: 'painting',    Icon: Paintbrush,pt: 'Pintura',      en: 'Painting',  sv: 'Målning' },
  { key: 'assembly',    Icon: Wrench,    pt: 'Montagem',     en: 'Assembly',  sv: 'Montering' },
  { key: 'garden',      Icon: Leaf,      pt: 'Jardim',       en: 'Gardening', sv: 'Trädgård' },
  { key: 'maintenance', Icon: Settings2, pt: 'Manutenção',   en: 'Maintenance', sv: 'Underhåll' },
  { key: 'tutoring',    Icon: BookOpen,  pt: 'Explicações',  en: 'Tutoring',  sv: 'Handledning' },
];

const NOTIFICATION_OPTIONS = [
  { key: 'new_requests', pt: 'Novos pedidos de serviço', en: 'New service requests', sv: 'Nya tjänsteförfrågningar' },
  { key: 'booking_updates', pt: 'Actualizações de reservas', en: 'Booking updates', sv: 'Bokningsuppdateringar' },
  { key: 'messages', pt: 'Novas mensagens', en: 'New messages', sv: 'Nya meddelanden' },
  { key: 'reviews', pt: 'Novas avaliações', en: 'New reviews', sv: 'Nya omdömen' },
];

/* ── Client Onboarding ── */
const ClientOnboarding = ({ onDone, lang }) => {
  const [notifications, setNotifications] = useState({ booking_updates: true, messages: true });
  const [preferredPayment, setPreferredPayment] = useState('card');

  const toggle = (key) => setNotifications(prev => ({ ...prev, [key]: !prev[key] }));

  return (
    <div className="ob-step">
      <h1><T pt="Bem-vindo à 70-30!" en="Welcome to 70-30!" sv="Välkommen till 70-30!" /></h1>
      <p className="ob-step-desc">
        <T pt="Configura as tuas preferências para uma melhor experiência." en="Set up your preferences for a better experience." sv="Konfigurera dina inställningar för en bättre upplevelse." />
      </p>

      <div className="ob-section">
        <h2 className="ob-section-title"><CreditCard size={18} aria-hidden="true" /><T pt="Método de pagamento preferido" en="Preferred payment method" sv="Föredragen betalningsmetod" /></h2>
        <div className="chips ob-payment-options">
          {[
            { key: 'card', pt: 'Cartão de crédito/débito', en: 'Credit/debit card', sv: 'Kredit-/betalkort' },
            { key: 'mbway', pt: 'MB WAY', en: 'MB WAY', sv: 'MB WAY' },
            { key: 'multibanco', pt: 'Multibanco', en: 'Multibanco', sv: 'Multibanco' },
          ].map(opt => (
            <button
              key={opt.key}
              type="button"
              className={`chip ob-payment-btn ${preferredPayment === opt.key ? 'selected' : ''}`}
              aria-pressed={preferredPayment === opt.key}
              onClick={() => setPreferredPayment(opt.key)}
            >
              {preferredPayment === opt.key && <Check size={16} aria-hidden="true" />}
              {opt[lang] || opt.en}
            </button>
          ))}
        </div>
      </div>

      <div className="ob-section">
        <h2 className="ob-section-title"><Bell size={18} aria-hidden="true" /><T pt="Notificações" en="Notifications" sv="Notifikationer" /></h2>
        <div className="ob-notifications">
          {NOTIFICATION_OPTIONS.filter(n => ['booking_updates', 'messages', 'reviews'].includes(n.key)).map(n => (
            <label key={n.key} className="ob-notif-row">
              <span>{n[lang] || n.en}</span>
              <span className={`switch ob-toggle ${notifications[n.key] ? 'on' : ''}`}>
                <input type="checkbox" checked={!!notifications[n.key]} onChange={() => toggle(n.key)} />
                <span className="switch__track" aria-hidden="true" />
              </span>
            </label>
          ))}
        </div>
      </div>

      <Button className="ob-done-btn" onClick={onDone}>
        <T pt="Continuar para o painel" en="Continue to dashboard" sv="Fortsätt till panelen" />
      </Button>
    </div>
  );
};

/* ── Pro Onboarding ── */
const ProOnboarding = ({ onDone, lang }) => {
  const [selected, setSelected] = useState([]);
  const [yearsExp, setYearsExp] = useState('');
  const [notifications, setNotifications] = useState({ new_requests: true, booking_updates: true, messages: true });

  const toggleArea = (key) => setSelected(prev => prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]);
  const toggleNotif = (key) => setNotifications(prev => ({ ...prev, [key]: !prev[key] }));

  return (
    <div className="ob-step">
      <h1><T pt="O teu perfil profissional" en="Your professional profile" sv="Din professionella profil" /></h1>
      <p className="ob-step-desc">
        <T pt="Diz-nos em que áreas podes ajudar os moradores." en="Tell us which areas you can help residents with." sv="Berätta vilka områden du kan hjälpa invånare med." />
      </p>

      <div className="ob-section">
        <h2 className="ob-section-title"><Wrench size={18} aria-hidden="true" /><T pt="Áreas de especialização" en="Areas of expertise" sv="Expertisområden" /></h2>
        <div className="ob-interests-grid">
          {INTEREST_AREAS.map(area => (
            <button
              key={area.key}
              type="button"
              className={`ob-interest-btn ${selected.includes(area.key) ? 'selected' : ''}`}
              aria-pressed={selected.includes(area.key)}
              onClick={() => toggleArea(area.key)}
            >
              <area.Icon size={20} aria-hidden="true" />
              <span>{area[lang] || area.en}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="ob-section">
        <h2 className="ob-section-title"><label htmlFor="ob-years"><Briefcase size={18} aria-hidden="true" /><T pt="Anos de experiência" en="Years of experience" sv="Års erfarenhet" /></label></h2>
        <input
          id="ob-years"
          className="input ob-input"
          type="number"
          min="0"
          max="50"
          value={yearsExp}
          onChange={e => setYearsExp(e.target.value)}
          placeholder={lang === 'pt' ? 'Ex: 5' : 'E.g.: 5'}
        />
      </div>

      <div className="ob-section">
        <h2 className="ob-section-title"><Bell size={18} aria-hidden="true" /><T pt="Notificações" en="Notifications" sv="Notifikationer" /></h2>
        <div className="ob-notifications">
          {NOTIFICATION_OPTIONS.map(n => (
            <label key={n.key} className="ob-notif-row">
              <span>{n[lang] || n.en}</span>
              <span className={`switch ob-toggle ${notifications[n.key] ? 'on' : ''}`}>
                <input type="checkbox" checked={!!notifications[n.key]} onChange={() => toggleNotif(n.key)} />
                <span className="switch__track" aria-hidden="true" />
              </span>
            </label>
          ))}
        </div>
      </div>

      <Button className="ob-done-btn" onClick={onDone} disabled={selected.length === 0}>
        <T pt="Começar a trabalhar" en="Start working" sv="Börja arbeta" />
      </Button>
      {selected.length === 0 && (
        <p className="ob-hint"><T pt="Selecciona pelo menos uma área" en="Select at least one area" sv="Välj minst ett område" /></p>
      )}
    </div>
  );
};

/* ── Main Onboarding Page ── */
const Onboarding = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { lang } = useLang();
  const role = (searchParams.get('role') || 'CLIENT').toUpperCase();
  const isPro = ['MENTOR', 'MASTER', 'APPRENTICE'].includes(role);

  const handleDone = () => {
    navigate(isPro ? '/pro' : '/client');
  };

  return (
    <div className="onboarding-page">
      <PageMeta title={lang === 'pt' ? 'Configuração' : lang === 'sv' ? 'Konfiguration' : 'Setup'} />
      <div className="container onboarding-wrap">
        <ol className="ob-progress">
          <li className="ob-progress-step done"><Check size={14} aria-hidden="true" /><span><T pt="Conta criada" en="Account created" sv="Konto skapat" /></span></li>
          <li className="ob-progress-step active" aria-current="step"><span><T pt="Preferências" en="Preferences" sv="Inställningar" /></span></li>
          <li className="ob-progress-step"><span><T pt="Painel" en="Dashboard" sv="Panel" /></span></li>
        </ol>
        <div className="panel onboarding-card">

        {isPro
          ? <ProOnboarding onDone={handleDone} lang={lang} />
          : <ClientOnboarding onDone={handleDone} lang={lang} />
        }
        </div>
      </div>
    </div>
  );
};

export default Onboarding;
