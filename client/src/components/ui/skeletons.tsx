import type {ReactNode} from 'react';
import {Skeleton} from './skeleton';
import {AdminPage} from '../admin/AdminPage';
import {ADMIN_SECTIONS} from '../admin/sections';
import type {AdminSection} from '../admin/sections';
import {cn} from '@/lib/utils';

const times = (count: number, render: (index: number) => ReactNode) => Array.from({length: count}, (_, i) => render(i));

const TITLE_WIDTHS = ['w-3/5', 'w-2/5', 'w-1/2', 'w-1/3', 'w-2/3', 'w-5/12'];
const titleWidth = (index: number) => TITLE_WIDTHS[index % TITLE_WIDTHS.length];

const CARD = 'rounded-xl border border-border bg-card';

interface LoadingProps {
    label: string;
    className?: string;
    children: ReactNode;
}

export const Loading = ({label, className, children}: LoadingProps) => (
    <div role="status" aria-label={label}>
        <div aria-hidden className={className}>{children}</div>
    </div>
);

const RowSkeleton = ({index}: {index: number}) => (
    <div className={cn(CARD, 'flex items-center gap-3 p-3')}>
        <Skeleton className="h-12 w-11 shrink-0 rounded-lg"/>
        <div className="flex min-w-0 flex-1 flex-col gap-2 md:flex-row md:items-center md:gap-4">
            <div className="min-w-0 flex-1">
                <div className="flex h-5 items-center gap-2">
                    <Skeleton className="size-4 shrink-0 rounded-full"/>
                    <Skeleton className={cn('h-4', titleWidth(index))}/>
                </div>
                <div className="mt-1 flex h-4 items-center md:pl-6"><Skeleton className="h-3 w-40"/></div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
                <Skeleton className="h-[22px] w-16"/>
                <Skeleton className="h-[22px] w-20"/>
                <Skeleton className="hidden size-6 rounded-full md:block"/>
            </div>
        </div>
    </div>
);

const Rows = ({rows}: {rows: number}) => (
    <div className="space-y-2">{times(rows, (i) => <RowSkeleton key={i} index={i}/>)}</div>
);

export const IssueRowsSkeleton = ({rows = 8}: {rows?: number}) => (
    <Loading label="Loading issues"><Rows rows={rows}/></Loading>
);

const Board = () => (
    <div className="-mx-4 flex gap-4 overflow-hidden px-4 pb-2 md:mx-0 md:grid md:grid-cols-3 md:px-0">
        {[3, 2, 4].map((cards, column) => (
            <div key={column} className="w-[85vw] shrink-0 md:w-auto md:min-w-0">
                <div className="mb-3 flex h-6 items-center gap-2">
                    <Skeleton className="size-4 rounded-full"/>
                    <Skeleton className="h-4 w-24"/>
                </div>
                <div className="min-h-48 space-y-2 rounded-xl border border-border bg-muted/30 p-2 md:min-h-96">
                    {times(cards, (i) => (
                        <div key={i} className={cn(CARD, 'space-y-2.5 p-3')}>
                            <div className="flex h-7 items-start justify-between gap-2">
                                <Skeleton className={cn('h-4', titleWidth(i + column))}/>
                                <Skeleton className="h-7 w-11 rounded-lg"/>
                            </div>
                            <div className="flex gap-1.5">
                                <Skeleton className="h-[22px] w-16"/>
                                <Skeleton className="h-[22px] w-20"/>
                            </div>
                            <div className="flex h-6 items-center"><Skeleton className="h-3 w-12"/></div>
                        </div>
                    ))}
                </div>
            </div>
        ))}
    </div>
);

export const BoardSkeleton = () => <Loading label="Loading issues"><Board/></Loading>;

const FilterBar = ({filters}: {filters: number}) => (
    <div className="flex flex-col gap-2 lg:flex-row">
        <Skeleton className="h-9 w-full shrink-0 lg:w-auto lg:min-w-0 lg:flex-1"/>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            {times(filters, (i) => <Skeleton key={i} className="h-9 w-full sm:w-32"/>)}
        </div>
    </div>
);

export const ProjectSkeleton = ({board = false}: {board?: boolean}) => (
    <Loading label="Loading project" className="container py-6">
        <div className="mb-6 flex items-start gap-3">
            <Skeleton className="size-10 shrink-0 rounded-lg"/>
            <div>
                <div className="flex h-8 items-center"><Skeleton className="h-6 w-44"/></div>
                <div className="flex h-5 items-center"><Skeleton className="h-3.5 w-64 max-w-full"/></div>
            </div>
        </div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <Skeleton className="h-6 w-28"/>
            <div className="flex gap-2">
                {!board && <Skeleton className="hidden h-9 w-72 rounded-lg sm:block"/>}
                <Skeleton className="h-9 w-40 rounded-lg"/>
            </div>
        </div>
        <div className="mb-5"><FilterBar filters={board ? 3 : 4}/></div>
        {board ? <Board/> : <Rows rows={8}/>}
    </Loading>
);

