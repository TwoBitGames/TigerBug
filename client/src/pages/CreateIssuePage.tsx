import {useCallback, useEffect, useState} from 'react';
import {useNavigate, useParams, useSearchParams} from 'react-router-dom';
import {LogIn} from 'lucide-react';
import {CreateIssue} from '../components/CreateIssue';
import {Button} from '../components/ui/button';
import {CreateIssueSkeleton} from '../components/ui/skeletons';
import {EmptyState, ErrorState} from '../components/ui/states';
import {useAuth} from '../contexts/AuthContext';
import {useDialog} from '../contexts/DialogContext';
import {useProjects} from '../contexts/ProjectsContext';
import {useDocumentTitle} from '../hooks/use-document-title';
import {postsApi, attachmentsApi} from '../services/api';
import type {CreatePostData, Post} from '../types';

export const CreateIssuePage = () => {
    const {projectId} = useParams<{projectId: string}>();
    const navigate = useNavigate();
    const {user, isLoading: isAuthLoading, setLoginOpen} = useAuth();
    const {projects, memberProjectIds, isLoading: isLoadingProjects} = useProjects();
    const {toast} = useDialog();
    const [searchParams] = useSearchParams();
    const parentId = searchParams.get('parent');

    const [parentIssue, setParentIssue] = useState<Post | null>(null);
    const [parentFailed, setParentFailed] = useState(false);
    useDocumentTitle('New issue');

    const loadParent = useCallback(async () => {
        if (!parentId) return;
        setParentFailed(false);
        try {
            setParentIssue(await postsApi.getById(Number(projectId), Number(parentId)));
        } catch {
            setParentFailed(true);
        }
    }, [projectId, parentId]);

    useEffect(() => {
        loadParent();
    }, [loadParent]);

    const handleSubmit = async (selectedProjectId: number, data: CreatePostData, files: File[]) => {
        const created = await postsApi.create(selectedProjectId, data);
        if (files.length > 0) {
            try {
                await attachmentsApi.upload(files, 'post', created.id);
            } catch {
                toast('The issue was created, but the attachments could not be uploaded.', {variant: 'destructive'});
            }
        }
        toast('Issue created', {variant: 'success', duration: 2500});
        navigate(`/projects/${selectedProjectId}/issues/${created.id}`, {replace: true});
    };

    if (isAuthLoading || isLoadingProjects) return <CreateIssueSkeleton/>;

    if (!user) {
        return (
            <EmptyState
                icon={<LogIn/>}
                title="Sign in to report an issue"
                description="You need an account to create issues, so the team can get back to you."
                action={<Button onClick={() => setLoginOpen(true)}>Sign In</Button>}
            />
        );
    }

    if (parentFailed) return <ErrorState title="The parent issue could not be loaded" onRetry={loadParent}/>;
    if (parentId && !parentIssue) return <CreateIssueSkeleton/>;

    const availableProjects = projects.filter((project) =>
        user.is_admin || !project.disable_issue_creation || memberProjectIds.includes(project.id));

    if (!availableProjects.some((project) => project.id === Number(projectId))) {
        return (
            <EmptyState
                title="You can't create issues here"
                description="Only members of this project can report issues."
                action={<Button variant="outline" onClick={() => navigate(`/projects/${projectId}`)}>Back to Issues</Button>}
            />
        );
    }

    return (
        <div className="container py-8">
            <CreateIssue
                projects={availableProjects}
                selectedProject={Number(projectId)}
                parentIssue={parentIssue}
                onSubmit={handleSubmit}
                onCancel={() => navigate(parentIssue ? `/projects/${projectId}/issues/${parentIssue.id}` : `/projects/${projectId}`)}
            />
        </div>
    );
};
