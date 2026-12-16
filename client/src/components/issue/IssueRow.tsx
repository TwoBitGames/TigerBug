import {Link} from 'react-router-dom';
import {formatDistanceToNow} from 'date-fns';
import {Calendar, GitBranch, Lock, MessageSquare, Target} from 'lucide-react';
import {Badge} from '../ui/badge';
import {UserAvatar} from '../ui/user-avatar';
import {PriorityBadge} from '../ui/priority-badge';
import {IssueTypeBadge} from '../ui/issue-type-badge';
import {StatusIcon} from './status';
import {VoteButton} from './VoteButton';
import {daysUntil, formatDueDate} from '@/lib/dates';
import {cn} from '@/lib/utils';
import type {Post} from '@/types';

interface IssueItemProps {
    post: Post;
    onVote: (post: Post) => void;
}

const TitleLink = ({post, className}: {post: Post; className?: string}) => (
    <Link
        to={`/projects/${post.project_id}/issues/${post.id}`}
        state={{fromList: true}}
        className={cn('outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-ring', className)}
    >
        {post.title}
        {post.is_private && <Lock aria-label="Private issue" className="ml-1.5 inline size-3.5 align-[-2px] text-amber-600 dark:text-amber-400"/>}
    </Link>
);

const Details = ({post}: {post: Post}) => {
    const isOverdue = !!post.due_date && post.status !== 'Closed' && daysUntil(post.due_date) < 0;

    return (
        <>
            {!!post.sub_issue_count && (
                <span className="flex items-center gap-1" title="Closed sub-issues">
                    <GitBranch className="size-3"/>{post.sub_issues_closed_count || 0}/{post.sub_issue_count}
                </span>
            )}
            {!!post.comment_count && (
                <span className="flex items-center gap-1" title="Comments">
                    <MessageSquare className="size-3"/>{post.comment_count}
                </span>
            )}
            {!!post.story_points && (
                <span className="flex items-center gap-1" title="Story points">
                    <Target className="size-3"/>{post.story_points}
                </span>
            )}
            {post.due_date && (
                <span className={cn('flex items-center gap-1', isOverdue && 'font-medium text-destructive')} title="Due date">
                    <Calendar className="size-3"/>{formatDueDate(post.due_date)}
                </span>
            )}
        </>
    );
};

const Assignee = ({post}: {post: Post}) => post.assignee ? (
    <span title={`Assigned to ${post.assignee.username}`} className="flex shrink-0">
        <UserAvatar user={post.assignee} className="size-6" fallbackClassName="text-[10px]"/>
    </span>
) : null;

const CARD = 'relative rounded-xl border border-border bg-card transition-[border-color,background-color,box-shadow] hover:border-foreground/20 hover:bg-accent/40 hover:shadow-md';

export const IssueRow = ({post, onVote}: IssueItemProps) => (
    <article className={cn(CARD, 'flex items-center gap-3 p-3')}>
        <VoteButton count={post.vote_count || 0} voted={!!post.user_voted} onToggle={() => onVote(post)}/>
        <div className="flex min-w-0 flex-1 flex-col gap-2 md:flex-row md:items-center md:gap-4">
            <div className="min-w-0 flex-1">
                <h3 className="flex items-start gap-2 text-sm font-medium leading-5 break-words">
                    <StatusIcon status={post.status} className="mt-0.5"/>
                    <span className="min-w-0 break-words"><TitleLink post={post}/></span>
                </h3>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground md:pl-6">
                    <span>
                        #{post.id} by {post.author?.username || 'Unknown'}, {formatDistanceToNow(new Date(post.created_at), {addSuffix: true})}
                    </span>
                    <Details post={post}/>
                </div>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                {post.labels?.slice(0, 3).map((label) => <Badge key={label} variant="secondary">{label}</Badge>)}
                {(post.labels?.length || 0) > 3 && <Badge variant="secondary">+{post.labels!.length - 3}</Badge>}
                <IssueTypeBadge issueType={post.issue_type || 'Bug'}/>
                <PriorityBadge priority={post.priority || 'Medium'}/>
                <span className="flex md:w-6"><Assignee post={post}/></span>
            </div>
        </div>
    </article>
);

export const IssueBoardCard = ({post, onVote}: IssueItemProps) => (
    <article className={cn(CARD, 'space-y-2.5 p-3')}>
        <div className="flex items-start justify-between gap-2">
            <h3 className="min-w-0 text-sm font-medium leading-5 break-words"><TitleLink post={post}/></h3>
            <VoteButton
                count={post.vote_count || 0}
                voted={!!post.user_voted}
                onToggle={() => onVote(post)}
                orientation="horizontal"
                className="h-7 px-1.5"
            />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
            <IssueTypeBadge issueType={post.issue_type || 'Bug'}/>
            <PriorityBadge priority={post.priority || 'Medium'}/>
            {post.labels?.slice(0, 2).map((label) => <Badge key={label} variant="secondary">{label}</Badge>)}
        </div>
        <div className="flex min-h-6 items-center justify-between gap-2 text-xs text-muted-foreground">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>#{post.id}</span>
                <Details post={post}/>
            </div>
            <Assignee post={post}/>
        </div>
    </article>
);
