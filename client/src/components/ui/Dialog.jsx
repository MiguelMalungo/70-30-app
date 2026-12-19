import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useLang } from '../../context/LanguageContext';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * The site's dialog: a paper card with the 70/30 bar on top.
 * Escape and a click outside close it, Tab stays inside it, and focus goes back
 * to whatever opened it. Render it only while it is open.
 */
const Dialog = ({ title, sub, onClose, children, className = '' }) => {
  const { lang } = useLang();
  const cardRef = useRef(null);
  const closeRef = useRef(onClose);
  const titleId = useId();

  useEffect(() => { closeRef.current = onClose; });

  useEffect(() => {
    const opener = document.activeElement;
    const card = cardRef.current;
    card.focus();

    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); closeRef.current(); return; }
      if (e.key !== 'Tab') return;
      const items = [...card.querySelectorAll(FOCUSABLE)].filter(el => el.getClientRects().length);
      if (!items.length) { e.preventDefault(); return; }
      const first = items[0];
      const last = items[items.length - 1];
      const at = document.activeElement;
      if (e.shiftKey && (at === first || at === card)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    document.documentElement.classList.add('dialog-open');
    return () => {
      document.removeEventListener('keydown', onKey);
      document.documentElement.classList.remove('dialog-open');
      if (opener && typeof opener.focus === 'function') opener.focus();
    };
  }, []);

  const closeLabel = { pt: 'Fechar', en: 'Close', sv: 'Stäng' }[lang] || 'Close';

  return createPortal(
    <div className="modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div
        className={`modal-card ${className}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        ref={cardRef}
      >
        <div className="modal-bar" aria-hidden="true" />
        <div className="modal-body">
          <div className="modal-head">
            <div>
              <h2 id={titleId}>{title}</h2>
              {sub && <p>{sub}</p>}
            </div>
            <button type="button" className="modal-x" onClick={onClose} aria-label={closeLabel}>
              <X size={20} aria-hidden="true" />
            </button>
          </div>
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
};

export default Dialog;
