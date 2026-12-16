import {useCallback, useEffect, useRef, useState} from 'react';
import {
    AlertTriangle,
    Calendar,
    CheckCircle,
    CheckSquare,
    Clock,
    Filter,
    ListTodo,
    RefreshCw,
    Search,
    Target,
    X,
} from 'lucide-react';
import {Button} from '../components/ui/button';
import {Card, CardContent} from '../components/ui/card';
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from '../components/ui/select';
import {Input} from '../components/ui/input';
import {EmptyState, ErrorState, ListSkeleton, PageLoader} from '../components/ui/states';
import {TaskSection} from '../components/todo/TaskSection';
import {useAuth} from '../contexts/AuthContext';
import {useDialog} from '../contexts/DialogContext';
import {useDebounce} from '../hooks/use-debounce';
import {useDocumentTitle} from '../hooks/use-document-title';
import {useVote} from '../hooks/use-vote';
import {postsApi, todoApi} from '../services/api';
import {toDateString} from '../lib/dates';
import {cn} from '../lib/utils';
import type {Post} from '../types';

const SECTIONS = [
    {key: 'overdue', title: 'Overdue', dot: 'bg-red-500'},
    {key: 'today', title: 'Due today', dot: 'bg-orange-500'},
    {key: 'tomorrow', title: 'Due tomorrow', dot: 'bg-amber-500'},
    {key: 'thisWeek', title: 'This week', dot: 'bg-blue-500'},
    {key: 'later', title: 'Later', dot: 'bg-slate-500'},
    {key: 'earlier', title: 'Earlier', dot: 'bg-slate-400'},
    {key: 'noDueDate', title: 'No due date', dot: 'bg-slate-400'},
] as const;

interface TodoData {
    tasks: Post[];
    groupedTasks: {
        overdue: Post[];
        today: Post[];
        tomorrow: Post[];
        thisWeek: Post[];
        later: Post[];
        earlier: Post[];
        noDueDate: Post[];
    };
    projects: { id: number; name: string }[];
    pagination: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
        hasNext: boolean;
        hasPrev: boolean;
    };
    summary: {
        total: number;
        overdue: number;
        today: number;
        thisWeek: number;
        open: number;
        closed: number;
        totalStoryPoints: number;
        completedStoryPoints: number;
        storyPointsProgress: number;
    };
}

