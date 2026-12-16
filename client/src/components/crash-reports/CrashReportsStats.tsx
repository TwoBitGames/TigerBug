import {AlertTriangle, Eye, FileText, GitBranch} from 'lucide-react';
import type {CrashReport} from '@/types';

export type StatusCounts = Partial<Record<CrashReport['status'], number>>;

export const CrashReportsStats = ({counts}: {counts: StatusCounts}) => {
    const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
    const stats = [
        {label: 'All reports', value: total, icon: FileText, color: 'bg-blue-500/15 text-blue-600 dark:text-blue-400'},
        {label: 'New', value: counts.New || 0, icon: AlertTriangle, color: 'bg-red-500/15 text-red-600 dark:text-red-400'},
        {label: 'Under review', value: counts.Reviewing || 0, icon: Eye, color: 'bg-amber-500/15 text-amber-600 dark:text-amber-400'},
        {label: 'Converted', value: counts.Converted || 0, icon: GitBranch, color: 'bg-green-500/15 text-green-600 dark:text-green-400'},
    ];

    return (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {stats.map(({label, value, icon: Icon, color}) => (
                <div key={label} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3.5">
                    <span className={`rounded-lg p-2 ${color}`}><Icon className="size-4"/></span>
                    <div>
                        <p className="text-xs text-muted-foreground">{label}</p>
                        <p className="text-xl font-bold leading-tight tabular-nums">{value}</p>
                    </div>
                </div>
            ))}
        </div>
    );
};
