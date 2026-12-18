import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLang, T } from '../../context/LanguageContext';
import { Award, Sprout, AlertCircle, Eye, EyeOff, Loader, Search, Wrench } from 'lucide-react';
import PageMeta from '../../components/ui/PageMeta';
import Button from '../../components/ui/Button';
import './Auth.css';

const Login = () => {
    const { login, getRoleRedirect, devLogin } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { lang } = useLang();
    const t = (pt, en, sv) => ({ pt, en, sv }[lang] ?? en);

    // Role comes from URL param: /login?role=MENTOR or /login?role=MENTEE
    const roleFromUrl = searchParams.get('role')?.toUpperCase();
    const [selectedRole, setSelectedRole] = useState(
        ['MENTOR', 'MENTEE'].includes(roleFromUrl) ? roleFromUrl : null
    );

    const [form, setForm] = useState({ username: '', password: '' });
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const isApprentice = selectedRole === 'MENTEE';

    const handleChange = (e) => {
        setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
        if (error) setError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        if (!form.username.trim() || !form.password) {
            setError(t('Preenche todos os campos.', 'Please fill in all fields.', 'Fyll i alla fält.'));
            return;
        }
        setSubmitting(true);
        try {
            await login(form.username.trim(), form.password);
            setTimeout(() => {
                const stored = localStorage.getItem('accessToken');
                if (stored) {
                    try {
                        const payload = JSON.parse(atob(stored.split('.')[1]));
                        const role = payload.user_type || 'MENTEE';
                        navigate(getRoleRedirect(role));
                    } catch {
                        navigate('/');
                    }
                }
            }, 100);
        } catch (err) {
            const msg =
                err.response?.data?.detail ||
                err.response?.data?.message ||
                t('Credenciais inválidas. Tenta novamente.', 'Invalid credentials. Please try again.', 'Ogiltiga uppgifter. Försök igen.');
            setError(msg);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="auth-page">
            <PageMeta title="Login" />
            <div className="container auth-wrap">

                {/* What this page is for, and which side you are on */}
                <div className="auth-intro">
                    <div className="bar bar--top" aria-hidden="true" />
                    <h1 className="auth-step-title">
                        <T pt="Entrar na conta" en="Sign in" sv="Logga in" />
                    </h1>
                    <p className="auth-step-sub">
                        <T
                            pt="Introduz as tuas credenciais para continuar."
                            en="Enter your credentials to continue."
                            sv="Ange dina uppgifter för att fortsätta."
                        />
                    </p>

                    {/* Role badge when role is known; the two-part switch when it's not */}
                    {selectedRole ? (
                        <div className={`tag ${isApprentice ? 'tag--30' : 'tag--70'} auth-role-indicator ${isApprentice ? 'apprentice' : 'mentor'}`}>
                            {isApprentice ? <Sprout size={16} aria-hidden="true" /> : <Award size={16} aria-hidden="true" />}
                            {isApprentice ? t('Aprendiz', 'Apprentice', 'Lärling') : 'Mentor'}
                        </div>
                    ) : (
                        <div className="reg-role-toggle reg-role-toggle--pair">
                            <button
                                type="button"
                                className="reg-role-toggle-btn mentor"
                                onClick={() => setSelectedRole('MENTOR')}
                            >
                                <Award size={18} aria-hidden="true" /> Mentor
                            </button>
                            <button
                                type="button"
                                className="reg-role-toggle-btn mentee"
                                onClick={() => setSelectedRole('MENTEE')}
                            >
                                <Sprout size={18} aria-hidden="true" /> <T pt="Aprendiz" en="Apprentice" sv="Lärling" />
                            </button>
                        </div>
                    )}

                    <p className="auth-below-card">
                        <T pt="Ainda não tens conta?" en="Don't have an account?" sv="Har du inget konto?" />{' '}
                        <Link className="link" to={selectedRole ? `/register?role=${selectedRole}` : '/register'}>
                            <T pt="Criar conta" en="Create account" sv="Skapa konto" />
                        </Link>
                    </p>
                </div>

                {/* Card */}
                <div className="panel auth-card">
                    <div className="auth-step">
                        <form className="form" onSubmit={handleSubmit} noValidate>
                            {error && (
                                <div className="note-box note-box--error form-error" role="alert">
                                    <AlertCircle size={18} aria-hidden="true" />
                                    <span>{error}</span>
                                </div>
                            )}

                            <div className="field form-group">
                                <label htmlFor="username">
                                    <T pt="Utilizador" en="Username" sv="Användarnamn" />
                                </label>
                                <input
                                    id="username"
                                    name="username"
                                    type="text"
                                    className="form-input"
                                    placeholder={t('o.teu.utilizador', 'your.username', 'ditt.användarnamn')}
                                    autoComplete="username"
                                    autoCapitalize="none"
                                    spellCheck={false}
                                    value={form.username}
                                    onChange={handleChange}
                                />
                            </div>

                            <div className="field form-group">
                                <label htmlFor="password">
                                    <T pt="Palavra-passe" en="Password" sv="Lösenord" />
                                </label>
                                <div className="password-wrapper">
                                    <input
                                        id="password"
                                        name="password"
                                        type={showPassword ? 'text' : 'password'}
                                        className="form-input"
                                        placeholder="••••••••"
                                        autoComplete="current-password"
                                        value={form.password}
                                        onChange={handleChange}
                                    />
                                    <button
                                        type="button"
                                        className="password-toggle"
                                        onClick={() => setShowPassword((p) => !p)}
                                        aria-pressed={showPassword}
                                        aria-label={showPassword ? t('Ocultar', 'Hide', 'Dölj') : t('Mostrar', 'Show', 'Visa')}
                                    >
                                        {showPassword ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
                                    </button>
                                </div>
                            </div>

                            <Button
                                type="submit"
                                block
                                className={`btn-auth-submit${isApprentice ? ' apprentice-submit' : ''}`}
                                disabled={submitting}
                                go={submitting ? <Loader size={20} className="spin" /> : undefined}
                            >
                                {submitting
                                    ? t('A entrar…', 'Signing in…', 'Loggar in…')
                                    : t('Entrar', 'Sign in', 'Logga in')}
                            </Button>

                            <div className="form__foot form-footer">
                                <button type="button" className="textbtn form-link">
                                    <T pt="Esqueci a palavra-passe" en="Forgot password" sv="Glömt lösenordet" />
                                </button>
                            </div>

                            {/* Demo quick-access buttons */}
                            <div className="auth-demo-row">
                                <button type="button" className="chip auth-demo-btn" onClick={() => navigate('/demo')}>
                                    <Search size={16} aria-hidden="true" /> <T pt="Demo cliente" en="Client" sv="Klient" />
                                </button>
                                <button type="button" className="chip auth-demo-btn auth-demo-btn--pro" onClick={() => { devLogin('MENTOR'); navigate('/pro'); }}>
                                    <Wrench size={16} aria-hidden="true" /> Mentor
                                </button>
                                <button type="button" className="chip auth-demo-btn auth-demo-btn--apprentice" onClick={() => { devLogin('APPRENTICE'); navigate('/pro'); }}>
                                    <Sprout size={16} aria-hidden="true" /> <T pt="Aprendiz" en="Apprentice" sv="Lärling" />
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
