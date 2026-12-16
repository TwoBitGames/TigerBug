import {useCallback, useEffect, useState} from 'react';
import type {ReactNode} from 'react';
import {formatDistanceToNow} from 'date-fns';
import {Calendar, CircleDot, Clock, History, Pencil, Shapes, SignalHigh, Tag, Target, User} from 'lucide-react';
import type {LucideIcon} from 'lucide-react';
import {Badge} from '../ui/badge';
import {EmptyState, ErrorState} from '../ui/states';
import {IssueTypeBadge} from '../ui/issue-type-badge';
import {PriorityBadge} from '../ui/priority-badge';
import {ActivitiesSkeleton} from '../ui/skeletons';
import {StatusBadge} from './status';
import {activitiesApi} from '@/services/api';
import {formatDueDate} from '@/lib/dates';
import type {Activity} from '@/types';

const ICONS: Record<Activity['activity_type'], LucideIcon> = {
    status_changed: CircleDot,
    priority_changed: SignalHigh,
    assignee_changed: User,
    issue_type_changed: Shapes,
    labels_added: Tag,
    labels_removed: Tag,
    due_date_changed: Calendar,
    story_points_changed: Target,
    time_estimate_changed: Clock,
};

const parseValue = (value: string | null) => {
    if (!value) return null;
    try {
        return JSON.parse(value);
    } catch {
        return value;
    }
};

const Strong = ({children}: {children: ReactNode}) => <span className="font-medium">{children}</span>;

const Labels = ({value}: {value: string | string[]}) => (
    <>{[value].flat().map((label) => <Badge key={label} variant="secondary" className="mr-1">{label}</Badge>)}</>
);

const ActivityText = ({activity}: {activity: Activity}) => {
    const from = parseValue(activity.old_value);
    const to = parseValue(activity.new_value);

    switch (activity.activity_type) {
        case 'status_changed':
            return <>changed the status from <StatusBadge status={from}/> to <StatusBadge status={to}/></>;
        case 'priority_changed':
            return <>changed the priority {from && <>from <PriorityBadge priority={from}/> </>}to <PriorityBadge priority={to}/></>;
        case 'issue_type_changed':
            return <>changed the type {from && <>from <IssueTypeBadge issueType={from}/> </>}to <IssueTypeBadge issueType={to}/></>;
        case 'assignee_changed':
            return to && (typeof to !== 'object' || to.id)
                ? <>assigned <Strong>{to.username ?? to}</Strong></>
                : <>unassigned <Strong>{from?.username ?? from ?? 'nobody'}</Strong></>;
        case 'labels_added':
            return <>added <Labels value={to}/></>;
        case 'labels_removed':
            return <>removed <Labels value={from}/></>;
        case 'due_date_changed':
            return to ? <>set the due date to <Strong>{formatDueDate(to)}</Strong></> : <>removed the due date</>;
        case 'story_points_changed':
            return to ? <>set the story points to <Strong>{to}</Strong></> : <>removed the story points</>;
        case 'time_estimate_changed':
            return to ? <>set the estimate to <Strong>{to}h</Strong></> : <>removed the estimate</>;
        default:
            return <>made changes</>;
    }
};

const ActivityItem = ({activity}: {activity: Activity}) => {
    const Icon = ICONS[activity.activity_type] || Pencil;

    return (
        <li className="group relative flex gap-3 pb-5 last:pb-0">
            <span aria-hidden className="absolute bottom-0 left-3.5 top-7 w-px bg-border group-last:hidden"/>
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-muted-foreground">
                <Icon aria-hidden className="size-3.5"/>
            </span>
            <p className="min-w-0 break-words text-sm leading-7 [&_[data-slot=badge]]:align-middle">
                <Strong>{activity.user?.username || 'Unknown'}</Strong> <ActivityText activity={activity}/>{' '}
                <time
                    dateTime={activity.created_at}
                    title={new Date(activity.created_at).toLocaleString()}
                    className="text-xs text-muted-foreground"
                >
                    {formatDistanceToNow(new Date(activity.created_at), {addSuffix: true})}
                </time>
            </p>
        </li>
    );
};

export const ActivitiesList = ({projectId, postId}: {projectId: number; postId: number}) => {
    const [activities, setActivities] = useState<Activity[] | null>(null);
    const [failed, setFailed] = useState(false);

    const loadActivities = useCallback(async () => {
        setFailed(false);
        try {
            setActivities(await activitiesApi.getAll(projectId, postId));
        } catch (error) {
            console.error('Failed to load activities:', error);
            setFailed(true);
        }
    }, [projectId, postId]);

    useEffect(() => {
        loadActivities();
    }, [loadActivities]);

    if (failed) return <ErrorState title="The activities could not be loaded" onRetry={loadActivities}/>;
    if (!activities) return <ActivitiesSkeleton/>;
    if (activities.length === 0) {
        return <EmptyState icon={<History/>} title="No activities yet" description="Changes to this issue will appear here."/>;
    }

    return (
        <ul className="pt-1">
            {activities.map((activity) => <ActivityItem key={activity.id} activity={activity}/>)}
        </ul>
    );
};
