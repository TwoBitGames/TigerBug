import {FileText} from 'lucide-react';
import type {CrashReport} from '@/types';
import {CRASH_STATUS} from './status';

export type StatusCounts = Partial<Record<CrashReport['status'], number>>;

export const CrashReportsStats = ({counts}: {counts: StatusCounts}) => {
    const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
    const stats = [
        {label: 'All reports', value: total, icon: FileText, className: 'bg-muted text-muted-foreground'},
        {label: 'New', value: counts.New || 0, ...CRASH_STATUS.New},
        {label: 'Under review', value: counts.Reviewing || 0, ...CRASH_STATUS.Reviewing},
        {label: 'Converted', value: counts.Converted || 0, ...CRASH_STATUS.Converted},
    ];

    return (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {stats.map(({label, value, icon: Icon, className}) => (
                <div key={label} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3.5">
                    <span className={`rounded-lg p-2 ${className}`}><Icon className="size-4"/></span>
                    <div>
                        <p className="text-xs text-muted-foreground">{label}</p>
                        <p className="text-xl font-bold leading-tight tabular-nums">{value}</p>
                    </div>
                </div>
            ))}
        </div>
    );
};
