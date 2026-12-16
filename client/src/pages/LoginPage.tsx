import {useEffect, useRef} from 'react';
import {useNavigate, useSearchParams} from 'react-router-dom';
import {useAuth} from '../contexts/AuthContext';
import {useDialog} from '../contexts/DialogContext';

export const LoginPage = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const {setLoginOpen} = useAuth();
    const {toast} = useDialog();
    const handled = useRef(false);

    useEffect(() => {
        if (handled.current) return;
        handled.current = true;

        const error = searchParams.get('error');
        if (error) {
            toast(error === 'oauth_callback_failed' ? 'Sign in failed. Please try again.' : error, {variant: 'destructive'});
        }
        setLoginOpen(true);
        navigate('/', {replace: true});
    }, [navigate, searchParams, setLoginOpen, toast]);

    return null;
};
