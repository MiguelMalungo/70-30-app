import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { T, useLang } from '../../context/LanguageContext';
import { Search, Star, MapPin, Briefcase, Users } from 'lucide-react';
import { mentorSearchAPI } from '../../services/api';
import useAnalytics, { AnalyticsEvents } from '../../hooks/useAnalytics';
import PageMeta from '../../components/ui/PageMeta';
import './Community.css';

const MOCK_PROS = [
  { id: 1, name: 'Vítor Costa', initials: 'VC', role: 'MENTOR', skills: ['Canalização', 'Reparações'], location: 'Lisboa', rating: 4.9, reviews: 47, yearsExp: 18, bio: 'Canalizador com 18 anos de experiência em Lisboa.' },
  { id: 2, name: 'Manuel Rodrigues', initials: 'MR', role: 'MENTOR', skills: ['Eletricidade', 'Instalação'], location: 'Porto', rating: 4.8, reviews: 62, yearsExp: 22, bio: 'Electricista certificado, especializado em instalações industriais.' },
  { id: 3, name: 'João Ferreira', initials: 'JF', role: 'MENTOR', skills: ['Carpintaria', 'Montagem'], location: 'Braga', rating: 4.7, reviews: 33, yearsExp: 15, bio: 'Carpinteiro especializado em móveis à medida.' },
  { id: 4, name: 'Ana Sousa', initials: 'AS', role: 'MENTOR', skills: ['Pintura', 'Reparações'], location: 'Lisboa', rating: 4.9, reviews: 28, yearsExp: 12, bio: 'Pintora de interiores e exteriores com acabamentos premium.' },
  { id: 5, name: 'Luís Martins', initials: 'LM', role: 'APPRENTICE', skills: ['Montagem', 'Jardim'], location: 'Cascais', rating: 4.5, reviews: 11, yearsExp: 2, bio: 'Aprendiz motivado, especialização em montagem de móveis.' },
  { id: 6, name: 'Rita Neves', initials: 'RN', role: 'APPRENTICE', skills: ['Limpeza', 'Manutenção'], location: 'Sintra', rating: 4.6, reviews: 8, yearsExp: 1, bio: 'Aprendiz com foco em serviços domésticos de qualidade.' },
];

const ROLE_FILTER = [
  { key: 'ALL', pt: 'Todos', en: 'All', sv: 'Alla' },
  { key: 'MENTOR', pt: 'Mestres', en: 'Masters', sv: 'Mästare' },
  { key: 'APPRENTICE', pt: 'Aprendizes', en: 'Apprentices', sv: 'Lärlingar' },
];

const RoleTag = ({ role }) => (
  <span className={`tag ${role === 'MENTOR' ? 'tag--70' : 'tag--30'} community-role-tag ${role === 'MENTOR' ? 'mentor' : 'apprentice'}`}>
    {role === 'MENTOR' ? <T pt="Mestre" en="Master" sv="Mästare" /> : <T pt="Aprendiz" en="Apprentice" sv="Lärling" />}
  </span>
);

const StarRating = ({ value }) => (
  <span className="community-stars" role="img" aria-label={`${value.toFixed(1)}/5`}>
    <Star size={15} fill="currentColor" aria-hidden="true" />
    <strong aria-hidden="true">{value.toFixed(1)}</strong>
  </span>
);