export const TodoPage = () => {
    const {user, isLoading: isAuthLoading, setLoginOpen} = useAuth();
    const {toast} = useDialog();
    const userId = user?.id;
    const [todoData, setTodoData] = useState<TodoData | null>(null);
    const [error, setError] = useState(false);
    const [updatingStatus, setUpdatingStatus] = useState<Set<number>>(new Set());
    const [isRefreshing, setIsRefreshing] = useState(false);
    useDocumentTitle('My To-Do');

    const [statusFilter, setStatusFilter] = useState('open');
    const [priorityFilter, setPriorityFilter] = useState('all');
    const [projectFilter, setProjectFilter] = useState('all');
    const [sortBy, setSortBy] = useState('due_date');
    const [searchQuery, setSearchQuery] = useState('');
    const [dateRangeFilter, setDateRangeFilter] = useState('all');

    const [collapsedSections, setCollapsedSections] = useState<Set<string>>(new Set());
    const [sectionPages, setSectionPages] = useState<Record<string, number>>({});

    const debouncedSearchQuery = useDebounce(searchQuery, 300);

    const latestRequest = useRef(0);

    const fetchTodoData = useCallback(async () => {
        const request = ++latestRequest.current;
        try {
            const data = await todoApi.getTasks({
                status: statusFilter,
                priority: priorityFilter,
                project: projectFilter,
                sort: sortBy,
                search: debouncedSearchQuery,
                date_range: dateRangeFilter === 'all' ? undefined : dateRangeFilter,
                today: toDateString(new Date()),
                limit: 1000,
            });
            if (request !== latestRequest.current) return;
            setTodoData(data);
            setError(false);
        } catch (err) {
            if (request !== latestRequest.current) return;
            console.error('Error fetching todo data:', err);
            setError(true);
        }
    }, [statusFilter, priorityFilter, projectFilter, sortBy, debouncedSearchQuery, dateRangeFilter]);

    useEffect(() => {
        setSectionPages({});
        if (userId) fetchTodoData();
        else setTodoData(null);
    }, [userId, fetchTodoData]);

    const updateTask = useCallback((postId: number, change: (post: Post) => Post) => {
        setTodoData((current) => {
            if (!current) return current;
            const apply = (tasks: Post[]) => tasks.map((task) => task.id === postId ? change(task) : task);
            return {
                ...current,
                tasks: apply(current.tasks),
                groupedTasks: Object.fromEntries(
                    Object.entries(current.groupedTasks).map(([key, tasks]) => [key, apply(tasks)])
                ) as TodoData['groupedTasks'],
            };
        });
    }, []);
    const vote = useVote(updateTask);

    const toggleDateRange = (range: string) => {
        setDateRangeFilter(dateRangeFilter === range ? 'all' : range);
        setStatusFilter('open');
    };

    const handleStatusChange = async (post: Post, status: Post['status']) => {
        setUpdatingStatus((prev) => new Set(prev).add(post.id));
        updateTask(post.id, (task) => ({...task, status}));
        try {
            await postsApi.update(post.project_id, post.id, {status});
            if (status === 'Closed') toast(`"${post.title}" completed`, {variant: 'success', duration: 3000});
            await fetchTodoData();
        } catch (err) {
            updateTask(post.id, (task) => ({...task, status: post.status}));
            toast(err instanceof Error ? err.message : 'The status could not be changed', {variant: 'destructive'});
        } finally {
            setUpdatingStatus((prev) => {
                const next = new Set(prev);
                next.delete(post.id);
                return next;
            });
        }
    };

    const toggleSection = (sectionName: string) => {
        setCollapsedSections(prev => {
            const newSet = new Set(prev);
            if (newSet.has(sectionName)) {
                newSet.delete(sectionName);
            } else {
                newSet.add(sectionName);
            }
            return newSet;
        });
    };

    if (isAuthLoading) return <PageLoader/>;

    if (!user) {
        return (
            <EmptyState
                icon={<CheckSquare/>}
                title="Your tasks are waiting"
                description="Sign in to see the issues assigned to you."
                action={<Button onClick={() => setLoginOpen(true)}>Sign In</Button>}
            />
        );
    }

    if (error && !todoData) return <ErrorState title="Your tasks could not be loaded" onRetry={fetchTodoData}/>;
    if (!todoData) return <div className="container py-6"><ListSkeleton/></div>;

    const {summary} = todoData;
    const summaryCards = [
        {
            label: 'All tasks', value: summary.total, icon: ListTodo, color: 'bg-blue-500/15 text-blue-600 dark:text-blue-400',
            active: statusFilter === 'all' && dateRangeFilter === 'all',
            onSelect: () => {
                setStatusFilter('all');
                setDateRangeFilter('all');
                setPriorityFilter('all');
                setProjectFilter('all');
            },
        },
        {
            label: 'Overdue', value: summary.overdue, icon: AlertTriangle, color: 'bg-red-500/15 text-red-600 dark:text-red-400',
            active: dateRangeFilter === 'overdue', onSelect: () => toggleDateRange('overdue'),
        },
        {
            label: 'Due today', value: summary.today, icon: Clock, color: 'bg-orange-500/15 text-orange-600 dark:text-orange-400',
            active: dateRangeFilter === 'today', onSelect: () => toggleDateRange('today'),
        },
        {
            label: 'This week', value: summary.thisWeek, icon: Calendar, color: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
            active: dateRangeFilter === 'this_week', onSelect: () => toggleDateRange('this_week'),
        },
        {
            label: 'Completed', value: summary.closed, icon: CheckCircle, color: 'bg-green-500/15 text-green-600 dark:text-green-400',
            active: statusFilter === 'closed',
            onSelect: () => {
                setStatusFilter(statusFilter === 'closed' ? 'open' : 'closed');
                setDateRangeFilter('all');
            },
        },
        {
            label: 'Story points', value: `${summary.completedStoryPoints}/${summary.totalStoryPoints}`, icon: Target,
            color: 'bg-purple-500/15 text-purple-600 dark:text-purple-400',
            active: sortBy === 'story_points', onSelect: () => setSortBy(sortBy === 'story_points' ? 'due_date' : 'story_points'),
        },
    ];
    const isFiltered = statusFilter !== 'open' || priorityFilter !== 'all' || projectFilter !== 'all' || dateRangeFilter !== 'all' || !!searchQuery;

    return (
        <main className="container py-6">
            <div className="mb-8">
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h1 className="text-2xl font-bold">My To-Do</h1>
                        <p className="text-sm text-muted-foreground">Everything that is assigned to you</p>
                    </div>

                    <div className="flex items-center space-x-2">
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={isRefreshing}
                            onClick={async () => {
                                setIsRefreshing(true);
                                await fetchTodoData();
                                setIsRefreshing(false);
                            }}
                        >
                            <RefreshCw className={cn(isRefreshing && 'animate-spin')}/>
                            Refresh
                        </Button>
                    </div>
                </div>

                <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
                    {summaryCards.map(({label, value, icon: Icon, color, active, onSelect}) => (
                        <button
                            key={label}
                            type="button"
                            aria-pressed={active}
                            onClick={onSelect}
                            className={cn(
                                'flex cursor-pointer items-center gap-3 rounded-xl border bg-card p-3.5 text-left outline-none transition-all duration-200 hover:-translate-y-0.5 hover:border-foreground/20 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring active:translate-y-0',
                                active ? 'border-primary/60 bg-primary/5' : 'border-border'
                            )}
                        >
                            <span className={cn('rounded-lg p-2', color)}><Icon className="size-4"/></span>
                            <span className="min-w-0">
                                <span className="block truncate text-xs text-muted-foreground">{label}</span>
                                <span className="block text-xl font-bold leading-tight tabular-nums">{value}</span>
                            </span>
                        </button>
                    ))}
                </div>

                <Card className="mb-6 py-0">
                    <CardContent className="p-4">
                        <div className="flex flex-col xl:flex-row gap-3">
                            <div className="flex-1 relative">
                                <Search
                                    className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground"/>
                                <Input
                                    placeholder="Search tasks by title or description..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="pl-10 pr-10"
                                />
                                {searchQuery && (
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="absolute right-1 top-1/2 transform -translate-y-1/2 h-6 w-6 p-0"
                                        onClick={() => setSearchQuery('')}
                                    >
                                        <X className="h-3 w-3"/>
                                    </Button>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
                                <div className="hidden items-center gap-2 sm:flex">
                                    <Filter className="h-4 w-4 text-muted-foreground"/>
                                    <span className="text-sm text-muted-foreground hidden md:inline">Filters:</span>
                                </div>

                                <Select value={statusFilter} onValueChange={setStatusFilter}>
                                    <SelectTrigger className="w-full sm:w-auto sm:min-w-32">
                                        <SelectValue placeholder="Status"/>
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Status</SelectItem>
                                        <SelectItem value="open">Open & In Progress</SelectItem>
                                        <SelectItem value="closed">Completed</SelectItem>
                                    </SelectContent>
                                </Select>

                                <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                                    <SelectTrigger className="w-full sm:w-auto sm:min-w-32">
                                        <SelectValue placeholder="Priority"/>
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Priorities</SelectItem>
                                        <SelectItem value="Critical">Critical</SelectItem>
                                        <SelectItem value="High">High</SelectItem>
                                        <SelectItem value="Medium">Medium</SelectItem>
                                        <SelectItem value="Low">Low</SelectItem>
                                    </SelectContent>
                                </Select>

                                <Select value={projectFilter} onValueChange={setProjectFilter}>
                                    <SelectTrigger className="w-full sm:w-auto sm:min-w-32">
                                        <SelectValue placeholder="Project"/>
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Projects</SelectItem>
                                        {todoData.projects.map(project => (
                                            <SelectItem key={project.id} value={project.id.toString()}>
                                                {project.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>

                                <Select value={sortBy} onValueChange={setSortBy}>
                                    <SelectTrigger className="w-full sm:w-auto sm:min-w-32">
                                        <SelectValue placeholder="Sort by"/>
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="due_date">Due Date</SelectItem>
                                        <SelectItem value="priority">Priority</SelectItem>
                                        <SelectItem value="story_points">Story Points</SelectItem>
                                        <SelectItem value="created_date">Created Date</SelectItem>
                                        <SelectItem value="updated_date">Updated Date</SelectItem>
                                        <SelectItem value="title">Title</SelectItem>
                                    </SelectContent>
                                </Select>

                                <Select value={dateRangeFilter} onValueChange={setDateRangeFilter}>
                                    <SelectTrigger className="w-full sm:w-auto sm:min-w-32">
                                        <SelectValue placeholder="Date Range"/>
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Dates</SelectItem>
                                        <SelectItem value="overdue">Overdue</SelectItem>
                                        <SelectItem value="today">Due Today</SelectItem>
                                        <SelectItem value="this_week">This Week</SelectItem>
                                        <SelectItem value="no_due_date">No Due Date</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <div className="space-y-6">
                {SECTIONS.map(({key, title, dot}) => todoData.groupedTasks[key].length > 0 && (
                    <TaskSection
                        key={key}
                        title={title}
                        dot={dot}
                        tasks={todoData.groupedTasks[key]}
                        page={sectionPages[key] || 1}
                        onPageChange={(page) => setSectionPages((prev) => ({...prev, [key]: page}))}
                        isCollapsed={collapsedSections.has(key)}
                        onToggle={() => toggleSection(key)}
                        updatingIds={updatingStatus}
                        onVote={vote}
                        onStatusChange={handleStatusChange}
                    />
                ))}
            </div>

            {todoData.tasks.length === 0 && (
                isFiltered && summary.total > 0 ? (
                    <EmptyState icon={<Search/>} title="No matching tasks" description="Try other filters or search terms."/>
                ) : (
                    <EmptyState icon={<CheckCircle/>} title="All caught up" description="You have no open tasks at the moment."/>
                )
            )}
        </main>
    );
};
