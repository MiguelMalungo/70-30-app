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
import { roleLabel, roleTag, roleFromLink } from '../../utils/roles';
import './Auth.css';

const Register = () => {
    const { register } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { lang } = useLang();
    const t = (pt, en, sv) => ({ pt, en, sv }[lang] ?? en);

    // Role comes from the link: /register?role=MENTEE (the resident; CLIENT is read the same), MENTOR or APPRENTICE.
    // The backend knows MENTOR and MENTEE; it has no apprentice type, so an apprentice sign up needs one there.
    const [selectedRole, setSelectedRole] = useState(roleFromLink(searchParams.get('role')));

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

    const isResident = selectedRole === 'MENTEE';
    const isApprentice = selectedRole === 'APPRENTICE';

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
            setTimeout(() => navigate(`/onboarding?role=${selectedRole || 'MENTEE'}`), 1500);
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
                        <div className={`tag ${roleTag(selectedRole)} auth-role-indicator ${isResident ? 'client' : isApprentice ? 'apprentice' : 'mentor'}`}>
                            {isResident ? <HomeIcon size={16} aria-hidden="true" /> : isApprentice ? <Sprout size={16} aria-hidden="true" /> : <Award size={16} aria-hidden="true" />}
                            {roleLabel(selectedRole, lang)}
                        </div>
                    ) : (
                        <div className="reg-role-toggle">
                            <button
                                type="button"
                                className={`reg-role-toggle-btn client${selectedRole === 'MENTEE' ? ' active' : ''}`}
                                onClick={() => setSelectedRole('MENTEE')}
                            >
                                <HomeIcon size={18} aria-hidden="true" />
                                <T pt="Morador" en="Resident" sv="Invånare" />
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
                                className={`reg-role-toggle-btn apprentice${selectedRole === 'APPRENTICE' ? ' active' : ''}`}
                                onClick={() => setSelectedRole('APPRENTICE')}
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

                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Register;
