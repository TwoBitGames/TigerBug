import {matchPath} from 'react-router-dom';
import {PageLoader} from './ui/states';
import {CrashReportsSkeleton, CreateIssueSkeleton, IssueDetailSkeleton, TodoSkeleton} from './ui/skeletons';

export const RouteSkeleton = ({pathname}: {pathname: string}) => {
    if (matchPath('/projects/:projectId/issues/:issueId', pathname)) {
        return <div className="container py-6"><IssueDetailSkeleton/></div>;
    }
    if (matchPath('/projects/:projectId/create-issue', pathname)) return <CreateIssueSkeleton/>;
    if (matchPath('/projects/:projectId/crash-reports', pathname)) return <CrashReportsSkeleton/>;
    if (matchPath('/todo', pathname)) return <TodoSkeleton/>;
    return <PageLoader/>;
};
