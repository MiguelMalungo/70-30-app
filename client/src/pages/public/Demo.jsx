import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { T } from '../../context/LanguageContext';
import PageMeta from '../../components/ui/PageMeta';

/**
 * Public demo-access route.
 * Calls devLogin('CLIENT') on mount, waits for user state to be set,
 * then redirects to /client — bypassing any flushSync race conditions.
 */
const Demo = () => {
    const { devLogin, user } = useAuth();
    const navigate = useNavigate();

    // Step 1: trigger devLogin on mount (no backend needed)
    useEffect(() => {
        devLogin('CLIENT');
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // Step 2: once user is confirmed in context, go to dashboard
    useEffect(() => {
        if (user) {
            navigate('/client', { replace: true });
        }
    }, [user, navigate]);

    return (
        <div className="dash-loading demo-loading" role="status">
            <PageMeta title="Demo" />
            <span className="spin demo-loading__mark" aria-hidden="true" />
            <T pt="A carregar demo…" en="Loading demo…" sv="Laddar demo…" />
        </div>
    );
};

export default Demo;
