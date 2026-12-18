import React, { useState } from 'react';
import { T, useLang } from '../../context/LanguageContext';
import {
  Users, Flag, BarChart3, Tag, Ban,
  CheckCircle, Loader, AlertTriangle,
  TrendingUp, Search, ChevronDown, ChevronUp,
} from 'lucide-react';
import api from '../../services/api';
import PageMeta from '../../components/ui/PageMeta';
import './Dashboard.css';

/* ── Mock data ── */
const MOCK_USERS = [
  { id: 1, username: 'vitor_costa', name: 'Vítor Costa', email: 'vitor@example.com', role: 'MENTOR', status: 'active', flagged: false, joined: '2026-01-08' },
  { id: 2, username: 'ana_sousa', name: 'Ana Sousa', email: 'ana@example.com', role: 'MENTOR', status: 'active', flagged: true, joined: '2026-01-10' },
  { id: 3, username: 'luis_martins', name: 'Luís Martins', email: 'luis@example.com', role: 'APPRENTICE', status: 'active', flagged: false, joined: '2026-01-15' },
  { id: 4, username: 'sofia_torres', name: 'Sofia Torres', email: 'sofia@example.com', role: 'APPRENTICE', status: 'banned', flagged: false, joined: '2026-01-20' },
  { id: 5, username: 'pedro_matos', name: 'Pedro Matos', email: 'pedro@example.com', role: 'MENTEE', status: 'active', flagged: false, joined: '2026-02-01' },
];

const MOCK_CATEGORIES = [
  { id: 1, slug: 'canalizacao', name: 'Canalização', active: true, proCount: 24 },
  { id: 2, slug: 'eletricidade', name: 'Eletricidade', active: true, proCount: 18 },
  { id: 3, slug: 'carpintaria', name: 'Carpintaria', active: true, proCount: 21 },
  { id: 4, slug: 'pintura', name: 'Pintura', active: true, proCount: 16 },
  { id: 5, slug: 'montagem', name: 'Montagem', active: true, proCount: 30 },
  { id: 6, slug: 'jardim', name: 'Jardim', active: false, proCount: 8 },
];

const STATS = [
  { icon: Users, label: { pt: 'Total utilizadores', en: 'Total users', sv: 'Totalt användare' }, value: '163' },
  { icon: BarChart3, label: { pt: 'Reservas este mês', en: 'Bookings this month', sv: 'Bokningar denna månad' }, value: '412' },
  { icon: TrendingUp, label: { pt: 'Receita (mês)', en: 'Revenue (month)', sv: 'Intäkter (månad)' }, value: '€18.4k' },
  { icon: Flag, label: { pt: 'Sinalizados', en: 'Flagged', sv: 'Flaggade' }, value: '2' },
];