export const ProjectGridSkeleton = () => (
    <Loading label="Loading projects" className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {times(3, (i) => (
            <div key={i} className={cn(CARD, 'flex flex-col gap-3 p-5')}>
                <div className="flex items-center gap-3">
                    <Skeleton className="size-10 shrink-0 rounded-lg"/>
                    <Skeleton className="h-5 w-2/5"/>
                </div>
                <div className="flex h-5 items-center"><Skeleton className={cn('h-3.5', titleWidth(i))}/></div>
            </div>
        ))}
    </Loading>
);

export const CommentsSkeleton = () => (
    <Loading label="Loading comments" className="space-y-4">
        {times(2, (i) => (
            <div key={i} className="flex gap-4">
                <Skeleton className="size-10 shrink-0 rounded-full"/>
                <div className={cn(CARD, 'flex-1 space-y-3 p-4')}>
                    <Skeleton className="h-4 w-40"/>
                    <Skeleton className={cn('h-4', titleWidth(i))}/>
                </div>
            </div>
        ))}
    </Loading>
);

export const ActivitiesSkeleton = () => (
    <Loading label="Loading activities">
        {times(4, (i) => (
            <div key={i} className="flex items-start gap-4 pb-6">
                <Skeleton className="size-8 shrink-0 rounded-full"/>
                <div className="flex-1 space-y-2 pt-1">
                    <Skeleton className={cn('h-4', titleWidth(i))}/>
                    <Skeleton className="h-3 w-24"/>
                </div>
            </div>
        ))}
    </Loading>
);

export const IssueDetailSkeleton = () => (
    <Loading label="Loading issue" className="space-y-6">
        <div className="flex h-9 items-center"><Skeleton className="h-5 w-32"/></div>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
            <div className={cn(CARD, 'min-w-0 flex-1 p-5 sm:p-6')}>
                <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1 space-y-3">
                        <div className="flex h-8 items-center"><Skeleton className="h-6 w-3/5"/></div>
                        <div className="flex gap-1.5">
                            <Skeleton className="h-[22px] w-16"/>
                            <Skeleton className="h-[22px] w-16"/>
                            <Skeleton className="h-[22px] w-20"/>
                        </div>
                        <div className="flex items-center gap-2">
                            <Skeleton className="size-5 rounded-full"/>
                            <Skeleton className="h-3.5 w-40"/>
                        </div>
                    </div>
                    <Skeleton className="h-12 w-11 shrink-0 rounded-lg"/>
                </div>
                <div className="mt-5 space-y-3 border-t border-border pt-5">
                    <Skeleton className="h-4 w-full"/>
                    <Skeleton className="h-4 w-11/12"/>
                    <Skeleton className="h-4 w-2/3"/>
                </div>
            </div>
        </div>
        <Skeleton className="h-9 w-56 rounded-lg"/>
    </Loading>
);

const FieldSkeleton = ({className = 'h-9'}: {className?: string}) => (
    <div className="space-y-2">
        <Skeleton className="h-3.5 w-24"/>
        <Skeleton className={cn('w-full', className)}/>
    </div>
);

export const CreateIssueSkeleton = () => (
    <Loading label="Loading form" className="container py-8">
        <div className="mx-auto max-w-2xl">
            <div className="mb-6">
                <div className="flex h-8 items-center"><Skeleton className="h-6 w-36"/></div>
                <div className="mt-1 flex h-5 items-center"><Skeleton className="h-3.5 w-60"/></div>
            </div>
            <div className="space-y-6">
                <FieldSkeleton/>
                <div className="space-y-2">
                    <Skeleton className="h-3.5 w-12"/>
                    <div className="grid gap-3 sm:grid-cols-2">
                        <Skeleton className="h-[90px] rounded-xl"/>
                        <Skeleton className="h-[90px] rounded-xl"/>
                    </div>
                </div>
                <FieldSkeleton/>
                <FieldSkeleton className="h-44"/>
                <FieldSkeleton className="h-36"/>
            </div>
        </div>
    </Loading>
);

const Stats = ({count, className}: {count: number; className: string}) => (
    <div className={cn('grid grid-cols-2 gap-3', className)}>
        {times(count, (i) => (
            <div key={i} className={cn(CARD, 'flex items-center gap-3 p-3.5')}>
                <Skeleton className="size-8 shrink-0 rounded-lg"/>
                <div className="space-y-1.5 py-0.5">
                    <Skeleton className="h-3 w-14"/>
                    <Skeleton className="h-5 w-8"/>
                </div>
            </div>
        ))}
    </div>
);

