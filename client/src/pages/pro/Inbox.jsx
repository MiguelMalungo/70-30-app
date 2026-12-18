import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { T, useLang } from '../../context/LanguageContext';
import { useNotifications } from '../../context/NotificationContext';
import useWebSocket from '../../hooks/useWebSocket';
import { MessageSquare, Send, Search, Circle, Clock, Image, Paperclip, Smile, CheckCheck, Wifi, WifiOff } from 'lucide-react';
import PageMeta from '../../components/ui/PageMeta';
import useAnalytics, { AnalyticsEvents } from '../../hooks/useAnalytics';
import { sanitizeMessage, createRateLimiter } from '../../utils/sanitize';
import './Inbox.css';

const messageLimiter = createRateLimiter(10, 10000); // max 10 messages per 10s

const MOCK_THREADS = [
  { id: 1, name: 'Mariana Silva', initials: 'MS', lastMsg: 'Obrigada! Estou a aguardar confirmação.', time: '10:32', unread: 2, online: true },
  { id: 2, name: 'Carlos Fonseca', initials: 'CF', lastMsg: 'Pode ser às 14h de sexta?', time: 'Ontem', unread: 0, online: false },
  { id: 3, name: 'Ana Rodrigues', initials: 'AR', lastMsg: 'Perfeito, até amanhã então!', time: 'Ter', unread: 0, online: true },
  { id: 4, name: 'Pedro Matos', initials: 'PM', lastMsg: 'Ficou excelente, muito obrigado.', time: 'Seg', unread: 0, online: false },
];

const MOCK_MESSAGES = {
  1: [
    { id: 1, from: 'other', text: 'Bom dia! Tenho uma torneira a pingar na cozinha.', time: '10:15', status: 'read' },
    { id: 2, from: 'me', text: 'Olá Mariana! Posso ir esta quinta às 10h. Funciona?', time: '10:20', status: 'read' },
    { id: 3, from: 'other', text: 'Sim, quinta às 10h está óptimo!', time: '10:28', status: 'read' },
    { id: 4, from: 'other', text: 'Obrigada! Estou a aguardar confirmação.', time: '10:32', status: 'delivered' },
  ],
  2: [
    { id: 1, from: 'other', text: 'Preciso de instalar 3 tomadas novas no escritório.', time: 'Ontem 13:00', status: 'read' },
    { id: 2, from: 'me', text: 'Sem problema, vejo disponibilidade e respondo.', time: 'Ontem 13:45', status: 'read' },
    { id: 3, from: 'other', text: 'Pode ser às 14h de sexta?', time: 'Ontem 14:02', status: 'delivered' },
  ],
  3: [
    { id: 1, from: 'other', text: 'Tem disponibilidade para montar uns móveis IKEA?', time: 'Ter 09:00', status: 'read' },
    { id: 2, from: 'me', text: 'Claro! Amanhã de manhã serve?', time: 'Ter 09:10', status: 'read' },
    { id: 3, from: 'other', text: 'Perfeito, até amanhã então!', time: 'Ter 09:15', status: 'read' },
  ],
  4: [
    { id: 1, from: 'me', text: 'Trabalho terminado. Boa sorte com o novo quarto!', time: 'Seg 17:00', status: 'read' },
    { id: 2, from: 'other', text: 'Ficou excelente, muito obrigado.', time: 'Seg 17:30', status: 'read' },
  ],
};

const AUTO_REPLIES = [
  'Ok, combinado!', 'Perfeito, obrigado!', 'Vou verificar e respondo já.',
  'Boa, até lá então!', 'Sem problema, pode contar comigo.',
];

