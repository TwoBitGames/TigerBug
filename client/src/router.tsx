import {lazy, Suspense} from 'react';
import type {ReactNode} from 'react';
import {createBrowserRouter} from 'react-router-dom';
import {Layout} from './components/Layout';
import {PageLoader} from './components/ui/states';
import {HomePage} from './pages/HomePage';
import {ProjectPage} from './pages/ProjectPage';
import {LoginPage} from './pages/LoginPage';
import {NotFoundPage} from './pages/NotFoundPage';

const IssuePage = lazy(() => import('./pages/IssuePage').then((m) => ({default: m.IssuePage})));
const CreateIssuePage = lazy(() => import('./pages/CreateIssuePage').then((m) => ({default: m.CreateIssuePage})));
const TodoPage = lazy(() => import('./pages/TodoPage').then((m) => ({default: m.TodoPage})));
const CrashReportsPage = lazy(() => import('./pages/CrashReportsPage').then((m) => ({default: m.CrashReportsPage})));
const EmailVerificationPage = lazy(() => import('./pages/EmailVerificationPage').then((m) => ({default: m.EmailVerificationPage})));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage').then((m) => ({default: m.ResetPasswordPage})));
const OAuthCallbackPage = lazy(() => import('./pages/OAuthCallbackPage').then((m) => ({default: m.OAuthCallbackPage})));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard').then((m) => ({default: m.AdminDashboard})));
const UserManagement = lazy(() => import('./components/admin/UserManagement').then((m) => ({default: m.UserManagement})));
const ProjectManagement = lazy(() => import('./components/admin/ProjectManagement').then((m) => ({default: m.ProjectManagement})));
const SMTPConfiguration = lazy(() => import('./components/admin/SMTPConfiguration').then((m) => ({default: m.SMTPConfiguration})));
const BrandingConfiguration = lazy(() => import('./components/admin/BrandingConfiguration').then((m) => ({default: m.BrandingConfiguration})));
const OAuthConfiguration = lazy(() => import('./components/admin/OAuthConfiguration').then((m) => ({default: m.OAuthConfiguration})));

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
                    {index: true, element: <UserManagement/>},
                    {path: 'users', element: <UserManagement/>},
                    {path: 'projects', element: <ProjectManagement/>},
                    {path: 'smtp', element: <SMTPConfiguration/>},
                    {path: 'branding', element: <BrandingConfiguration/>},
                    {path: 'oauth', element: <OAuthConfiguration/>},
                ],
            },
            {path: '*', element: <NotFoundPage/>},
        ],
    },
    {path: '/verify-email', element: standalone(<EmailVerificationPage/>)},
    {path: '/reset-password', element: standalone(<ResetPasswordPage/>)},
    {path: '/oauth/callback', element: standalone(<OAuthCallbackPage/>)},
]);
