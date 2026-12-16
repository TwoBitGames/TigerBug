import {Link} from 'react-router-dom';
import {Calendar, Check, ChevronDown, Clock, Lock, Play, RotateCcw, Target} from 'lucide-react';
import {Badge} from '../ui/badge';
import {Button} from '../ui/button';
import {Pagination} from '../ui/pagination';
import {PriorityBadge} from '../ui/priority-badge';
import {IssueTypeBadge} from '../ui/issue-type-badge';
import {Collapse, FadeIn} from '../motion';
import {StatusIcon} from '../issue/status';
import {VoteButton} from '../issue/VoteButton';
import {daysUntil, formatDueDate} from '@/lib/dates';
import {cn} from '@/lib/utils';
import type {Post} from '@/types';

const PAGE_SIZE = 25;

interface TaskActions {
    onVote: (post: Post) => void;
    onStatusChange: (post: Post, status: Post['status']) => void;
}

interface TaskSectionProps extends TaskActions {
    title: string;
    dot: string;
    tasks: Post[];
    page: number;
    onPageChange: (page: number) => void;
    isCollapsed: boolean;
    onToggle: () => void;
    updatingIds: Set<number>;
}

const describeDueDate = (value: string): string => {
    const days = daysUntil(value);
    if (days < -1) return `${-days} days overdue`;
    if (days === -1) return '1 day overdue';
    if (days === 0) return 'Today';
    if (days === 1) return 'Tomorrow';
    return days <= 7 ? `In ${days} days` : formatDueDate(value);
};

const TaskCard = ({post, isUpdating, onVote, onStatusChange}: TaskActions & {post: Post; isUpdating: boolean}) => {
    const isClosed = post.status === 'Closed';
    const isOverdue = !!post.due_date && !isClosed && daysUntil(post.due_date) < 0;

    return (
        <article className="relative flex items-center gap-3 rounded-xl border border-border bg-card p-3 transition-[border-color,background-color,box-shadow] hover:border-foreground/20 hover:bg-accent/40 hover:shadow-md">
            <VoteButton count={post.vote_count || 0} voted={!!post.user_voted} onToggle={() => onVote(post)}/>
            <div className="flex min-w-0 flex-1 flex-col gap-2 md:flex-row md:items-center md:gap-4">
                <div className="min-w-0 flex-1">
                    <h3 className={cn('flex items-start gap-2 text-sm font-medium leading-5', isClosed && 'text-muted-foreground line-through')}>
                        <StatusIcon status={post.status} className="mt-0.5"/>
                        <Link
                            to={`/projects/${post.project_id}/issues/${post.id}`}
                            state={{fromTodo: true}}
                            className="min-w-0 break-words outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-ring"
                        >
                            {post.title}
                            {post.is_private && <Lock aria-label="Private issue" className="ml-1.5 inline size-3.5 text-amber-600 dark:text-amber-400"/>}
                        </Link>
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground md:pl-6">
                        <span>{post.Project?.name}</span>
                        {post.due_date && (
                            <span className={cn('flex items-center gap-1', isOverdue && 'font-medium text-destructive')} title={formatDueDate(post.due_date)}>
                                <Calendar className="size-3"/>{isClosed ? formatDueDate(post.due_date) : describeDueDate(post.due_date)}
                            </span>
                        )}
                        {!!post.story_points && <span className="flex items-center gap-1" title="Story points"><Target className="size-3"/>{post.story_points}</span>}
                        {!!post.time_estimate && <span className="flex items-center gap-1" title="Estimate"><Clock className="size-3"/>{post.time_estimate}h</span>}
                    </div>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    <IssueTypeBadge issueType={post.issue_type || 'Bug'}/>
                    <PriorityBadge priority={post.priority || 'Medium'}/>
                    <div className="relative z-10 flex gap-1.5 md:ml-2">
                        {isClosed ? (
                            <Button variant="outline" size="sm" disabled={isUpdating} onClick={() => onStatusChange(post, 'Open')}>
                                <RotateCcw/>Reopen
                            </Button>
                        ) : (
                            <>
                                {post.status === 'Open' && (
                                    <Button variant="outline" size="sm" disabled={isUpdating} onClick={() => onStatusChange(post, 'In Progress')}>
                                        <Play/>Start
                                    </Button>
                                )}
                                <Button variant="outline" size="sm" disabled={isUpdating} onClick={() => onStatusChange(post, 'Closed')}>
                                    <Check/>Complete
                                </Button>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </article>
    );
};

export const TaskSection = ({
                                title, dot, tasks, page, onPageChange, isCollapsed, onToggle, updatingIds, ...actions
                            }: TaskSectionProps) => {
    const totalPages = Math.max(1, Math.ceil(tasks.length / PAGE_SIZE));
    const currentPage = Math.min(page, totalPages);

    return (
        <section>
            <button
                type="button"
                aria-expanded={!isCollapsed}
                onClick={onToggle}
                className="mb-2 flex w-full cursor-pointer items-center gap-2.5 rounded-md py-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
                <span className={cn('size-2 rounded-full', dot)}/>
                <span className="font-semibold">{title}</span>
                <Badge variant="secondary" className="tabular-nums">{tasks.length}</Badge>
                <ChevronDown className={cn('ml-auto size-4 text-muted-foreground transition-transform duration-200', isCollapsed && '-rotate-90')}/>
            </button>
            <Collapse open={!isCollapsed}>
                <div className="space-y-2">
                    {tasks.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE).map((task, index) => (
                        <FadeIn key={task.id} index={index}>
                            <TaskCard post={task} isUpdating={updatingIds.has(task.id)} {...actions}/>
                        </FadeIn>
                    ))}
                </div>
                {totalPages > 1 && (
                    <Pagination
                        className="mt-3"
                        page={currentPage}
                        totalPages={totalPages}
                        total={tasks.length}
                        pageSize={PAGE_SIZE}
                        itemName="tasks"
                        onPageChange={onPageChange}
                    />
                )}
            </Collapse>
        </section>
    );
};
