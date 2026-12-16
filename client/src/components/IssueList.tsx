import {useCallback, useEffect, useRef, useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowDownWideNarrow, ArrowUpNarrowWide, Columns3, Inbox, List, Loader2, Plus, Search, SearchX, X} from 'lucide-react';
import * as m from 'motion/react-m';
import {Button} from './ui/button';
import {Badge} from './ui/badge';
import {Input} from './ui/input';
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from './ui/select';
import {SegmentedControl} from './ui/segmented-control';
import {Pagination} from './ui/pagination';
import {BoardSkeleton, IssueRowsSkeleton} from './ui/skeletons';
import {EmptyState, ErrorState} from './ui/states';
import {ProjectLogo} from './ui/project-logo';
import {FadeIn} from './motion';
import {IssueBoardCard, IssueRow} from './issue/IssueRow';
import {StatusIcon, STATUSES} from './issue/status';
import {postsApi} from '../services/api';
import {useAuth} from '../contexts/AuthContext';
import {useDialog} from '../contexts/DialogContext';
import {useProjects} from '../contexts/ProjectsContext';
import {useViewMode} from '../contexts/ViewModeContext';
import {useDebounce} from '../hooks/use-debounce';
import {useIssueFilters} from '../hooks/use-issue-filters';
import {useVote} from '../hooks/use-vote';
import {cn} from '../lib/utils';
import type {Post, Project, User} from '../types';

type Status = Post['status'];
type ListData = Awaited<ReturnType<typeof postsApi.getAll>>;
type BoardData = Awaited<ReturnType<typeof postsApi.getKanban>>;

const PAGE_SIZE = 25;
const COLUMN_SIZE = 20;

const STATUS_FILTERS = [
    {value: 'all', label: 'All'},
    {value: 'open', label: 'Open'},
    {value: 'in progress', label: 'In Progress'},
    {value: 'closed', label: 'Closed'},
];

const SORT_OPTIONS = [
    ['created_at', 'Created'],
    ['updated_at', 'Updated'],
    ['title', 'Title'],
    ['vote_count', 'Votes'],
    ['priority', 'Priority'],
    ['due_date', 'Due date'],
];

const cache = new Map<string, ListData | BoardData>();

const remember = (key: string, data: ListData | BoardData) => {
    cache.delete(key);
    cache.set(key, data);
    if (cache.size > 20) cache.delete(cache.keys().next().value!);
};

const or = (value: string) => value === 'all' ? undefined : value;

