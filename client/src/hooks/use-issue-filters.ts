import {useCallback, useMemo} from 'react';
import {useSearchParams} from 'react-router-dom';

const DEFAULTS = {
    status: 'all',
    q: '',
    priority: 'all',
    type: 'all',
    assignee: 'all',
    sort: 'created_at',
    order: 'DESC',
    page: '1',
};

export type IssueFilters = typeof DEFAULTS;

export const useIssueFilters = () => {
    const [searchParams, setSearchParams] = useSearchParams();

    const filters = useMemo(() => Object.fromEntries(
        Object.entries(DEFAULTS).map(([key, fallback]) => [key, searchParams.get(key) || fallback])
    ) as IssueFilters, [searchParams]);

    const setFilters = useCallback((changes: Partial<IssueFilters>) => {
        const isPageChange = 'page' in changes;
        setSearchParams((current) => {
            const next = new URLSearchParams(current);
            Object.entries({page: DEFAULTS.page, ...changes}).forEach(([key, value]) => {
                if (value === DEFAULTS[key as keyof IssueFilters]) next.delete(key);
                else next.set(key, value);
            });
            return next;
        }, {replace: !isPageChange, preventScrollReset: !isPageChange});
    }, [setSearchParams]);

    const clearFilters = useCallback(() => {
        setFilters({...DEFAULTS, status: filters.status});
    }, [setFilters, filters.status]);

    const hasActiveFilters = (['q', 'priority', 'type', 'assignee'] as const).some((key) => filters[key] !== DEFAULTS[key]);

    return {filters, setFilters, clearFilters, hasActiveFilters};
};
