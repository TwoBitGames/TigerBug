import {Outlet, useLocation} from 'react-router-dom';
import {Shield} from 'lucide-react';
import {useAuth} from '../contexts/AuthContext';
import {useDocumentTitle} from '../hooks/use-document-title';
import {AdminLayout} from '../components/admin/AdminLayout';
import {getAdminSection} from '../components/admin/sections';
import {Button} from '../components/ui/button';
import {AdminSkeleton} from '../components/ui/skeletons';
import {EmptyState} from '../components/ui/states';

export const AdminDashboard = () => {
    const {user, isLoading, setLoginOpen} = useAuth();
    const {pathname} = useLocation();
    useDocumentTitle('Admin');

    if (isLoading) return <AdminSkeleton section={getAdminSection(pathname)}/>;

    if (!user?.is_admin) {
        return (
            <EmptyState
                icon={<Shield/>}
                title="Admins only"
                description={user ? 'Your account has no admin privileges.' : 'Sign in with an admin account to see this page.'}
                action={!user && <Button onClick={() => setLoginOpen(true)}>Sign In</Button>}
            />
        );
    }

    return (
        <AdminLayout>
            <Outlet/>
        </AdminLayout>
    );
};