const Inbox = () => {
  const { lang } = useLang();
  const { addToast } = useNotifications();
  const { track } = useAnalytics();
  const [activeThread, setActiveThread] = useState(1);
  const [draft, setDraft] = useState('');
  const [search, setSearch] = useState('');
  const [messages, setMessages] = useState(MOCK_MESSAGES);
  const [threads, setThreads] = useState(MOCK_THREADS);
  const [typing, setTyping] = useState(false);
  const messagesEndRef = useRef(null);

  // WebSocket — connects when backend is available, falls back to mock
  const handleWsMessage = useCallback((data) => {
    const msg = { id: Date.now(), from: 'other', text: data.text, time: data.time, status: 'delivered' };
    setMessages(prev => ({ ...prev, [data.threadId]: [...(prev[data.threadId] || []), msg] }));
    setThreads(prev => prev.map(t => t.id === data.threadId
      ? { ...t, lastMsg: data.text, time: data.time, unread: data.threadId === activeThread ? 0 : t.unread + 1 }
      : t
    ));
  }, [activeThread]);

  const handleWsTyping = useCallback(() => {
    setTyping(true);
    setTimeout(() => setTyping(false), 2000);
  }, []);

  const { connected, send, sendTyping } = useWebSocket(activeThread, {
    onMessage: handleWsMessage,
    onTyping: handleWsTyping,
  });

  const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  // Called inside a block: scrollIntoView returns a promise in current Chrome, and an effect may only return a cleanup.
  useEffect(() => { scrollToBottom(); }, [messages, activeThread, typing]);

  const filteredThreads = threads.filter(t =>
    !search || t.name.toLowerCase().includes(search.toLowerCase())
  );

  const handleSend = () => {
    if (!draft.trim() || !activeThread) return;
    if (messageLimiter()) {
      addToast(lang === 'pt' ? 'Demasiadas mensagens. Aguarda um momento.' : 'Too many messages. Please wait.', 'error');
      return;
    }
    const sanitized = sanitizeMessage(draft);
    if (!sanitized) return;
    const now = new Date();
    const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    const newMsg = { id: Date.now(), from: 'me', text: sanitized, time: timeStr, status: 'sent' };

    // Try WebSocket first
    const sent = send({ type: 'message', threadId: activeThread, text: sanitized, time: timeStr });
    track(AnalyticsEvents.MESSAGE_SENT, { threadId: activeThread, viaWebSocket: sent });

    // Always update local state (optimistic)
    setMessages(prev => ({ ...prev, [activeThread]: [...(prev[activeThread] || []), newMsg] }));
    setThreads(prev => prev.map(t => t.id === activeThread ? { ...t, lastMsg: draft.trim(), time: timeStr, unread: 0 } : t));
    setDraft('');

    // Mark as delivered after 1s
    setTimeout(() => {
      setMessages(prev => ({
        ...prev,
        [activeThread]: (prev[activeThread] || []).map(m => m.id === newMsg.id ? { ...m, status: 'delivered' } : m)
      }));
    }, 1000);

    // If WebSocket not connected, use mock auto-reply
    if (!sent) {
      const thread = threads.find(t => t.id === activeThread);
      if (thread?.online) {
        setTimeout(() => setTyping(true), 1500);
        setTimeout(() => {
          setTyping(false);
          const reply = AUTO_REPLIES[Math.floor(Math.random() * AUTO_REPLIES.length)];
          const replyMsg = { id: Date.now() + 1, from: 'other', text: reply, time: timeStr, status: 'delivered' };
          setMessages(prev => ({ ...prev, [activeThread]: [...(prev[activeThread] || []), replyMsg] }));
          setThreads(prev => prev.map(t => t.id === activeThread ? { ...t, lastMsg: reply, time: timeStr } : t));
          addToast(`${thread.name}: "${reply}"`, 'info');
        }, 3500);
      }
    }
  };

  const handleDraftChange = (e) => {
    setDraft(e.target.value);
    if (connected) sendTyping();
  };

  const currentThread = threads.find(t => t.id === activeThread);
  const currentMessages = messages[activeThread] || [];

  const tr = (pt, en, sv) => (lang === 'pt' ? pt : lang === 'sv' ? sv : en);
  const unreadTotal = threads.reduce((s, t) => s + t.unread, 0);

  return (
    <div className="inbox-page">
      <PageMeta title={lang === 'pt' ? 'Mensagens' : lang === 'sv' ? 'Meddelanden' : 'Messages'} />
      <header className="page-head inbox-header">
        <div className="container inbox-header-inner">
          <div className="bar bar--top" aria-hidden="true" />
          <div className="inbox-header-row">
            <h1><T pt="Mensagens" en="Messages" sv="Meddelanden" /></h1>
            {unreadTotal > 0 && (
              <span className="chip__n inbox-unread-badge">{unreadTotal}</span>
            )}
            <span className={`pill ${connected ? 'pill--on' : ''} inbox-ws-status ${connected ? 'online' : ''}`} title={connected ? 'Live' : 'Offline mode'}>
              {connected ? <Wifi size={14} aria-hidden="true" /> : <WifiOff size={14} aria-hidden="true" />}
              {connected ? 'Live' : 'Offline'}
            </span>
          </div>
        </div>
      </header>

      <div className="container inbox-container">
        <div className="inbox-layout">
          <aside className="inbox-sidebar" aria-label={tr('Conversas', 'Conversations', 'Samtal')}>
            <label className="input-wrap inbox-search-wrap">
              <Search size={16} aria-hidden="true" />
              <input className="input inbox-search" type="search" value={search} onChange={e => setSearch(e.target.value)}
                aria-label={tr('Pesquisar conversas', 'Search conversations', 'Sök samtal')}
                placeholder={lang === 'pt' ? 'Pesquisar…' : lang === 'sv' ? 'Sök…' : 'Search…'} />
            </label>
            <div className="inbox-thread-list">
              {filteredThreads.map(t => (
                <button type="button" key={t.id} className={`inbox-thread ${activeThread === t.id ? 'active' : ''}`}
                  aria-current={activeThread === t.id ? 'true' : undefined}
                  onClick={() => { setActiveThread(t.id); setThreads(prev => prev.map(th => th.id === t.id ? { ...th, unread: 0 } : th)); }}>
                  <span className="avatar avatar--sm inbox-thread-avatar" aria-hidden="true">
                    {t.initials}
                    {t.online && <span className="inbox-online-dot" />}
                  </span>
                  <span className="inbox-thread-info">
                    <span className="inbox-thread-top">
                      <span className="inbox-thread-name">{t.name}</span>
                      <span className="inbox-thread-time"><Clock size={12} aria-hidden="true" />{t.time}</span>
                    </span>
                    <span className="inbox-thread-bottom">
                      <span className="inbox-thread-last">{t.lastMsg}</span>
                      {t.unread > 0 && <span className="inbox-thread-unread">{t.unread}</span>}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </aside>

          <section className="inbox-chat" aria-label={currentThread ? currentThread.name : tr('Conversa', 'Conversation', 'Samtal')}>
            {currentThread ? (
              <>
                <div className="inbox-chat-header">
                  <span className="avatar inbox-chat-avatar" aria-hidden="true">{currentThread.initials}</span>
                  <div>
                    <h2 className="inbox-chat-name">{currentThread.name}</h2>
                    <p className="inbox-chat-status">
                      {typing ? (
                        <span className="inbox-typing"><T pt="A escrever" en="Typing" sv="Skriver" /><span className="inbox-typing-dots" aria-hidden="true"><span /><span /><span /></span></span>
                      ) : currentThread.online ? (
                        <><Circle size={8} className="online-dot" aria-hidden="true" /><T pt="Online" en="Online" sv="Online" /></>
                      ) : (
                        <T pt="Offline" en="Offline" sv="Offline" />
                      )}
                    </p>
                  </div>
                </div>
                <div className="inbox-messages" role="log" aria-live="polite">
                  {currentMessages.map(msg => (
                    <motion.div key={msg.id} className={`inbox-bubble-wrap ${msg.from === 'me' ? 'mine' : 'theirs'}`}
                      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
                      <div className={`inbox-bubble ${msg.from === 'me' ? 'mine' : 'theirs'}`}>
                        {msg.text}
                        <span className="inbox-bubble-time">
                          {msg.time}
                          {msg.from === 'me' && <CheckCheck size={14} className={`inbox-check ${msg.status === 'read' ? 'read' : ''}`} aria-hidden="true" />}
                        </span>
                      </div>
                    </motion.div>
                  ))}
                  {typing && (
                    <motion.div className="inbox-bubble-wrap theirs" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                      <div className="inbox-bubble theirs inbox-typing-bubble">
                        <span className="inbox-typing-dots" aria-hidden="true"><span /><span /><span /></span>
                      </div>
                    </motion.div>
                  )}
                  <div ref={messagesEndRef} />
                </div>
                <div className="inbox-compose">
                  <div className="inbox-compose-actions">
                    <button className="inbox-compose-icon" type="button" aria-label={tr('Anexar ficheiro', 'Attach file', 'Bifoga fil')}><Paperclip size={18} aria-hidden="true" /></button>
                    <button className="inbox-compose-icon" type="button" aria-label={tr('Imagem', 'Image', 'Bild')}><Image size={18} aria-hidden="true" /></button>
                  </div>
                  <input className="input inbox-compose-input" type="text" value={draft} onChange={handleDraftChange}
                    onKeyDown={e => e.key === 'Enter' && handleSend()}
                    aria-label={lang === 'pt' ? 'Escrever mensagem…' : lang === 'sv' ? 'Skriv ett meddelande…' : 'Write a message…'}
                    placeholder={lang === 'pt' ? 'Escrever mensagem…' : lang === 'sv' ? 'Skriv ett meddelande…' : 'Write a message…'} />
                  <button className="inbox-compose-icon" type="button" aria-label="Emoji"><Smile size={18} aria-hidden="true" /></button>
                  <button type="button" className="inbox-send-btn" onClick={handleSend} disabled={!draft.trim()} aria-label={tr('Enviar', 'Send', 'Skicka')}><Send size={18} aria-hidden="true" /></button>
                </div>
              </>
            ) : (
              <div className="empty inbox-empty">
                <MessageSquare size={48} strokeWidth={1.5} aria-hidden="true" />
                <p><T pt="Selecciona uma conversa" en="Select a conversation" sv="Välj ett samtal" /></p>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

export default Inbox;
