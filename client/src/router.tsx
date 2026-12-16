import {Suspense} from 'react';
import type {ReactNode} from 'react';
import {createBrowserRouter} from 'react-router-dom';
import {Layout} from './components/Layout';
import {PageLoader} from './components/ui/states';
import {HomePage} from './pages/HomePage';
import {ProjectPage} from './pages/ProjectPage';
import {LoginPage} from './pages/LoginPage';
import {NotFoundPage} from './pages/NotFoundPage';
import {AdminDashboard} from './pages/AdminDashboard';
import {
    ADMIN_PAGES,
    CrashReportsPage,
    CreateIssuePage,
    EmailVerificationPage,
    IssuePage,
    OAuthCallbackPage,
    ResetPasswordPage,
    TodoPage,
} from './pages/lazy';

const standalone = (page: ReactNode) => <Suspense fallback={<PageLoader/>}>{page}</Suspense>;

export const router = createBrowserRouter([
    {
        path: '/',
        element: <Layout/>,
        errorElement: <NotFoundPage/>,
        children: [
            {index: true, element: <HomePage/>},
            {path: '/login', element: <LoginPage/>},
            {path: '/todo', element: <TodoPage/>},
            {path: '/projects/:projectId', element: <ProjectPage/>},
            {path: '/projects/:projectId/issues/:issueId', element: <IssuePage/>},
            {path: '/projects/:projectId/create-issue', element: <CreateIssuePage/>},
            {path: '/projects/:projectId/crash-reports', element: <CrashReportsPage/>},
            {
                path: '/admin',
                element: <AdminDashboard/>,
                children: [
                    {index: true, element: <ADMIN_PAGES.users/>},
                    {path: 'users', element: <ADMIN_PAGES.users/>},
                    {path: 'projects', element: <ADMIN_PAGES.projects/>},
                    {path: 'smtp', element: <ADMIN_PAGES.smtp/>},
                    {path: 'branding', element: <ADMIN_PAGES.branding/>},
                    {path: 'oauth', element: <ADMIN_PAGES.oauth/>},
                ],
            },
            {path: '*', element: <NotFoundPage/>},
        ],
    },
    {path: '/verify-email', element: standalone(<EmailVerificationPage/>)},
    {path: '/reset-password', element: standalone(<ResetPasswordPage/>)},
    {path: '/oauth/callback', element: standalone(<OAuthCallbackPage/>)},
]);