const AdminDashboard = () => {
  const { lang } = useLang();
  const [tab, setTab] = useState('users');
  const [users, setUsers] = useState(MOCK_USERS);
  const [categories, setCategories] = useState(MOCK_CATEGORIES);
  const [search, setSearch] = useState('');
  const [actionLoading, setActionLoading] = useState(null);
  const [expandedUser, setExpandedUser] = useState(null);

  const filteredUsers = users.filter(u =>
    !search || u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase())
  );

  const toggleBan = async (userId) => {
    setActionLoading(`ban-${userId}`);
    try {
      const u = users.find(u => u.id === userId);
      await api.post(`/users/${userId}/flag/`, { action: u.status === 'banned' ? 'unban' : 'ban' });
    } catch { /* fall through */ }
    setUsers(prev => prev.map(u =>
      u.id === userId ? { ...u, status: u.status === 'banned' ? 'active' : 'banned' } : u
    ));
    setActionLoading(null);
  };

  const toggleFlag = async (userId) => {
    setActionLoading(`flag-${userId}`);
    try {
      await api.post(`/users/${userId}/flag/`, { action: 'flag' });
    } catch { /* fall through */ }
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, flagged: !u.flagged } : u));
    setActionLoading(null);
  };

  const toggleCategory = (catId) => {
    setCategories(prev => prev.map(c => c.id === catId ? { ...c, active: !c.active } : c));
  };

  const getRoleColor = (role) => ({
    MENTOR: 'admin-role-mentor tag--70', APPRENTICE: 'admin-role-apprentice tag--30',
    MENTEE: 'admin-role-mentee', ADMIN: 'admin-role-admin',
  }[role] || 'admin-role-mentee');
  const tr = (pt, en, sv) => (lang === 'pt' ? pt : lang === 'sv' ? sv : en);

  return (
    <div className="admin-dashboard">
      <PageMeta title="Admin" />
      {/* Header */}
      <header className="page-head band admin-hero">
        <div className="container page-head__in admin-hero-inner">
          <div className="page-head__text admin-hero-text">
            <div className="bar bar--top" aria-hidden="true" />
            <p className="eyebrow admin-overline"><T pt="Administração" en="Administration" sv="Administration" /></p>
            <h1><T pt="Painel de controlo" en="Control panel" sv="Kontrollpanel" /></h1>
            <p><T pt="Gere utilizadores, categorias e monitoriza a plataforma." en="Manage users, categories and monitor the platform." sv="Hantera användare, kategorier och övervaka plattformen." /></p>
          </div>
          <div className="stats admin-hero-stats">
            {STATS.map((s, i) => (
              <div key={i} className="stat admin-stat">
                <s.icon size={18} aria-hidden="true" />
                <strong>{s.value}</strong>
                <span>{s.label[lang] || s.label.en}</span>
              </div>
            ))}
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className="admin-tabs-bar">
        <div className="container chips admin-tabs-inner" role="group" aria-label={tr('Secções', 'Sections', 'Avsnitt')}>
          <button type="button" aria-pressed={tab === 'users'} className={`chip admin-tab ${tab === 'users' ? 'active' : ''}`} onClick={() => setTab('users')}>
            <Users size={16} aria-hidden="true" /><T pt="Utilizadores" en="Users" sv="Användare" />
          </button>
          <button type="button" aria-pressed={tab === 'categories'} className={`chip admin-tab ${tab === 'categories' ? 'active' : ''}`} onClick={() => setTab('categories')}>
            <Tag size={16} aria-hidden="true" /><T pt="Categorias" en="Categories" sv="Kategorier" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="container admin-content">
        {/* ── Users Tab ── */}
        {tab === 'users' && (
          <section className="admin-section" aria-labelledby="admin-users-title">
            <div className="admin-section-header">
              <h2 id="admin-users-title"><T pt="Gestão de utilizadores" en="User management" sv="Användarhantering" /></h2>
              <label className="input-wrap admin-search-wrap">
                <Search size={16} aria-hidden="true" />
                <input
                  className="input admin-search"
                  type="search"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  aria-label={lang === 'pt' ? 'Pesquisar utilizadores…' : 'Search users…'}
                  placeholder={lang === 'pt' ? 'Pesquisar utilizadores…' : 'Search users…'}
                />
              </label>
            </div>
            <ul className="admin-table">
              {filteredUsers.map(u => (
                <li key={u.id} className={`admin-user-row ${u.flagged ? 'flagged' : ''} ${u.status === 'banned' ? 'banned' : ''}`}>
                  <button
                    type="button"
                    className="admin-user-main"
                    aria-expanded={expandedUser === u.id}
                    aria-controls={`admin-user-${u.id}`}
                    onClick={() => setExpandedUser(expandedUser === u.id ? null : u.id)}
                  >
                    <span className={`avatar avatar--sm ${u.role === 'APPRENTICE' ? 'avatar--30' : ''} admin-user-avatar`} aria-hidden="true">{u.name.split(' ').map(w => w[0]).join('').slice(0, 2)}</span>
                    <span className="admin-user-info">
                      <span className="admin-user-name">{u.name}</span>
                      <span className="admin-user-email">{u.email}</span>
                    </span>
                    <span className={`tag admin-role-badge ${getRoleColor(u.role)}`}>{u.role}</span>
                    {u.flagged && <span className="admin-flag-icon" role="img" aria-label={tr('Sinalizado', 'Flagged', 'Flaggad')}><AlertTriangle size={16} aria-hidden="true" /></span>}
                    {u.status === 'banned' && <span className="admin-ban-icon" role="img" aria-label={tr('Banido', 'Banned', 'Bannad')}><Ban size={16} aria-hidden="true" /></span>}
                    {expandedUser === u.id ? <ChevronUp size={18} className="admin-chevron" aria-hidden="true" /> : <ChevronDown size={18} className="admin-chevron" aria-hidden="true" />}
                  </button>
                  {expandedUser === u.id && (
                    <div className="admin-user-expanded" id={`admin-user-${u.id}`}>
                      <div className="admin-user-detail"><strong><T pt="Utilizador" en="Username" sv="Användarnamn" />:</strong> {u.username}</div>
                      <div className="admin-user-detail"><strong><T pt="Entrou em" en="Joined" sv="Gick med" />:</strong> {u.joined}</div>
                      <div className="admin-user-actions">
                        <button
                          type="button"
                          className={`btn-ghost btn-sm admin-action-btn ${u.flagged ? 'unflag' : 'flag'}`}
                          onClick={() => toggleFlag(u.id)}
                          disabled={!!actionLoading}
                        >
                          {actionLoading === `flag-${u.id}` ? <Loader size={16} className="spin" aria-hidden="true" /> : <Flag size={16} aria-hidden="true" />}
                          {u.flagged ? <T pt="Remover sinalização" en="Remove flag" sv="Ta bort flagga" /> : <T pt="Sinalizar" en="Flag user" sv="Flagga" />}
                        </button>
                        <button
                          type="button"
                          className={`${u.status === 'banned' ? 'btn-ghost' : 'btn-danger'} btn-sm admin-action-btn ${u.status === 'banned' ? 'unban' : 'ban'}`}
                          onClick={() => toggleBan(u.id)}
                          disabled={!!actionLoading}
                        >
                          {actionLoading === `ban-${u.id}` ? <Loader size={16} className="spin" aria-hidden="true" /> : u.status === 'banned' ? <CheckCircle size={16} aria-hidden="true" /> : <Ban size={16} aria-hidden="true" />}
                          {u.status === 'banned' ? <T pt="Desbanir" en="Unban" sv="Avbanna" /> : <T pt="Banir" en="Ban user" sv="Banna" />}
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* ── Categories Tab ── */}
        {tab === 'categories' && (
          <section className="admin-section" aria-labelledby="admin-cats-title">
            <div className="admin-section-header">
              <h2 id="admin-cats-title"><T pt="Gestão de categorias" en="Category management" sv="Kategorihantering" /></h2>
            </div>
            <ul className="admin-cat-grid">
              {categories.map(cat => (
                <li key={cat.id} className={`admin-cat-card ${cat.active ? '' : 'inactive'}`}>
                  <div className="admin-cat-info">
                    <Tag size={18} className="admin-cat-icon" aria-hidden="true" />
                    <div>
                      <p className="admin-cat-name">{cat.name}</p>
                      <p className="admin-cat-slug">/{cat.slug} · {cat.proCount} <T pt="profissionais" en="professionals" sv="proffs" /></p>
                    </div>
                  </div>
                  <span className="switch admin-toggle">
                    <input type="checkbox" checked={cat.active} onChange={() => toggleCategory(cat.id)} aria-label={cat.name} />
                    <span className="switch__track admin-toggle-slider" aria-hidden="true" />
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
