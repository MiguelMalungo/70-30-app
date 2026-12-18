import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLang, T } from '../../context/LanguageContext';
import {
    Award,
    Sprout,
    AlertCircle,
    CheckCircle,
    Eye,
    EyeOff,
    Loader,
    Home as HomeIcon,
} from 'lucide-react';
import PageMeta from '../../components/ui/PageMeta';
import Button from '../../components/ui/Button';
import './Auth.css';

const Register = () => {
    const { register } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { lang } = useLang();
    const t = (pt, en, sv) => ({ pt, en, sv }[lang] ?? en);

    // Role comes from URL param: /register?role=CLIENT, MENTOR, or MENTEE
    const roleFromUrl = searchParams.get('role')?.toUpperCase();
    const [selectedRole, setSelectedRole] = useState(
        ['CLIENT', 'MENTOR', 'MENTEE'].includes(roleFromUrl) ? roleFromUrl : null
    );

    const [form, setForm] = useState({
        firstName: '',
        lastName: '',
        username: '',
        email: '',
        password: '',
        confirmPassword: '',
    });
    const [showPassword, setShowPassword] = useState(false);
    const [errors, setErrors] = useState({});
    const [apiError, setApiError] = useState('');
    const [success, setSuccess] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const isClient = selectedRole === 'CLIENT';
    const isApprentice = selectedRole === 'MENTEE';

    const handleChange = (e) => {
        setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
        if (errors[e.target.name]) setErrors((prev) => ({ ...prev, [e.target.name]: '' }));
        if (apiError) setApiError('');
    };

    const validate = () => {
        const errs = {};
        if (!form.firstName.trim()) errs.firstName = t('Nome obrigatório.', 'First name required.', 'Förnamn krävs.');
        if (!form.lastName.trim()) errs.lastName = t('Apelido obrigatório.', 'Last name required.', 'Efternamn krävs.');
        if (!form.username.trim()) errs.username = t('Utilizador obrigatório.', 'Username required.', 'Användarnamn krävs.');
        else if (form.username.length < 3) errs.username = t('Mín. 3 caracteres.', 'Min. 3 characters.', 'Min. 3 tecken.');
        if (!form.email.trim()) errs.email = t('Email obrigatório.', 'Email required.', 'E-post krävs.');
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = t('Email inválido.', 'Invalid email.', 'Ogiltig e-post.');
        if (!form.password) errs.password = t('Palavra-passe obrigatória.', 'Password required.', 'Lösenord krävs.');
        else if (form.password.length < 8) errs.password = t('Mín. 8 caracteres.', 'Min. 8 characters.', 'Min. 8 tecken.');
        if (form.password !== form.confirmPassword)
            errs.confirmPassword = t('Palavras-passe não coincidem.', 'Passwords do not match.', 'Lösenorden matchar inte.');
        return errs;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setApiError('');
        const errs = validate();
        if (Object.keys(errs).length > 0) { setErrors(errs); return; }
        setErrors({});
        setSubmitting(true);
        try {
            await register({
                username: form.username.trim(),
                email: form.email.trim(),
                password: form.password,
                userType: selectedRole,
                firstName: form.firstName.trim(),
                lastName: form.lastName.trim(),
            });
            setSuccess(true);
            setTimeout(() => navigate(`/onboarding?role=${selectedRole || 'CLIENT'}`), 1500);
        } catch (err) {
            const data = err.response?.data;
            if (data && typeof data === 'object') {
                const fieldErrors = {};
                let general = '';
                for (const [key, value] of Object.entries(data)) {
                    const msg = Array.isArray(value) ? value.join(' ') : String(value);
                    if (['username', 'email', 'password', 'first_name', 'last_name'].includes(key)) {
                        const mapped = key === 'first_name' ? 'firstName' : key === 'last_name' ? 'lastName' : key;
                        fieldErrors[mapped] = msg;
                    } else {
                        general += msg + ' ';
                    }
                }
                if (Object.keys(fieldErrors).length) setErrors(fieldErrors);
                if (general.trim()) setApiError(general.trim());
                if (!Object.keys(fieldErrors).length && !general.trim())
                    setApiError(t('Erro ao criar conta. Tenta novamente.', 'Registration failed. Please try again.', 'Registrering misslyckades. Försök igen.'));
            } else {
                setApiError(
                    data?.message ||
                    data?.detail ||
                    t('Erro ao criar conta. Tenta novamente.', 'Registration failed. Please try again.', 'Registrering misslyckades. Försök igen.')
                );
            }
        } finally {
            setSubmitting(false);
        }
    };

    const roleTag = isClient ? '' : isApprentice ? 'tag--30' : 'tag--70';
    const fieldError = (name) => errors[name]
        ? <small className="field__err" id={`err-${name}`}>{errors[name]}</small>
        : null;

    return (
        <div className="auth-page auth-page--register">
            <PageMeta title={lang === 'pt' ? 'Registar' : lang === 'sv' ? 'Registrera' : 'Register'} />
            <div className="container auth-wrap">

                <div className="auth-intro">
                    <div className="bar bar--top" aria-hidden="true" />
                    <h1 className="auth-step-title">
                        <T pt="Criar conta" en="Create account" sv="Skapa konto" />
                    </h1>
                    <p className="auth-step-sub">
                        <T
                            pt="Preenche os teus dados para entrar na comunidade 70.30."
                            en="Fill in your details to join the 70.30 community."
                            sv="Fyll i dina uppgifter för att gå med i 70.30-communityt."
                        />
                    </p>

                    {/* Role badge when role is known; inline toggle when it's not */}
                    {selectedRole ? (
                        <div className={`tag ${roleTag} auth-role-indicator ${isClient ? 'client' : isApprentice ? 'apprentice' : 'mentor'}`}>
                            {isClient ? <HomeIcon size={16} aria-hidden="true" /> : isApprentice ? <Sprout size={16} aria-hidden="true" /> : <Award size={16} aria-hidden="true" />}
                            {isClient ? t('Cliente', 'Client', 'Kund') : isApprentice ? t('Aprendiz', 'Apprentice', 'Lärling') : 'Mentor'}
                        </div>
                    ) : (
                        <div className="reg-role-toggle">
                            <button
                                type="button"
                                className={`reg-role-toggle-btn client${selectedRole === 'CLIENT' ? ' active' : ''}`}
                                onClick={() => setSelectedRole('CLIENT')}
                            >
                                <HomeIcon size={18} aria-hidden="true" />
                                <T pt="Cliente" en="Client" sv="Kund" />
                            </button>
                            <button
                                type="button"
                                className={`reg-role-toggle-btn mentor${selectedRole === 'MENTOR' ? ' active' : ''}`}
                                onClick={() => setSelectedRole('MENTOR')}
                            >
                                <Award size={18} aria-hidden="true" /> Mentor
                            </button>
                            <button
                                type="button"
                                className={`reg-role-toggle-btn mentee${selectedRole === 'MENTEE' ? ' active' : ''}`}
                                onClick={() => setSelectedRole('MENTEE')}
                            >
                                <Sprout size={18} aria-hidden="true" />
                                <T pt="Aprendiz" en="Apprentice" sv="Lärling" />
                            </button>
                        </div>
                    )}

                    <p className="auth-below-card">
                        <T pt="Já tens conta?" en="Already have an account?" sv="Har du redan ett konto?" />{' '}
                        <Link className="link" to="/login">
                            <T pt="Entrar" en="Sign in" sv="Logga in" />
                        </Link>
                    </p>
                </div>

                <div className="panel auth-card">
                    <div className="auth-step">
                        <form className="form" onSubmit={handleSubmit} noValidate>
                            {apiError && (
                                <div className="note-box note-box--error form-error" role="alert">
                                    <AlertCircle size={18} aria-hidden="true" />
                                    <span>{apiError}</span>
                                </div>
                            )}
                            {success && (
                                <div className="note-box note-box--ok form-success" role="status">
                                    <CheckCircle size={18} aria-hidden="true" />
                                    <span>
                                        <T
                                            pt="Conta criada com sucesso! A redirecionar…"
                                            en="Account created! Redirecting to sign in…"
                                            sv="Kontot skapades! Omdirigerar…"
                                        />
                                    </span>
                                </div>
                            )}

                            <div className="form__row form-row">
                                <div className="field form-group">
                                    <label htmlFor="firstName">
                                        <T pt="Primeiro nome" en="First name" sv="Förnamn" />
                                    </label>
                                    <input
                                        id="firstName"
                                        name="firstName"
                                        type="text"
                                        className={`form-input${errors.firstName ? ' error' : ''}`}
                                        placeholder={t('José', 'José', 'Erik')}
                                        autoComplete="given-name"
                                        aria-invalid={!!errors.firstName}
                                        aria-describedby={errors.firstName ? 'err-firstName' : undefined}
                                        value={form.firstName}
                                        onChange={handleChange}
                                    />
                                    {fieldError('firstName')}
                                </div>
                                <div className="field form-group">
                                    <label htmlFor="lastName">
                                        <T pt="Apelido" en="Last name" sv="Efternamn" />
                                    </label>
                                    <input
                                        id="lastName"
                                        name="lastName"
                                        type="text"
                                        className={`form-input${errors.lastName ? ' error' : ''}`}
                                        placeholder={t('Silva', 'Silva', 'Eriksson')}
                                        autoComplete="family-name"
                                        aria-invalid={!!errors.lastName}
                                        aria-describedby={errors.lastName ? 'err-lastName' : undefined}
                                        value={form.lastName}
                                        onChange={handleChange}
                                    />
                                    {fieldError('lastName')}
                                </div>
                            </div>

                            <div className="field form-group">
                                <label htmlFor="reg-username">
                                    <T pt="Utilizador" en="Username" sv="Användarnamn" />
                                </label>
                                <input
                                    id="reg-username"
                                    name="username"
                                    type="text"
                                    className={`form-input${errors.username ? ' error' : ''}`}
                                    placeholder="jose.silva"
                                    autoComplete="username"
                                    autoCapitalize="none"
                                    spellCheck={false}
                                    aria-invalid={!!errors.username}
                                    aria-describedby={errors.username ? 'err-username' : undefined}
                                    value={form.username}
                                    onChange={handleChange}
                                />
                                {fieldError('username')}
                            </div>

                            <div className="field form-group">
                                <label htmlFor="reg-email">Email</label>
                                <input
                                    id="reg-email"
                                    name="email"
                                    type="email"
                                    className={`form-input${errors.email ? ' error' : ''}`}
                                    placeholder="jose@email.com"
                                    autoComplete="email"
                                    aria-invalid={!!errors.email}
                                    aria-describedby={errors.email ? 'err-email' : undefined}
                                    value={form.email}
                                    onChange={handleChange}
                                />
                                {fieldError('email')}
                            </div>

                            <div className="form__row form-row">
                                <div className="field form-group">
                                    <label htmlFor="reg-password">
                                        <T pt="Palavra-passe" en="Password" sv="Lösenord" />
                                    </label>
                                    <div className="password-wrapper">
                                        <input
                                            id="reg-password"
                                            name="password"
                                            type={showPassword ? 'text' : 'password'}
                                            className={`form-input${errors.password ? ' error' : ''}`}
                                            placeholder="••••••••"
                                            autoComplete="new-password"
                                            aria-invalid={!!errors.password}
                                            aria-describedby={errors.password ? 'err-password' : undefined}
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
                                    {fieldError('password')}
                                </div>

                                <div className="field form-group">
                                    <label htmlFor="reg-confirm">
                                        <T pt="Confirmar" en="Confirm" sv="Bekräfta" />
                                    </label>
                                    <div className="password-wrapper">
                                        <input
                                            id="reg-confirm"
                                            name="confirmPassword"
                                            type={showPassword ? 'text' : 'password'}
                                            className={`form-input${errors.confirmPassword ? ' error' : ''}`}
                                            placeholder="••••••••"
                                            autoComplete="new-password"
                                            aria-invalid={!!errors.confirmPassword}
                                            aria-describedby={errors.confirmPassword ? 'err-confirmPassword' : undefined}
                                            value={form.confirmPassword}
                                            onChange={handleChange}
                                        />
                                    </div>
                                    {fieldError('confirmPassword')}
                                </div>
                            </div>

                            <Button
                                type="submit"
                                block
                                className={`btn-auth-submit${isApprentice ? ' apprentice-submit' : ''}`}
                                disabled={submitting || success}
                                go={submitting ? <Loader size={20} className="spin" /> : undefined}
                            >
                                {submitting
                                    ? t('A criar conta…', 'Creating account…', 'Skapar konto…')
                                    : t('Criar conta', 'Create account', 'Skapa konto')}
                            </Button>

                            {/* Social login */}
                            <div className="auth-social-divider">
                                <span><T pt="ou continuar com" en="or continue with" sv="eller fortsätt med" /></span>
                            </div>
                            <div className="auth-social-btns">
                                <button type="button" className="btn-ghost btn-sm auth-social-btn">
                                    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
                                    Google
                                </button>
                                <button type="button" className="btn-ghost btn-sm auth-social-btn">
                                    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
                                    Facebook
                                </button>
                                <button type="button" className="btn-ghost btn-sm auth-social-btn">
                                    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
                                    X
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Register;
