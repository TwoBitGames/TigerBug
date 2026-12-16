import {useEffect} from 'react';
import {useAuth} from '../contexts/AuthContext';
import {preloadCommonPages, preloadPath} from '../pages/lazy';

const savesData = () =>
    Boolean((navigator as Navigator & {connection?: {saveData?: boolean}}).connection?.saveData);

const preloadLink = ({target}: Event) => {
    const link = target instanceof Element ? target.closest<HTMLAnchorElement>('a[href]') : null;
    if (link && link.origin === window.location.origin) preloadPath(link.pathname);
};

export const usePagePreloading = () => {
    const {user, isLoading} = useAuth();
    const isSignedIn = !!user;
    const isAdmin = !!user?.is_admin;

    useEffect(() => {
        const events = ['pointerover', 'pointerdown', 'focusin'];
        events.forEach((event) => document.addEventListener(event, preloadLink, {passive: true}));
        return () => events.forEach((event) => document.removeEventListener(event, preloadLink));
    }, []);

    useEffect(() => {
        if (isLoading || savesData()) return;
        const timer = setTimeout(() => preloadCommonPages({isSignedIn, isAdmin}), 1000);
        return () => clearTimeout(timer);
    }, [isLoading, isSignedIn, isAdmin]);
};
