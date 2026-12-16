import {Badge} from '@/components/ui/badge';
import type {CrashReport} from '@/types';
import {CRASH_STATUS} from './status';

export const CrashStatusBadge = ({status}: {status: CrashReport['status']}) => {
    const {icon: Icon, className} = CRASH_STATUS[status];
    return (
        <Badge variant="outline" className={className}>
            <Icon/>
            {status}
        </Badge>
    );
};
