import {matchPath} from 'react-router-dom';
import {getAdminSection} from '../components/admin/sections';
import {lazyPage} from '../lib/lazy-page';

export const IssuePage = lazyPage(() => import('./IssuePage').then((m) => m.IssuePage));
export const CreateIssuePage = lazyPage(() => import('./CreateIssuePage').then((m) => m.CreateIssuePage));
export const TodoPage = lazyPage(() => import('./TodoPage').then((m) => m.TodoPage));
export const CrashReportsPage = lazyPage(() => import('./CrashReportsPage').then((m) => m.CrashReportsPage));
export const EmailVerificationPage = lazyPage(() => import('./EmailVerificationPage').then((m) => m.EmailVerificationPage));
export const ResetPasswordPage = lazyPage(() => import('./ResetPasswordPage').then((m) => m.ResetPasswordPage));
export const OAuthCallbackPage = lazyPage(() => import('./OAuthCallbackPage').then((m) => m.OAuthCallbackPage));

export const ADMIN_PAGES = {
    users: lazyPage(() => import('../components/admin/UserManagement').then((m) => m.UserManagement)),
    projects: lazyPage(() => import('../components/admin/ProjectManagement').then((m) => m.ProjectManagement)),
    branding: lazyPage(() => import('../components/admin/BrandingConfiguration').then((m) => m.BrandingConfiguration)),
    smtp: lazyPage(() => import('../components/admin/SMTPConfiguration').then((m) => m.SMTPConfiguration)),
    oauth: lazyPage(() => import('../components/admin/OAuthConfiguration').then((m) => m.OAuthConfiguration)),
};

type LazyPage = ReturnType<typeof lazyPage>;

const PAGES_BY_PATH: [string, LazyPage][] = [
    ['/projects/:projectId/issues/:issueId', IssuePage],
    ['/projects/:projectId/create-issue', CreateIssuePage],
    ['/projects/:projectId/crash-reports', CrashReportsPage],
    ['/todo', TodoPage],
];

const preload = (page?: LazyPage) => {
    page?.preload().catch(() => undefined);
};

export const preloadPath = (pathname: string) => preload(
    pathname.startsWith('/admin')
        ? ADMIN_PAGES[getAdminSection(pathname)]
        : PAGES_BY_PATH.find(([path]) => matchPath(path, pathname))?.[1]
);

export const preloadCommonPages = ({isSignedIn, isAdmin}: {isSignedIn: boolean; isAdmin: boolean}) => {
    preload(IssuePage);
    if (isSignedIn) [CreateIssuePage, TodoPage].forEach(preload);
    if (isAdmin) preload(ADMIN_PAGES.users);
};
