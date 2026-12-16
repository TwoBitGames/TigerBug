import {Link} from 'react-router-dom';
import {Lock, Plus, Target} from 'lucide-react';
import {Button} from '../ui/button';
import {UserAvatar} from '../ui/user-avatar';
import {PriorityBadge} from '../ui/priority-badge';
import {IssueTypeBadge} from '../ui/issue-type-badge';
import {StatusIcon} from './status';
import type {Post} from '@/types';

interface SubIssuesProps {
    issue: Post;
    onCreateSubIssue: () => void;
}

export const SubIssues = ({issue, onCreateSubIssue}: SubIssuesProps) => {
    const subIssues = issue.sub_issues || [];
    if (subIssues.length === 0 && !issue.can_create_sub_issue) return null;

    const closed = issue.sub_issues_closed_count || 0;

    return (
        <section className="space-y-3">
            <div className="flex min-h-8 items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3 whitespace-nowrap">
                    <h2 className="text-base font-semibold">Sub-issues</h2>
                    {subIssues.length > 0 && (
                        <>
                            <div aria-hidden className="hidden h-1.5 w-24 overflow-hidden sm:block rounded-full bg-muted">
                                <div
                                    className="h-full rounded-full bg-emerald-500 transition-[width] duration-300"
                                    style={{width: `${(closed / subIssues.length) * 100}%`}}
                                />
                            </div>
                            <span className="truncate text-sm text-muted-foreground">{closed} of {subIssues.length} closed</span>
                        </>
                    )}
                </div>
                {issue.can_create_sub_issue && (
                    <Button variant="outline" size="sm" onClick={onCreateSubIssue}>
                        <Plus/>
                        Add sub-issue
                    </Button>
                )}
            </div>

            {subIssues.length > 0 && (
                <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
                    {subIssues.map((subIssue) => (
                        <li key={subIssue.id}>
                            <Link
                                to={`/projects/${issue.project_id}/issues/${subIssue.id}`}
                                className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5 outline-none transition-colors hover:bg-accent/50 focus-visible:bg-accent"
                            >
                                <span className="flex min-w-48 flex-1 items-start gap-2 text-sm font-medium leading-5">
                                    <StatusIcon status={subIssue.status} className="mt-0.5"/>
                                    <span className="min-w-0 break-words">
                                        {subIssue.title}
                                        {subIssue.is_private && <Lock aria-label="Private issue" className="ml-1.5 inline size-3.5 align-[-2px] text-amber-600 dark:text-amber-400"/>}
                                    </span>
                                </span>
                                <span className="flex items-center gap-1.5">
                                    {!!subIssue.story_points && (
                                        <span title="Story points" className="mr-1 flex items-center gap-1 text-xs text-muted-foreground">
                                            <Target className="size-3"/>{subIssue.story_points}
                                        </span>
                                    )}
                                    <IssueTypeBadge issueType={subIssue.issue_type || 'Bug'}/>
                                    <PriorityBadge priority={subIssue.priority || 'Medium'}/>
                                    {subIssue.assignee && (
                                        <span title={`Assigned to ${subIssue.assignee.username}`} className="flex">
                                            <UserAvatar user={subIssue.assignee} className="size-6" fallbackClassName="text-[10px]"/>
                                        </span>
                                    )}
                                </span>
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
};
