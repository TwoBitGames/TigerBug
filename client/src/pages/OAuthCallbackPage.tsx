import {useEffect, useRef} from 'react';
import {useNavigate, useSearchParams} from 'react-router-dom';
import {useAuth} from '../contexts/AuthContext';
import {PageLoader} from '../components/ui/states';

const toLocalPath = (returnUrl: string | null): string => {
    try {
        const url = new URL(returnUrl || '/', window.location.origin);
        return url.origin === window.location.origin ? url.pathname + url.search + url.hash : '/';
    } catch {
        return '/';
    }
};

export const OAuthCallbackPage = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const {startSession} = useAuth();
    const handled = useRef(false);

    useEffect(() => {
        if (handled.current) return;
        handled.current = true;

        const token = searchParams.get('token');
        const userId = searchParams.get('user_id');
        const username = searchParams.get('username');
        const email = searchParams.get('email');
        const error = searchParams.get('error');

        if (error || !token || !userId || !username || !email) {
            navigate(`/login?error=${encodeURIComponent(error || 'oauth_callback_failed')}`, {replace: true});
            return;
        }

        startSession(token, {
            id: parseInt(userId),
            username,
            email,
            is_admin: searchParams.get('is_admin') === 'true',
            is_verified: searchParams.get('is_verified') === 'true',
            profile_picture: searchParams.get('profile_picture') || null,
            oauth_provider: searchParams.get('oauth_provider') || undefined,
        });
        navigate(toLocalPath(searchParams.get('returnUrl')), {replace: true});
    }, [searchParams, navigate, startSession]);

    return <PageLoader label="Completing sign in"/>;
};
