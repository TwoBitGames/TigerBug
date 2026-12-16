import {Link, useParams} from 'react-router-dom';
import {FolderX} from 'lucide-react';
import {IssueList} from '../components/IssueList';
import {Button} from '../components/ui/button';
import {EmptyState, ErrorState, ListSkeleton} from '../components/ui/states';
import {useProjects} from '../contexts/ProjectsContext';
import {useDocumentTitle} from '../hooks/use-document-title';

export const ProjectPage = () => {
    const {projectId} = useParams<{projectId: string}>();
    const {projects, isLoading, hasError, refreshProjects} = useProjects();
    const project = projects.find((p) => p.id === Number(projectId));
    useDocumentTitle(project?.name);

    if (project) return <IssueList key={project.id} project={project}/>;
    if (isLoading) return <div className="container py-6"><ListSkeleton/></div>;
    if (hasError) return <ErrorState title="The project could not be loaded" onRetry={refreshProjects}/>;

    return (
        <EmptyState
            icon={<FolderX/>}
            title="Project not found"
            description="It may have been deleted, or the link is wrong."
            action={<Button variant="outline" asChild><Link to="/">All projects</Link></Button>}
        />
    );
};
