import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { Outlet, Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLang, T } from '../../context/LanguageContext';
import { LogOut, ShoppingCart, ArrowLeft } from 'lucide-react';
import NotificationBell from '../ui/NotificationBell';
import Button from '../ui/Button';
import Logo from '../ui/Logo';
import './MainLayout.css';

const LANGS = [
    { code: 'pt', label: 'PT, Português' },
    { code: 'en', label: 'EN, English' },
    { code: 'sv', label: 'SV, Svenska' },
];

/* green for the mentor's 70, orange for the apprentice's 30, plain for everyone else */
const ROLE_TAG = { MENTOR: 'tag--70', MASTER: 'tag--70', APPRENTICE: 'tag--30' };

const MainLayout = () => {
    const { user, logout } = useAuth();
    const { lang, setLang } = useLang();
    const navigate = useNavigate();
    const location = useLocation();
    const mainRef = useRef(null);
    const [scrolled, setScrolled] = useState(false);
    // the menu remembers the page it was opened on, so it is closed again on any other page
    const [menuPath, setMenuPath] = useState(null);
    const [cartCount] = useState(0);

    const isAuthPage = ['/login', '/register'].includes(location.pathname);
    // an apprentice sees both the resident's links and the professional's: seven in all
    const manyLinks = !!user && ['CLIENT', 'MENTEE', 'APPRENTICE'].includes(user.role) && ['MASTER', 'MENTOR', 'APPRENTICE'].includes(user.role);
    const mobileOpen = menuPath === location.pathname;
    const t = (pt, en, sv) => ({ pt, en, sv }[lang] ?? en);

    // every page starts at its top
    useLayoutEffect(() => {
        window.scrollTo(0, 0);
    }, [location.pathname]);

    // the header draws its hairline once the page has moved under it
    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 8);
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    // an open menu holds the page still, and Escape closes it
    useEffect(() => {
        if (!mobileOpen) return undefined;
        const root = document.documentElement;
        const onKey = (e) => { if (e.key === 'Escape') setMenuPath(null); };
        root.classList.add('menu-open');
        window.addEventListener('keydown', onKey);
        return () => {
            root.classList.remove('menu-open');
            window.removeEventListener('keydown', onKey);
        };
    }, [mobileOpen]);

    const closeMobile = () => setMenuPath(null);

    const handleLogout = async () => {
        closeMobile();
        await logout();
        navigate('/login');
    };

    // The sections of the landing page. The router owns the address hash, so these
    // scroll to the section instead of changing it.
    const goToSection = (id) => (e) => {
        e.preventDefault();
        closeMobile();
        const jump = () => document.getElementById(id)?.scrollIntoView();
        if (location.pathname === '/') jump();
        else { navigate('/'); window.setTimeout(jump, 80); }
    };

    const skipToContent = (e) => {
        e.preventDefault();
        mainRef.current?.focus();
    };

    const langSwitch = (
        <div className="nav-lang" role="group" aria-label={t('Idioma', 'Language', 'Språk')}>
            {LANGS.map(({ code, label }) => (
                <button
                    key={code}
                    type="button"
                    lang={code}
                    onClick={() => setLang(code)}
                    className={lang === code ? 'active' : ''}
                    aria-pressed={lang === code}
                    aria-label={label}
                >
                    {code.toUpperCase()}
                </button>
            ))}
        </div>
    );

    const userInfo = user && (
        <div className="nav-user-info">
            <span className={`tag nav-role-badge ${ROLE_TAG[user.role] || ''}`.trim()}>{user.role}</span>
            <button
                type="button"
                onClick={handleLogout}
                className="iconbtn nav-logout-btn"
                aria-label={t('Terminar sessão', 'Sign out', 'Logga ut')}
                title={t('Terminar sessão', 'Sign out', 'Logga ut')}
            >
                <LogOut size={18} aria-hidden="true" />
            </button>
        </div>
    );

    return (
        <div className="page-container">
            <a className="skip" href="#conteudo" onClick={skipToContent}>
                <T pt="Saltar para o conteúdo" en="Skip to content" sv="Hoppa till innehållet" />
            </a>

            <header className={`nav ${scrolled ? 'scrolled' : ''} ${manyLinks ? 'nav--many' : ''}`}>
                <div className="container nav-inner">
                    <Logo
                        className="nav-logo"
                        label={t('70.30, página inicial', '70.30, home page', '70.30, startsida')}
                        onClick={closeMobile}
                    />

                    {!user && isAuthPage ? (
                        /* Sign-in pages: only the way back and the languages */
                        <div className="nav-auth-controls">
                            <button type="button" onClick={() => navigate('/')} className="textbtn nav-back-btn">
                                <ArrowLeft size={16} aria-hidden="true" />
                                <T pt="Voltar" en="Back" sv="Tillbaka" />
                            </button>
                            {langSwitch}
                        </div>
                    ) : (
                        <>
                            <div className={`nav-menu ${mobileOpen ? 'is-open' : ''}`} id="nav-menu">
                                <nav aria-label={t('Principal', 'Main', 'Huvud')}>
                                    <ul className={`nav-links ${mobileOpen ? 'mobile-open' : ''}`}>
                                        {!user ? (
                                            <>
                                                <li><a href="#how" onClick={goToSection('how')}><T pt="Como funciona" en="How it works" sv="Hur det fungerar" /></a></li>
                                                <li><a href="#services" onClick={goToSection('services')}><T pt="Serviços" en="Services" sv="Tjänster" /></a></li>
                                                <li><a href="#reviews" onClick={goToSection('reviews')}><T pt="Avaliações" en="Reviews" sv="Omdömen" /></a></li>
                                                <li><a href="#cities" onClick={goToSection('cities')}><T pt="Cidades" en="Cities" sv="Städer" /></a></li>
                                                <li><a href="#faq" onClick={goToSection('faq')}>FAQ</a></li>
                                            </>
                                        ) : (
                                            <>
                                                {['CLIENT', 'MENTEE', 'APPRENTICE'].includes(user.role) && (
                                                    <>
                                                        <li><NavLink to="/client" end onClick={closeMobile}><T pt="Início" en="Home" sv="Hem" /></NavLink></li>
                                                        <li><NavLink to="/client/services" onClick={closeMobile}><T pt="Serviços" en="Services" sv="Tjänster" /></NavLink></li>
                                                        <li><NavLink to="/client/bookings" onClick={closeMobile}><T pt="As minhas reservas" en="My Bookings" sv="Mina bokningar" /></NavLink></li>
                                                        <li><NavLink to="/client/profile" onClick={closeMobile}><T pt="O meu perfil" en="My Profile" sv="Min profil" /></NavLink></li>
                                                    </>
                                                )}

                                                {(['MASTER', 'MENTOR', 'APPRENTICE'].includes(user.role)) && (
                                                    <>
                                                        <li><NavLink to="/pro" end onClick={closeMobile}><T pt="Os meus gigs" en="My Gigs" sv="Mina jobb" /></NavLink></li>
                                                        <li><NavLink to="/pro/community" onClick={closeMobile}><T pt="Comunidade" en="Community" sv="Gemenskap" /></NavLink></li>
                                                        <li><NavLink to="/pro/inbox" onClick={closeMobile}><T pt="Mensagens" en="Messages" sv="Meddelanden" /></NavLink></li>
                                                    </>
                                                )}

                                                {user.role === 'ADMIN' && (
                                                    <li><NavLink to="/admin" onClick={closeMobile}>Admin Panel</NavLink></li>
                                                )}
                                            </>
                                        )}
                                    </ul>
                                </nav>

                                <div className="nav-menu-foot">
                                    {userInfo}
                                    {!user && (
                                        <Button as={Link} to="/login" size="sm" className="nav-cta" onClick={closeMobile}>
                                            <T pt="Entrar" en="Sign in" sv="Logga in" />
                                        </Button>
                                    )}
                                    {langSwitch}
                                </div>
                            </div>

                            <div className="nav-tools">
                                {user ? (
                                    <NotificationBell />
                                ) : (
                                    <button type="button" className="iconbtn nav-cart-btn" title={t('Carrinho', 'Cart', 'Varukorg')} aria-label={t('Carrinho', 'Cart', 'Varukorg')}>
                                        <ShoppingCart size={18} aria-hidden="true" />
                                        <span className={`cart-badge ${cartCount === 0 ? 'empty' : ''}`}>{cartCount}</span>
                                    </button>
                                )}
                                <button
                                    type="button"
                                    className="nav-toggle nav-mobile-toggle"
                                    onClick={() => setMenuPath(mobileOpen ? null : location.pathname)}
                                    aria-expanded={mobileOpen}
                                    aria-controls="nav-menu"
                                    aria-label={t('Abrir ou fechar o menu', 'Open or close the menu', 'Öppna eller stäng menyn')}
                                />
                            </div>
                        </>
                    )}
                </div>
            </header>

            <main id="conteudo" tabIndex={-1} ref={mainRef}>
                <Outlet />
            </main>

            <footer className="footer">
                <div className="container footer-inner">
                    <div className="footer-grid">
                        <div className="footer-brand">
                            <Logo className="footer-logo" label={t('70.30, página inicial', '70.30, home page', '70.30, startsida')} />
                            <p><T pt="O serviço que precisas, sempre perto de ti. A plataforma que une gerações." en="The service you need, always near you. Bridging generations through skilled service and mentorship." sv="Tjänsten du behöver, alltid nära dig. Broar mellan generationer." /></p>
                        </div>
                        <div className="footer-col">
                            <h4><T pt="Plataforma" en="Platform" sv="Plattform" /></h4>
                            <ul className="footer-links">
                                <li><a href="#how" onClick={goToSection('how')}><T pt="Como funciona" en="How it Works" sv="Hur det fungerar" /></a></li>
                                <li><a href="#services" onClick={goToSection('services')}><T pt="Serviços" en="Services" sv="Tjänster" /></a></li>
                                <li><a href="#reviews" onClick={goToSection('reviews')}><T pt="Avaliações" en="Reviews" sv="Omdömen" /></a></li>
                                <li><a href="#cities" onClick={goToSection('cities')}><T pt="Cidades" en="Cities" sv="Städer" /></a></li>
                                <li><a href="#faq" onClick={goToSection('faq')}>FAQ</a></li>
                            </ul>
                        </div>
                        <div className="footer-col">
                            <h4><T pt="Acesso" en="Access" sv="Åtkomst" /></h4>
                            <ul className="footer-links">
                                <li><Link to="/login"><T pt="Entrar" en="Sign In" sv="Logga in" /></Link></li>
                                <li><Link to="/login"><T pt="Entrar como Mentor" en="Join as Mentor" sv="Gå med som Mentor" /></Link></li>
                                <li><Link to="/login"><T pt="Entrar como Aprendiz" en="Join as Apprentice" sv="Gå med som Lärling" /></Link></li>
                            </ul>
                        </div>
                        <div className="footer-col">
                            <h4><T pt="Legal" en="Legal" sv="Juridiskt" /></h4>
                            <ul className="footer-links">
                                <li><Link to="#"><T pt="Termos de Serviço" en="Terms of Service" sv="Användarvillkor" /></Link></li>
                                <li><Link to="#"><T pt="Política de Privacidade" en="Privacy Policy" sv="Integritetspolicy" /></Link></li>
                                <li><Link to="#"><T pt="Centro de Ajuda" en="Help Center" sv="Hjälpcenter" /></Link></li>
                                <li><Link to="#"><T pt="Contacto" en="Contact Us" sv="Kontakta oss" /></Link></li>
                            </ul>
                        </div>
                    </div>
                    <div className="footer-bottom">
                        <span>&copy; 2026 70.30</span>
                        <span><T pt="Serviços Domésticos de Confiança." en="Trusted Home Services." sv="Pålitliga Hemtjänster." /> <T pt="Todos os direitos reservados." en="All rights reserved." sv="Alla rättigheter förbehållna." /></span>
                    </div>
                </div>
            </footer>
        </div>
    );
};

export default MainLayout;
