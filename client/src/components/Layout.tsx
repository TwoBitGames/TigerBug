import {Suspense} from 'react';
import {Outlet, ScrollRestoration, useLocation} from 'react-router-dom';
import {NavigationRouter} from './NavigationRouter';
import {Footer} from './Footer';
import {LoginDialog} from './LoginDialog';
import {FadeIn} from './motion';
import {PageLoader} from './ui/states';
import {ViewModeProvider} from '../contexts/ViewModeContext';

export const Layout = () => {
    const {pathname} = useLocation();
    const pageKey = pathname.startsWith('/admin') ? '/admin' : pathname;

    return (
        <ViewModeProvider>
            <div className="flex min-h-screen flex-col bg-background text-foreground">
                <NavigationRouter/>
                <div className="flex-1">
                    <Suspense fallback={<PageLoader/>}>
                        <FadeIn key={pageKey}>
                            <Outlet/>
                        </FadeIn>
                    </Suspense>
                </div>
                <Footer/>
            </div>
            <LoginDialog/>
            <ScrollRestoration/>
        </ViewModeProvider>
    );
};
