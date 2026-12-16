import {Link} from 'react-router-dom';
import {FolderPlus} from 'lucide-react';
import {useAuth} from '../contexts/AuthContext';
import {useBranding} from '../contexts/BrandingContext';
import {useProjects} from '../contexts/ProjectsContext';
import {readBannerSize, rememberBannerSize} from '../lib/branding-cache';
import {useDocumentTitle} from '../hooks/use-document-title';
import {ProjectList} from '../components/ProjectList';
import {Button} from '../components/ui/button';
import {EmptyState, ErrorState} from '../components/ui/states';
import {ProjectGridSkeleton} from '../components/ui/skeletons';

export const HomePage = () => {
    const {isAuthenticated, isLoading: isAuthLoading, user} = useAuth();
    const {brandingConfig} = useBranding();
    const {projects, isLoading, hasError, refreshProjects} = useProjects();
    useDocumentTitle();

    return (
        <main className="container py-8">
            {brandingConfig?.banner_url && (
                <img
                    src={brandingConfig.banner_url}
                    alt={`${brandingConfig.app_name} banner`}
                    {...readBannerSize(brandingConfig.banner_url)}
                    onLoad={({currentTarget}) => rememberBannerSize(brandingConfig.banner_url!, currentTarget)}
                    className="mx-auto mb-10 max-h-64 w-full rounded-xl object-cover md:w-4/5"
                />
            )}

            <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
                <h1 className="text-2xl font-bold">Projects</h1>
                {!isAuthenticated && !isAuthLoading && (
                    <p className="text-sm text-muted-foreground">Sign in to create issues and vote</p>
                )}
            </div>

            {isLoading ? (
                <ProjectGridSkeleton/>
            ) : hasError && projects.length === 0 ? (
                <ErrorState title="Projects could not be loaded" onRetry={refreshProjects}/>
            ) : projects.length === 0 ? (
                <EmptyState
                    icon={<FolderPlus/>}
                    title="No projects yet"
                    description={user?.is_admin ? 'Create a project for each game you want to track.' : 'An administrator has to create the first project.'}
                    action={user?.is_admin && <Button asChild><Link to="/admin/projects">Create a project</Link></Button>}
                />
            ) : (
                <ProjectList projects={projects}/>
            )}
        </main>
    );
};
