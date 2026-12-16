import {Link} from 'react-router-dom';
import {formatDistanceToNow} from 'date-fns';
import {CornerLeftUp, Lock} from 'lucide-react';
import {Badge} from '../ui/badge';
import {UserAvatar} from '../ui/user-avatar';
import {PriorityBadge} from '../ui/priority-badge';
import {IssueTypeBadge} from '../ui/issue-type-badge';
import {MarkdownRenderer} from '../MarkdownRenderer';
import {StatusBadge} from './status';
import {VoteButton} from './VoteButton';
import type {Post} from '@/types';

export const IssueCard = ({issue, onToggleVote}: {issue: Post; onToggleVote: () => void}) => (
    <article className="rounded-xl border border-border bg-card p-5 sm:p-6">
        <header className="flex items-start justify-between gap-4">
            <div className="min-w-0 space-y-3">
                {issue.parent_issue && (
                    <Link
                        to={`/projects/${issue.project_id}/issues/${issue.parent_issue.id}`}
                        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                        <CornerLeftUp className="size-3.5"/>
                        Part of {issue.parent_issue.title}
                    </Link>
                )}
                <h1 className="text-xl font-semibold leading-snug break-words sm:text-2xl">
                    {issue.title} <span className="font-normal text-muted-foreground">#{issue.id}</span>
                </h1>
                <div className="flex flex-wrap items-center gap-1.5">
                    <StatusBadge status={issue.status}/>
                    <IssueTypeBadge issueType={issue.issue_type || 'Bug'}/>
                    <PriorityBadge priority={issue.priority || 'Medium'}/>
                    {issue.is_private && (
                        <Badge variant="outline" className="border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400">
                            <Lock/>
                            Private
                        </Badge>
                    )}
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <UserAvatar user={issue.author} className="size-5" fallbackClassName="text-[10px]"/>
                    <span>{issue.author?.username || 'Unknown'}</span>
                    <span aria-hidden>·</span>
                    <time dateTime={issue.created_at} title={new Date(issue.created_at).toLocaleString()}>
                        {formatDistanceToNow(new Date(issue.created_at), {addSuffix: true})}
                    </time>
                </div>
            </div>
            <VoteButton count={issue.vote_count || 0} voted={!!issue.user_voted} onToggle={onToggleVote}/>
        </header>

        <div className="mt-5 border-t border-border pt-5">
            {issue.description?.trim()
                ? <MarkdownRenderer content={issue.description} className="break-words"/>
                : <p className="text-sm italic text-muted-foreground">No description</p>}
        </div>
    </article>
);
