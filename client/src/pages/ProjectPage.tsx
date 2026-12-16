import {Link, useParams} from 'react-router-dom';
import {FolderX} from 'lucide-react';
import {IssueList} from '../components/IssueList';
import {Button} from '../components/ui/button';
import {ProjectSkeleton} from '../components/ui/skeletons';
import {EmptyState, ErrorState} from '../components/ui/states';
import {useProjects} from '../contexts/ProjectsContext';
import {useViewMode} from '../contexts/ViewModeContext';
import {useDocumentTitle} from '../hooks/use-document-title';

export const ProjectPage = () => {
    const {projectId} = useParams<{projectId: string}>();
    const {projects, isLoading, hasError, refreshProjects} = useProjects();
    const {viewMode} = useViewMode();
    const project = projects.find((p) => p.id === Number(projectId));
    useDocumentTitle(project?.name);

    if (project) return <IssueList key={project.id} project={project}/>;
    if (isLoading) return <ProjectSkeleton board={viewMode === 'kanban'}/>;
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
