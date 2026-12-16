import {CheckCircle2, Circle, CircleDot} from 'lucide-react';
import {Badge} from '../ui/badge';
import {cn} from '@/lib/utils';
import type {Post} from '@/types';

type Status = Post['status'];

export const STATUSES: Status[] = ['Open', 'In Progress', 'Closed'];

const STATUS_STYLE: Record<Status, {icon: typeof Circle; text: string; badge: string}> = {
    'Open': {icon: Circle, text: 'text-sky-600 dark:text-sky-400', badge: 'border-sky-500/30 bg-sky-500/10'},
    'In Progress': {icon: CircleDot, text: 'text-amber-600 dark:text-amber-400', badge: 'border-amber-500/30 bg-amber-500/10'},
    'Closed': {icon: CheckCircle2, text: 'text-emerald-600 dark:text-emerald-400', badge: 'border-emerald-500/30 bg-emerald-500/10'},
};

export const StatusIcon = ({status, className}: {status: Status; className?: string}) => {
    const {icon: Icon, text} = STATUS_STYLE[status];
    return <Icon role="img" aria-label={status} className={cn('size-4 shrink-0', text, className)}/>;
};

export const StatusBadge = ({status}: {status: Status}) => {
    const {icon: Icon, text, badge} = STATUS_STYLE[status] || STATUS_STYLE.Open;
    return (
        <Badge variant="outline" className={cn(text, badge)}>
            <Icon/>
            {status}
        </Badge>
    );
};
