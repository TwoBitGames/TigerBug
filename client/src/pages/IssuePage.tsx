import {useLocation, useNavigate, useParams} from 'react-router-dom';
import {IssueDetail} from '../components/IssueDetail';

export const IssuePage = () => {
    const {projectId, issueId} = useParams<{projectId: string; issueId: string}>();
    const {state} = useLocation();
    const navigate = useNavigate();

    const handleBack = () => {
        if (state?.fromList || state?.fromTodo) navigate(-1);
        else navigate(`/projects/${projectId}`);
    };

    return (
        <main className="container py-6">
            <IssueDetail
                key={issueId}
                issueId={Number(issueId)}
                projectId={Number(projectId)}
                backLabel={state?.fromTodo ? 'Back to To-Do' : 'Back to Issues'}
                onBack={handleBack}
                onDeleted={() => navigate(`/projects/${projectId}`, {replace: true})}
                onNavigateToIssue={(id) => navigate(`/projects/${projectId}/issues/${id}`)}
                onCreateSubIssue={(id) => navigate(`/projects/${projectId}/create-issue?parent=${id}`)}
            />
        </main>
    );
};