const Community = () => {
  const { lang } = useLang();
  const { track, trackPageView } = useAnalytics();
  const [pros, setPros] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');

  useEffect(() => { trackPageView('community'); }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await mentorSearchAPI.search({});
        if (!cancelled) {
          const results = Array.isArray(data) ? data : data.results || [];
          if (results.length > 0) {
            setPros(results.map(p => ({
              id: p.id,
              name: `${p.first_name || ''} ${p.last_name || ''}`.trim() || p.username,
              initials: (`${p.first_name || p.username || '?'}`[0] + `${p.last_name || ''}`[0] || '?').toUpperCase(),
              role: p.user_type || 'MENTOR',
              skills: p.skills?.map(s => s.name) || [],
              location: p.city || '',
              rating: p.avg_rating || 0,
              reviews: p.review_count || 0,
              yearsExp: p.years_of_experience || 0,
              bio: p.bio || '',
            })));
          } else {
            setPros(MOCK_PROS);
          }
        }
      } catch {
        if (!cancelled) setPros(MOCK_PROS);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const filtered = pros.filter(p => {
    const matchRole = roleFilter === 'ALL' || p.role === roleFilter;
    const q = search.toLowerCase();
    const matchSearch = !q || p.name.toLowerCase().includes(q) || p.skills.some(s => s.toLowerCase().includes(q)) || p.location.toLowerCase().includes(q);
    return matchRole && matchSearch;
  });

  const masterCount = pros.filter(p => p.role === 'MENTOR').length;
  const apprenticeCount = pros.filter(p => p.role === 'APPRENTICE').length;

  return (
    <div className="community-page">
      <PageMeta title={lang === 'pt' ? 'Comunidade' : lang === 'sv' ? 'Gemenskap' : 'Community'} />
      {/* Head */}
      <header className="page-head community-hero">
        <div className="container page-head__in community-hero-inner">
          <div className="page-head__text community-hero-text">
            <div className="bar bar--top" aria-hidden="true" />
            <p className="eyebrow community-overline"><T pt="Rede de profissionais" en="Professional network" sv="Professionellt nätverk" /></p>
            <h1><T pt="Comunidade 70-30" en="70-30 Community" sv="70-30 Gemenskapen" /></h1>
            <p><T pt="Encontra e conecta-te com Mestres e Aprendizes da plataforma." en="Find and connect with Masters and Apprentices on the platform." sv="Hitta och anslut med Mästare och Lärlingar." /></p>
          </div>
          <div className="stats community-hero-counters">
            <div className="stat community-counter is-70"><Users size={20} aria-hidden="true" /><strong>{masterCount}</strong><span><T pt="Mestres" en="Masters" sv="Mästare" /></span></div>
            <div className="stat stat--30 community-counter"><Briefcase size={20} aria-hidden="true" /><strong>{apprenticeCount}</strong><span><T pt="Aprendizes" en="Apprentices" sv="Lärlingar" /></span></div>
          </div>
        </div>
      </header>

      {/* Filters */}
      <div className="community-filters-bar">
        <div className="container community-filters-inner">
          <label className="input-wrap community-search-wrap">
            <span className="sr-only"><T pt="Pesquisar" en="Search" sv="Sök" /></span>
            <Search size={18} className="community-search-icon" aria-hidden="true" />
            <input
              className="input community-search-input"
              type="search"
              value={search}
              onChange={e => setSearch(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && search.trim()) track(AnalyticsEvents.SEARCH_PERFORMED, { query: search }); }}
              placeholder={lang === 'pt' ? 'Pesquisar por nome, especialidade ou localização…' : lang === 'sv' ? 'Sök namn, specialitet eller plats…' : 'Search name, skill or location…'}
            />
          </label>
          <div className="chips community-role-filters" role="group" aria-label={lang === 'pt' ? 'Filtrar por papel' : lang === 'sv' ? 'Filtrera efter roll' : 'Filter by role'}>
            {ROLE_FILTER.map(f => (
              <button type="button" key={f.key} aria-pressed={roleFilter === f.key} className={`chip community-filter-btn ${roleFilter === f.key ? 'active' : ''}`} onClick={() => setRoleFilter(f.key)}>
                {f[lang] || f.en}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="container community-grid-container">
        {loading ? (
          <div className="dash-loading community-loading" role="status"><T pt="A carregar profissionais…" en="Loading professionals…" sv="Laddar proffs…" /></div>
        ) : filtered.length === 0 ? (
          <div className="empty community-empty"><Users size={40} strokeWidth={1.5} aria-hidden="true" /><p><T pt="Nenhum resultado encontrado." en="No results found." sv="Inga resultat hittades." /></p></div>
        ) : (
          <div className="community-grid">
            {filtered.map((pro, i) => (
              <motion.article
                key={pro.id}
                className={`community-card ${pro.role === 'MENTOR' ? 'is-70' : 'is-30'}`}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05, duration: 0.3 }}
              >
                <div className="community-card-top">
                  <span className={`avatar ${pro.role === 'MENTOR' ? '' : 'avatar--30'} community-card-avatar`} aria-hidden="true">{pro.initials}</span>
                  <div className="community-card-meta">
                    <h2 className="community-card-name">{pro.name}</h2>
                    <RoleTag role={pro.role} />
                  </div>
                  {pro.rating > 0 && <StarRating value={pro.rating} />}
                </div>
                {pro.bio && <p className="community-card-bio">{pro.bio}</p>}
                <div className="community-card-info">
                  {pro.location && <span className="community-info-item"><MapPin size={14} aria-hidden="true" />{pro.location}</span>}
                  {pro.yearsExp > 0 && <span className="community-info-item"><Briefcase size={14} aria-hidden="true" />{pro.yearsExp} <T pt="anos exp." en="yrs exp." sv="års erfarenhet" /></span>}
                  {pro.reviews > 0 && <span className="community-info-item"><Star size={14} aria-hidden="true" />{pro.reviews} <T pt="avaliações" en="reviews" sv="omdömen" /></span>}
                </div>
                {pro.skills.length > 0 && (
                  <ul className="community-card-skills">
                    {pro.skills.slice(0, 3).map(s => <li key={s} className="community-skill-tag">{s}</li>)}
                    {pro.skills.length > 3 && <li className="community-skill-more">+{pro.skills.length - 3}</li>}
                  </ul>
                )}
              </motion.article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Community;
