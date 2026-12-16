import {useState} from 'react';
import {Link, useLocation, useNavigate, useParams} from 'react-router-dom';
import {ArrowLeft, Bug, CheckSquare, ChevronDown, List, LogIn, LogOut, Plus, Shield, User} from 'lucide-react';
import {Button} from './ui/button';
import {Skeleton} from './ui/skeleton';
import {UserAvatar} from './ui/user-avatar';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from './ui/dropdown-menu';
import {useAuth} from '../contexts/AuthContext';
import {useBranding} from '../contexts/BrandingContext';
import {useProjects} from '../contexts/ProjectsContext';
import {OnboardingDialog} from './OnboardingDialog';
import {ProfileDialog} from './ProfileDialog';

export const NavigationRouter = () => {
    const {user, isLoading, logout, isAuthenticated, needsOnboarding, setLoginOpen} = useAuth();
    const {brandingConfig} = useBranding();
    const {projects, memberProjectIds} = useProjects();
    const {pathname} = useLocation();
    const navigate = useNavigate();
    const {projectId} = useParams<{projectId: string}>();

    const [showOnboarding, setShowOnboarding] = useState(false);
    const [showProfile, setShowProfile] = useState(false);

    const project = projects.find((p) => p.id === Number(projectId));
    const isMember = !!project && memberProjectIds.includes(project.id);
    const canCreateIssue = isAuthenticated && (user?.is_admin || isMember || !project?.disable_issue_creation);
    const isInCrashReports = pathname.endsWith('/crash-reports');
    const isCreatingIssue = pathname.endsWith('/create-issue');

    return (
        <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-xl">
            <div className="container flex h-14 items-center gap-2 sm:gap-3">
                <Link to="/" className="flex min-w-0 items-center gap-2 rounded-md transition-opacity hover:opacity-80">
                    {brandingConfig ? (
                        <>
                            <img src={brandingConfig.logo_url || '/favicon.png'} alt="" className="size-8 shrink-0 rounded-full"/>
                            <span className={`truncate text-xl font-bold text-primary ${project ? 'hidden sm:inline' : ''}`}>
                                {brandingConfig.app_name}
                            </span>
                        </>
                    ) : (
                        <>
                            <Skeleton className="size-8 shrink-0 rounded-full"/>
                            <Skeleton className="h-5 w-28"/>
                        </>
                    )}
                </Link>

                {project && (
                    <Button variant="ghost" size="sm" className="text-muted-foreground" asChild>
                        <Link to="/">
                            <ArrowLeft/>
                            <span className="hidden md:inline">Back to Projects</span>
                            <span className="md:hidden">Projects</span>
                        </Link>
                    </Button>
                )}

                <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
                    {!project && memberProjectIds.length > 0 && (
                        <Button variant={pathname === '/todo' ? 'secondary' : 'ghost'} size="sm" asChild>
                            <Link to="/todo">
                                <CheckSquare/>
                                My To-Do
                            </Link>
                        </Button>
                    )}

                    {project && isMember && project.crash_reports_enabled && (
                        <Button variant="ghost" size="sm" className="text-muted-foreground" asChild>
                            <Link
                                to={isInCrashReports ? `/projects/${project.id}` : `/projects/${project.id}/crash-reports`}
                                aria-label={isInCrashReports ? 'Issues' : 'Crash Reports'}
                            >
                                {isInCrashReports ? <List/> : <Bug/>}
                                <span className="hidden md:inline">{isInCrashReports ? 'Issues' : 'Crash Reports'}</span>
                            </Link>
                        </Button>
                    )}

                    {project && canCreateIssue && !isCreatingIssue && (
                        <Button size="sm" asChild>
                            <Link to={`/projects/${project.id}/create-issue`} aria-label="Create Issue">
                                <Plus/>
                                <span className="hidden sm:inline">Create Issue</span>
                            </Link>
                        </Button>
                    )}

                    {isLoading ? (
                        <Skeleton className="h-8 w-20"/>
                    ) : isAuthenticated ? (
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm" className="text-muted-foreground" aria-label={`Account menu of ${user?.username}`}>
                                    <UserAvatar user={user} className="size-6" fallbackClassName="text-xs"/>
                                    <span className="hidden max-w-32 truncate sm:inline">{user?.username}</span>
                                    <ChevronDown className="size-3"/>
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent className="w-48" align="end">
                                {memberProjectIds.length > 0 && (
                                    <>
                                        <DropdownMenuItem onSelect={() => navigate('/todo')}>
                                            <CheckSquare/>
                                            My To-Do
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator/>
                                    </>
                                )}
                                {user?.is_admin && (
                                    <DropdownMenuItem onSelect={() => navigate('/admin')}>
                                        <Shield/>
                                        Admin Settings
                                    </DropdownMenuItem>
                                )}
                                <DropdownMenuItem onSelect={() => setShowProfile(true)}>
                                    <User/>
                                    Profile Settings
                                </DropdownMenuItem>
                                <DropdownMenuSeparator/>
                                <DropdownMenuItem onSelect={logout}>
                                    <LogOut/>
                                    Logout
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    ) : (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => needsOnboarding ? setShowOnboarding(true) : setLoginOpen(true)}
                        >
                            <LogIn/>
                            {needsOnboarding ? 'Get Started' : 'Sign In'}
                        </Button>
                    )}
                </div>
            </div>

            <OnboardingDialog isOpen={showOnboarding} onClose={() => setShowOnboarding(false)}/>
            {user && <ProfileDialog key={user.id} isOpen={showProfile} onClose={() => setShowProfile(false)}/>}
        </header>
    );
};
