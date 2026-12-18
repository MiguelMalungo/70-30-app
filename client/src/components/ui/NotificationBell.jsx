import React, { useState, useRef, useEffect } from 'react';
import { Bell, CalendarCheck, MessageSquare, CreditCard, Star, Check } from 'lucide-react';
import { useNotifications } from '../../context/NotificationContext';
import { useLang, T } from '../../context/LanguageContext';
import './NotificationBell.css';

const TYPE_ICONS = { booking: CalendarCheck, message: MessageSquare, escrow: CreditCard, review: Star };

const NotificationBell = () => {
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications();
  const { lang } = useLang();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', handler);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', handler);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const label = { pt: 'Notificações', en: 'Notifications', sv: 'Notifikationer' }[lang] ?? 'Notifications';

  return (
    <div className="notif-bell-wrap" ref={ref}>
      <button
        type="button"
        className="iconbtn notif-bell-btn"
        onClick={() => setOpen(!open)}
        aria-label={unreadCount > 0 ? `${label}: ${unreadCount}` : label}
        aria-expanded={open}
        aria-haspopup="true"
      >
        <Bell size={18} aria-hidden="true" />
        {unreadCount > 0 && <span className="notif-bell-badge" aria-hidden="true">{unreadCount}</span>}
      </button>

      {open && (
        <div className="notif-dropdown">
          <div className="notif-dropdown-header">
            <span className="notif-dropdown-title">
              <T pt="Notificações" en="Notifications" sv="Notifikationer" />
            </span>
            {unreadCount > 0 && (
              <button type="button" className="textbtn notif-mark-all" onClick={markAllRead}>
                <Check size={14} aria-hidden="true" /> <T pt="Marcar todas" en="Mark all read" sv="Markera alla" />
              </button>
            )}
          </div>
          <div className="notif-dropdown-list">
            {notifications.map(n => {
              const Icon = TYPE_ICONS[n.type] || Bell;
              const title = lang === 'pt' ? n.titlePt : lang === 'sv' ? n.titleSv : n.titleEn;
              const msg = lang === 'pt' ? n.msgPt : lang === 'sv' ? n.msgSv : n.msgEn;
              return (
                <button
                  type="button"
                  key={n.id}
                  className={`notif-item ${n.read ? '' : 'unread'}`}
                  onClick={() => { markRead(n.id); }}
                >
                  <span className={`notif-item-icon notif-type-${n.type}`}><Icon size={16} aria-hidden="true" /></span>
                  <span className="notif-item-body">
                    <span className="notif-item-title">{title}</span>
                    <span className="notif-item-msg">{msg}</span>
                  </span>
                  <span className="notif-item-time">{n.time}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
