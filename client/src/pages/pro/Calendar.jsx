import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { T, useLang } from '../../context/LanguageContext';
import { ChevronLeft, ChevronRight, Clock, MapPin, User } from 'lucide-react';
import PageMeta from '../../components/ui/PageMeta';
import './Calendar.css';

const WEEKDAYS_PT = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
const WEEKDAYS_EN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const WEEKDAYS_SV = ['Mån', 'Tis', 'Ons', 'Tor', 'Fre', 'Lör', 'Sön'];
const MONTHS_PT = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTHS_SV = ['Januari', 'Februari', 'Mars', 'April', 'Maj', 'Juni', 'Juli', 'Augusti', 'September', 'Oktober', 'November', 'December'];

// Mock bookings for demo
const MOCK_BOOKINGS = [
  { id: 1, day: 15, service: { pt: 'Canalização', en: 'Plumbing', sv: 'VVS' }, client: 'Mariana Silva', time: '10:00', location: 'Lisboa', status: 'confirmed' },
  { id: 2, day: 17, service: { pt: 'Eletricidade', en: 'Electrical', sv: 'El' }, client: 'Carlos Fonseca', time: '14:00', location: 'Porto', status: 'confirmed' },
  { id: 3, day: 17, service: { pt: 'Montagem', en: 'Assembly', sv: 'Montering' }, client: 'Ana Rodrigues', time: '09:00', location: 'Braga', status: 'pending' },
  { id: 4, day: 20, service: { pt: 'Reparação', en: 'Repair', sv: 'Reparation' }, client: 'João Ferreira', time: '11:30', location: 'Sintra', status: 'confirmed' },
  { id: 5, day: 22, service: { pt: 'Pintura', en: 'Painting', sv: 'Målning' }, client: 'Rita Neves', time: '08:00', location: 'Cascais', status: 'pending' },
  { id: 6, day: 28, service: { pt: 'Jardim', en: 'Garden', sv: 'Trädgård' }, client: 'Pedro Matos', time: '15:00', location: 'Lisboa', status: 'confirmed' },
];

const Calendar = () => {
  const { lang } = useLang();
  const t = (pt, en, sv) => ({ pt, en, sv }[lang] ?? en);
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [selectedDay, setSelectedDay] = useState(today.getDate());

  const weekdays = lang === 'pt' ? WEEKDAYS_PT : lang === 'sv' ? WEEKDAYS_SV : WEEKDAYS_EN;
  const months = lang === 'pt' ? MONTHS_PT : lang === 'sv' ? MONTHS_SV : MONTHS_EN;

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const offset = (firstDay + 6) % 7; // Monday-start

  const prevMonth = () => { if (month === 0) { setMonth(11); setYear(y => y - 1); } else setMonth(m => m - 1); setSelectedDay(null); };
  const nextMonth = () => { if (month === 11) { setMonth(0); setYear(y => y + 1); } else setMonth(m => m + 1); setSelectedDay(null); };

  const bookingsForDay = (day) => MOCK_BOOKINGS.filter(b => b.day === day && month === today.getMonth() && year === today.getFullYear());
  const dayBookings = selectedDay ? bookingsForDay(selectedDay) : [];

  const cells = [];
  for (let i = 0; i < offset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return (
    <div className="cal-page">
      <PageMeta title={lang === 'pt' ? 'Calendário' : lang === 'sv' ? 'Kalender' : 'Calendar'} />
      <header className="page-head cal-hero">
        <div className="container page-head__text">
          <div className="bar bar--top" aria-hidden="true" />
          <p className="eyebrow cal-overline"><T pt="Agenda profissional" en="Professional schedule" sv="Professionellt schema" /></p>
          <h1><T pt="Calendário" en="Calendar" sv="Kalender" /></h1>
        </div>
      </header>

      <div className="container cal-body">
        <div className="cal-grid-wrap">
          {/* Calendar */}
          <section className="panel cal-card" aria-labelledby="cal-month">
            <div className="cal-nav">
              <button type="button" className="iconbtn" onClick={prevMonth} aria-label={t('Mês anterior', 'Previous month', 'Föregående månad')}><ChevronLeft size={20} aria-hidden="true" /></button>
              <h2 id="cal-month" aria-live="polite">{months[month]} {year}</h2>
              <button type="button" className="iconbtn" onClick={nextMonth} aria-label={t('Mês seguinte', 'Next month', 'Nästa månad')}><ChevronRight size={20} aria-hidden="true" /></button>
            </div>

            <div className="cal-weekdays" aria-hidden="true">
              {weekdays.map(w => <div key={w} className="cal-wd">{w}</div>)}
            </div>

            <div className="cal-days">
              {cells.map((day, i) => {
                if (!day) return <div key={`e${i}`} className="cal-day is-blank" aria-hidden="true" />;
                const isToday = day === today.getDate() && month === today.getMonth() && year === today.getFullYear();
                const hasBookings = bookingsForDay(day).length > 0;
                const isSelected = day === selectedDay;
                return (
                  <button
                    type="button"
                    key={day}
                    className={`cal-day ${isToday ? 'today' : ''} ${isSelected ? 'selected' : ''} ${hasBookings ? 'has-bookings' : ''}`}
                    aria-pressed={isSelected}
                    aria-current={isToday ? 'date' : undefined}
                    aria-label={`${day} ${months[month]}${hasBookings ? `, ${t('com reservas', 'with bookings', 'med bokningar')}` : ''}`}
                    onClick={() => setSelectedDay(day)}
                  >
                    {day}
                    {hasBookings && <span className="cal-dot" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Day Detail */}
          <section className="panel panel--tone cal-detail" aria-live="polite">
            <h2>
              {selectedDay ? `${selectedDay} ${months[month]}` : t('Seleciona um dia', 'Select a day', 'Välj en dag')}
            </h2>
            {dayBookings.length > 0 ? (
              <div className="cal-bookings">
                {dayBookings.map(b => (
                  <motion.article
                    key={b.id}
                    className={`cal-booking-card status-${b.status}`}
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <div className="cal-booking-time"><Clock size={16} aria-hidden="true" />{b.time}</div>
                    <h3 className="cal-booking-service">{b.service[lang] ?? b.service.en}</h3>
                    <div className="cal-booking-meta">
                      <span><User size={15} aria-hidden="true" />{b.client}</span>
                      <span><MapPin size={15} aria-hidden="true" />{b.location}</span>
                    </div>
                    <span className={`pill ${b.status === 'confirmed' ? 'pill--on' : 'pill--wait'} cal-booking-status ${b.status}`}>
                      {b.status === 'confirmed' ? t('Confirmado', 'Confirmed', 'Bekräftad') : t('Pendente', 'Pending', 'Väntande')}
                    </span>
                  </motion.article>
                ))}
              </div>
            ) : selectedDay ? (
              <p className="cal-no-bookings"><T pt="Sem reservas neste dia" en="No bookings this day" sv="Inga bokningar denna dag" /></p>
            ) : null}
          </section>
        </div>
      </div>
    </div>
  );
};

export default Calendar;
