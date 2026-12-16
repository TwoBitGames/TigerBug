import {Suspense} from 'react';
import {Outlet, ScrollRestoration, useLocation} from 'react-router-dom';
import {NavigationRouter} from './NavigationRouter';
import {Footer} from './Footer';
import {LoginDialog} from './LoginDialog';
import {FadeIn} from './motion';
import {RouteSkeleton} from './RouteSkeleton';
import {ViewModeProvider} from '../contexts/ViewModeContext';
import {usePagePreloading} from '../hooks/use-page-preloading';

export const Layout = () => {
    const {pathname, key} = useLocation();
    const pageKey = pathname.startsWith('/admin') ? '/admin' : pathname;
    usePagePreloading();

    return (
        <ViewModeProvider>
            <div className="flex min-h-screen flex-col bg-background text-foreground">
                <NavigationRouter/>
                <div className="flex-1">
                    <FadeIn key={pageKey} skipInitial={key === 'default'}>
                        <Suspense fallback={<RouteSkeleton pathname={pathname}/>}>
                            <Outlet/>
                        </Suspense>
                    </FadeIn>
                </div>
                <Footer/>
            </div>
            <LoginDialog/>
            <ScrollRestoration/>
        </ViewModeProvider>
    );
};