const PageHeading = ({title, description}: {title: string; description: string}) => (
    <div>
        <p className="text-2xl font-bold">{title}</p>
        <p className="text-sm text-muted-foreground">{description}</p>
    </div>
);

export const TodoSkeleton = () => (
    <Loading label="Loading tasks" className="container py-6">
        <div className="mb-6 flex items-center justify-between">
            <PageHeading title="My To-Do" description="Everything that is assigned to you"/>
            <Skeleton className="h-8 w-24"/>
        </div>
        <div className="mb-6"><Stats count={6} className="md:grid-cols-3 lg:grid-cols-6"/></div>
        <div className={cn(CARD, 'mb-14 p-4')}><FilterBar filters={5}/></div>
        <div className="mb-2 flex h-8 items-center"><Skeleton className="h-4 w-32"/></div>
        <Rows rows={5}/>
    </Loading>
);

const TableRows = ({rows}: {rows: number}) => (
    <div className={cn(CARD, 'divide-y divide-border overflow-hidden')}>
        <div className="flex h-10 items-center px-4"><Skeleton className="h-3.5 w-20"/></div>
        {times(rows, (i) => (
            <div key={i} className="flex h-[53px] items-center gap-3 px-4">
                <Skeleton className="size-8 shrink-0 rounded-full"/>
                <div className="min-w-0 flex-1"><Skeleton className={cn('h-4', titleWidth(i))}/></div>
                <Skeleton className="h-8 w-24 shrink-0"/>
            </div>
        ))}
    </div>
);

export const TableSkeleton = ({label, rows = 8}: {label: string; rows?: number}) => (
    <Loading label={label}><TableRows rows={rows}/></Loading>
);

export const CrashReportsSkeleton = () => (
    <Loading label="Loading crash reports" className="container space-y-6 py-6">
        <div className="flex items-start justify-between gap-4">
            <PageHeading title="Crash reports" description="Crashes sent by your game"/>
            <Skeleton className="h-9 w-24"/>
        </div>
        <Stats count={4} className="md:grid-cols-4"/>
        <div className={cn(CARD, 'p-4')}><FilterBar filters={3}/></div>
        <TableRows rows={6}/>
    </Loading>
);

export const DialogSkeleton = ({label, rows = 4}: {label: string; rows?: number}) => (
    <Loading label={label} className="space-y-5 p-1">
        {times(rows, (i) => (
            <div key={i} className="space-y-2">
                <Skeleton className={cn('h-4', titleWidth(i))}/>
                <Skeleton className="h-10 w-full"/>
            </div>
        ))}
    </Loading>
);

const FormCard = ({fields}: {fields: number}) => (
    <div className={cn(CARD, 'space-y-6 p-6')}>
        <div className="space-y-2">
            <Skeleton className="h-4 w-40"/>
            <Skeleton className="h-3.5 w-64 max-w-full"/>
        </div>
        {times(fields, (i) => <FieldSkeleton key={i}/>)}
    </div>
);

const ADMIN_CONTENT: Record<AdminSection, ReactNode> = {
    users: <TableRows rows={8}/>,
    projects: (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {times(3, (i) => (
                <div key={i} className={cn(CARD, 'space-y-4 p-6')}>
                    <div className="flex items-center gap-3">
                        <Skeleton className="size-10 shrink-0 rounded-lg"/>
                        <Skeleton className="h-5 w-1/2"/>
                    </div>
                    <Skeleton className={cn('h-4', titleWidth(i))}/>
                    <div className="pt-4"><Skeleton className="h-4 w-32"/></div>
                </div>
            ))}
        </div>
    ),
    branding: <div className="space-y-6"><FormCard fields={3}/><FormCard fields={3}/></div>,
    smtp: <FormCard fields={5}/>,
    oauth: <div className="grid gap-6"><FormCard fields={2}/><FormCard fields={2}/></div>,
};

export const AdminSectionSkeleton = ({section}: {section: AdminSection}) => (
    <AdminPage {...ADMIN_SECTIONS[section]}>
        <Loading label={`Loading ${ADMIN_SECTIONS[section].label}`}>{ADMIN_CONTENT[section]}</Loading>
    </AdminPage>
);

export const AdminSkeleton = ({section}: {section: AdminSection}) => (
    <Loading label="Loading admin settings" className="container flex flex-col gap-6 py-6 md:flex-row md:gap-10">
        <div className="flex shrink-0 gap-1 overflow-hidden md:w-48 md:flex-col">
            {times(5, (i) => <Skeleton key={i} className="h-9 w-24 shrink-0 rounded-lg md:w-full"/>)}
        </div>
        <div className="min-w-0 flex-1 space-y-6">
            <div className="space-y-2">
                <Skeleton className="h-7 w-32"/>
                <Skeleton className="h-4 w-72 max-w-full"/>
            </div>
            {ADMIN_CONTENT[section]}
        </div>
    </Loading>
);
