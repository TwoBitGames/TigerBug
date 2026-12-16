import {ChevronLeft, ChevronRight} from 'lucide-react';
import {Button} from './button';
import {cn} from '@/lib/utils';

interface PaginationProps {
    page: number;
    totalPages: number;
    total: number;
    pageSize: number;
    itemName: string;
    onPageChange: (page: number) => void;
    className?: string;
}

const getVisiblePages = (page: number, totalPages: number): Array<number | null> => {
    const pages = [...new Set([1, page - 1, page, page + 1, totalPages])].filter((p) => p >= 1 && p <= totalPages);
    return pages.flatMap((p, i) => {
        const gap = i > 0 ? p - pages[i - 1] : 1;
        if (gap === 2) return [p - 1, p];
        return gap > 2 ? [null, p] : [p];
    });
};

export const Pagination = ({page, totalPages, total, pageSize, itemName, onPageChange, className}: PaginationProps) => {
    if (total === 0) return null;

    const from = (page - 1) * pageSize + 1;
    const to = Math.min(page * pageSize, total);

    return (
        <nav
            aria-label={`Pages of ${itemName}`}
            className={cn('flex flex-col items-center justify-between gap-3 sm:flex-row', className)}
        >
            <p className="text-sm text-muted-foreground tabular-nums">
                {from}–{to} of {total} {itemName}
            </p>
            {totalPages > 1 && (
                <div className="flex items-center gap-1">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onPageChange(page - 1)}
                        disabled={page <= 1}
                        aria-label="Previous page"
                    >
                        <ChevronLeft/>
                        <span className="hidden md:inline">Previous</span>
                    </Button>
                    {getVisiblePages(page, totalPages).map((p, i) => p === null ? (
                        <span key={`gap-${i}`} className="w-8 text-center text-sm text-muted-foreground">…</span>
                    ) : (
                        <Button
                            key={p}
                            variant={p === page ? 'default' : 'ghost'}
                            size="sm"
                            onClick={() => p !== page && onPageChange(p)}
                            aria-label={`Page ${p}`}
                            aria-current={p === page ? 'page' : undefined}
                            className="min-w-8 px-2 tabular-nums"
                        >
                            {p}
                        </Button>
                    ))}
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onPageChange(page + 1)}
                        disabled={page >= totalPages}
                        aria-label="Next page"
                    >
                        <span className="hidden md:inline">Next</span>
                        <ChevronRight/>
                    </Button>
                </div>
            )}
        </nav>
    );
};
