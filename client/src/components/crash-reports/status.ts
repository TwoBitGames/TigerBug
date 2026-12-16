import {AlertTriangle, Eye, EyeOff, GitBranch} from 'lucide-react';
import type {LucideIcon} from 'lucide-react';
import type {CrashReport} from '@/types';

export const CRASH_STATUS: Record<CrashReport['status'], {icon: LucideIcon; className: string}> = {
    New: {icon: AlertTriangle, className: 'border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400'},
    Reviewing: {icon: Eye, className: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400'},
    Converted: {icon: GitBranch, className: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'},
    Ignored: {icon: EyeOff, className: 'border-border bg-muted text-muted-foreground'},
};