export const IssueList = ({project}: {project: Project}) => {
    const {sessionId, isAuthenticated, user} = useAuth();
    const {memberProjectIds} = useProjects();
    const {toast} = useDialog();
    const {viewMode, setViewMode} = useViewMode();
    const {filters, setFilters, clearFilters, hasActiveFilters} = useIssueFilters();

    const [searchInput, setSearchInput] = useState(filters.q);
    const debouncedSearch = useDebounce(searchInput, 300);
    const [assignees, setAssignees] = useState<User[]>([]);

    const isBoard = viewMode === 'kanban';
    const queryKey = JSON.stringify([project.id, sessionId, viewMode, {...filters, ...(isBoard && {status: '', page: '', sort: '', order: ''})}]);
    const [result, setResult] = useState<{key: string; data: ListData | BoardData} | null>(() => {
        const cached = cache.get(queryKey);
        return cached ? {key: queryKey, data: cached} : null;
    });
    const [hasError, setHasError] = useState(false);
    const [loadingColumn, setLoadingColumn] = useState<Status | null>(null);
    const [dragged, setDragged] = useState<Post | null>(null);
    const [dropTarget, setDropTarget] = useState<Status | null>(null);
    const latestRequest = useRef(0);

    const list = !isBoard && result?.data && 'posts' in result.data ? result.data : null;
    const board = isBoard && result?.data && 'columns' in result.data ? result.data : null;
    const isStale = !!result && result.key !== queryKey;
    const canCreate = isAuthenticated && (user?.is_admin || memberProjectIds.includes(project.id) || !project.disable_issue_creation);

    useEffect(() => {
        if (debouncedSearch !== filters.q) setFilters({q: debouncedSearch});
    }, [debouncedSearch]);

    const commonParams = {
        search: filters.q || undefined,
        priority: or(filters.priority),
        issue_type: or(filters.type),
        assignee_id: or(filters.assignee),
    };

    const load = useCallback(async () => {
        const request = ++latestRequest.current;
        setHasError(false);
        try {
            const data = isBoard
                ? await postsApi.getKanban(project.id, {...commonParams, column_page: 1, column_limit: COLUMN_SIZE})
                : await postsApi.getAll(project.id, {
                    ...commonParams,
                    page: Number(filters.page),
                    limit: PAGE_SIZE,
                    status: or(filters.status),
                    sort: filters.sort,
                    order: filters.order as 'ASC' | 'DESC',
                });
            if (request !== latestRequest.current) return;
            remember(queryKey, data);
            setResult({key: queryKey, data});
        } catch (error) {
            if (request !== latestRequest.current) return;
            console.error('Failed to load issues:', error);
            setHasError(true);
        }
    }, [queryKey]);

    useEffect(() => {
        load();
    }, [load]);

    useEffect(() => {
        postsApi.getAssignees(project.id).then(setAssignees).catch((error) => {
            console.error('Failed to load assignees:', error);
        });
    }, [project.id, sessionId]);

    const totalPages = list?.pagination?.totalPages ?? 0;
    useEffect(() => {
        if (!isStale && totalPages > 0 && Number(filters.page) > totalPages) setFilters({page: String(totalPages)});
    }, [isStale, totalPages, filters.page, setFilters]);

    const changeData = useCallback((change: (data: ListData | BoardData) => ListData | BoardData) => {
        setResult((current) => {
            if (!current) return current;
            const data = change(current.data);
            remember(current.key, data);
            return {...current, data};
        });
    }, []);

    const updatePost = useCallback((postId: number, change: (post: Post) => Post) => {
        const apply = (posts: Post[]) => posts.map((post) => post.id === postId ? change(post) : post);
        changeData((data) => {
            if ('posts' in data) return {...data, posts: apply(data.posts)};
            const columns = {...data.columns};
            for (const status of STATUSES) {
                columns[status] = {...columns[status], posts: apply(columns[status].posts)} as never;
            }
            return {...data, columns};
        });
    }, [changeData]);

    const vote = useVote(updatePost);

    const movePost = (post: Post, to: Status) => changeData((data) => {
        if ('posts' in data) return data;
        const columns = {...data.columns};
        for (const status of STATUSES) {
            const column = columns[status];
            const without = column.posts.filter((p) => p.id !== post.id);
            const had = without.length < column.posts.length ? 1 : 0;
            const gets = status === to ? 1 : 0;
            columns[status] = {
                ...column,
                posts: gets ? [{...post, status: to}, ...without] : without,
                total: column.total - had + gets,
            } as never;
        }
        return {...data, columns};
    });

    const handleDrop = async (to: Status) => {
        const post = dragged;
        setDragged(null);
        setDropTarget(null);
        if (!post || post.status === to) return;

        movePost(post, to);
        try {
            await postsApi.update(project.id, post.id, {status: to});
        } catch (error) {
            movePost({...post, status: to}, post.status);
            toast(error instanceof Error ? error.message : 'The status could not be changed', {variant: 'destructive'});
        }
    };

    const loadMore = async (status: Status) => {
        if (!board) return;
        setLoadingColumn(status);
        const shown = board.columns[status].posts;
        try {
            const next = await postsApi.getKanban(project.id, {
                ...commonParams,
                column_page: Math.floor(shown.length / COLUMN_SIZE) + 1,
                column_limit: COLUMN_SIZE,
            });
            changeData((data) => {
                if ('posts' in data) return data;
                const current = data.columns[status].posts;
                const ids = new Set(current.map((post) => post.id));
                return {
                    ...data,
                    columns: {
                        ...data.columns,
                        [status]: {
                            ...next.columns[status],
                            posts: [...current, ...next.columns[status].posts.filter((post) => !ids.has(post.id))],
                        },
                    },
                };
            });
        } catch {
            toast('More issues could not be loaded', {variant: 'destructive'});
        } finally {
            setLoadingColumn(null);
        }
    };

    const total = board
        ? STATUSES.reduce((sum, status) => sum + board.columns[status].total, 0)
        : list?.pagination?.total;
    const isEmpty = total === 0;
    const isFiltered = hasActiveFilters || (!isBoard && filters.status !== 'all');

    const resetAll = () => {
        setSearchInput('');
        clearFilters();
    };

    return (
        <main className="container py-6">
            <div className="mb-6 flex items-start gap-3">
                <ProjectLogo project={project} size="md"/>
                <div className="min-w-0">
                    <h1 className="text-2xl font-bold break-words">{project.name}</h1>
                    <p className="text-sm text-muted-foreground">{project.description}</p>
                </div>
            </div>

            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-semibold tabular-nums">
                    Issues {total !== undefined && `(${total})`}
                </h2>
                <div className="flex max-w-full flex-wrap items-center gap-2">
                    {!isBoard && (
                        <SegmentedControl
                            label="Status"
                            value={filters.status}
                            onChange={(status) => setFilters({status})}
                            options={STATUS_FILTERS}
                            className="max-w-full overflow-x-auto"
                        />
                    )}
                    <SegmentedControl
                        label="View"
                        tone="subtle"
                        value={viewMode}
                        onChange={setViewMode}
                        options={[
                            {value: 'list', label: 'List', icon: <List/>},
                            {value: 'kanban', label: 'Kanban', icon: <Columns3/>},
                        ]}
                    />
                </div>
            </div>

            <div className="mb-5 flex flex-col gap-2 lg:flex-row">
                <div className="relative min-w-0 flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"/>
                    <Input
                        type="search"
                        aria-label="Search issues"
                        placeholder="Search title, description or labels"
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        className="px-9 [&::-webkit-search-cancel-button]:hidden"
                    />
                    {searchInput && (
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setSearchInput('')}
                            aria-label="Clear search"
                            className="absolute right-1 top-1/2 size-7 -translate-y-1/2 text-muted-foreground"
                        >
                            <X/>
                        </Button>
                    )}
                </div>

                <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
                    <FilterSelect label="Priority" value={filters.priority} onChange={(priority) => setFilters({priority})} options={[
                        ['all', 'All priorities'], ['Critical', 'Critical'], ['High', 'High'], ['Medium', 'Medium'], ['Low', 'Low'],
                    ]}/>
                    <FilterSelect label="Type" value={filters.type} onChange={(type) => setFilters({type})} options={[
                        ['all', 'All types'], ['Bug', 'Bugs'], ['Feature', 'Features'],
                    ]}/>
                    <FilterSelect label="Assignee" value={filters.assignee} onChange={(assignee) => setFilters({assignee})} options={[
                        ['all', 'All assignees'], ['unassigned', 'Unassigned'], ...assignees.map((a) => [String(a.id), a.username]),
                    ]}/>
                    {!isBoard && (
                        <div className="flex">
                            <FilterSelect
                                label="Sort by"
                                value={filters.sort}
                                onChange={(sort) => setFilters({sort})}
                                options={SORT_OPTIONS}
                                className="rounded-r-none border-r-0"
                            />
                            <Button
                                variant="outline"
                                size="icon"
                                onClick={() => setFilters({order: filters.order === 'DESC' ? 'ASC' : 'DESC'})}
                                aria-label={filters.order === 'DESC' ? 'Descending, switch to ascending' : 'Ascending, switch to descending'}
                                title={filters.order === 'DESC' ? 'Descending' : 'Ascending'}
                                className="shrink-0 rounded-l-none"
                            >
                                {filters.order === 'DESC' ? <ArrowDownWideNarrow/> : <ArrowUpNarrowWide/>}
                            </Button>
                        </div>
                    )}
                    {hasActiveFilters && (
                        <Button variant="ghost" onClick={resetAll} className="text-muted-foreground">
                            <X/>
                            Clear filters
                        </Button>
                    )}
                </div>
            </div>

            {hasError && !result ? (
                <ErrorState title="Issues could not be loaded" onRetry={load}/>
            ) : !list && !board ? (
                isBoard ? <BoardSkeleton/> : <IssueRowsSkeleton/>
            ) : isEmpty ? (
                isFiltered ? (
                    <EmptyState
                        icon={<SearchX/>}
                        title="No matching issues"
                        description="Try other search terms or fewer filters."
                        action={(
                            <Button variant="outline" onClick={() => {
                                setSearchInput('');
                                setFilters({status: 'all', q: '', priority: 'all', type: 'all', assignee: 'all'});
                            }}>
                                Show all issues
                            </Button>
                        )}
                    />
                ) : (
                    <EmptyState
                        icon={<Inbox/>}
                        title="No issues yet"
                        description="Found a bug or have an idea? The first report starts here."
                        action={canCreate && (
                            <Button asChild>
                                <Link to={`/projects/${project.id}/create-issue`}><Plus/>Create issue</Link>
                            </Button>
                        )}
                    />
                )
            ) : (
                <div className={cn('transition-opacity duration-200', isStale && 'opacity-50')} aria-busy={isStale}>
                    {list && (
                        <>
                            <div key={result!.key} className="space-y-2">
                                {list.posts.map((post, index) => (
                                    <FadeIn key={post.id} index={index}>
                                        <IssueRow post={post} onVote={vote}/>
                                    </FadeIn>
                                ))}
                            </div>
                            {list.pagination && (
                                <Pagination
                                    className="mt-6"
                                    page={list.pagination.page}
                                    totalPages={list.pagination.totalPages}
                                    total={list.pagination.total}
                                    pageSize={list.pagination.limit}
                                    itemName="issues"
                                    onPageChange={(page) => setFilters({page: String(page)})}
                                />
                            )}
                        </>
                    )}

                    {board && (
                        <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0">
                            {STATUSES.map((status) => {
                                const column = board.columns[status];
                                return (
                                    <section key={status} aria-label={status} className="w-[85vw] shrink-0 snap-center md:w-auto md:min-w-0">
                                        <div className="mb-3 flex items-center gap-2">
                                            <StatusIcon status={status}/>
                                            <h3 className="font-semibold">{status}</h3>
                                            <Badge variant="secondary" className="tabular-nums">{column.total}</Badge>
                                            {'note' in column && column.note && (
                                                <span className="text-xs text-muted-foreground" title={column.note}>last 30 days</span>
                                            )}
                                        </div>
                                        <div
                                            onDragOver={(e) => {
                                                if (!dragged) return;
                                                e.preventDefault();
                                                e.dataTransfer.dropEffect = 'move';
                                                setDropTarget(status);
                                            }}
                                            onDragLeave={(e) => {
                                                if (!e.currentTarget.contains(e.relatedTarget as Node)) setDropTarget(null);
                                            }}
                                            onDrop={(e) => {
                                                e.preventDefault();
                                                handleDrop(status);
                                            }}
                                            className={cn(
                                                'max-h-[70vh] min-h-48 space-y-2 overflow-y-auto rounded-xl border p-2 transition-colors md:min-h-96',
                                                dropTarget === status && dragged?.status !== status
                                                    ? 'border-primary/60 bg-primary/10'
                                                    : 'border-border bg-muted/30'
                                            )}
                                        >
                                            {column.posts.map((post) => (
                                                <m.div
                                                    key={post.id}
                                                    layout="position"
                                                    layoutId={`issue-${post.id}`}
                                                    initial={{opacity: 0}}
                                                    animate={{opacity: dragged?.id === post.id ? 0.4 : 1}}
                                                >
                                                    <div
                                                        draggable={post.can_change_status}
                                                        onDragStart={(e) => {
                                                            e.dataTransfer.effectAllowed = 'move';
                                                            setDragged(post);
                                                        }}
                                                        onDragEnd={() => {
                                                            setDragged(null);
                                                            setDropTarget(null);
                                                        }}
                                                        className={cn(post.can_change_status && 'cursor-grab active:cursor-grabbing')}
                                                    >
                                                        <IssueBoardCard post={post} onVote={vote}/>
                                                    </div>
                                                </m.div>
                                            ))}
                                            {column.posts.length === 0 && (
                                                <p className="py-8 text-center text-sm text-muted-foreground">Nothing here</p>
                                            )}
                                            {column.hasMore && (
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => loadMore(status)}
                                                    disabled={loadingColumn === status}
                                                    className="w-full"
                                                >
                                                    {loadingColumn === status && <Loader2 className="animate-spin"/>}
                                                    Load more
                                                </Button>
                                            )}
                                        </div>
                                    </section>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}
        </main>
    );
};

interface FilterSelectProps {
    label: string;
    value: string;
    onChange: (value: string) => void;
    options: string[][];
    className?: string;
}

const FilterSelect = ({label, value, onChange, options, className}: FilterSelectProps) => (
    <Select value={value} onValueChange={onChange}>
        <SelectTrigger aria-label={label} className={cn('w-full sm:w-auto sm:min-w-32', className)}>
            <SelectValue/>
        </SelectTrigger>
        <SelectContent>
            {options.map(([optionValue, text]) => <SelectItem key={optionValue} value={optionValue}>{text}</SelectItem>)}
        </SelectContent>
    </Select>
);
