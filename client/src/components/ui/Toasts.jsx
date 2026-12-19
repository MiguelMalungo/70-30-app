import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { useNotifications } from '../../context/NotificationContext';
import { useLang } from '../../context/LanguageContext';
import './Toasts.css';

const Toasts = () => {
  const { toasts, dismissToast } = useNotifications();
  const { lang } = useLang();
  const closeLabel = { pt: 'Fechar aviso', en: 'Dismiss notice', sv: 'Stäng meddelandet' }[lang] ?? 'Dismiss notice';

  return (
    <div className="toast-container" role="status" aria-live="polite">
      <AnimatePresence>
        {toasts.map(t => (
          <motion.div
            key={t.id}
            className={`toast toast-${t.type}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <span>{t.message}</span>
            <button type="button" className="toast-dismiss" onClick={() => dismissToast(t.id)} aria-label={closeLabel}>
              <X size={16} aria-hidden="true" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

export default Toasts;
