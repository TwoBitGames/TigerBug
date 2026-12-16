import {ArrowDown, ArrowRight, ArrowUp, Zap} from 'lucide-react';
import {Badge} from './badge';

const STYLE = {
    Critical: {icon: Zap, className: 'bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/40'},
    High: {icon: ArrowUp, className: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/30'},
    Medium: {icon: ArrowRight, className: 'bg-yellow-500/10 text-yellow-700 dark:text-yellow-400 border-yellow-500/30'},
    Low: {icon: ArrowDown, className: 'bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/30'},
};

export const PriorityBadge = ({priority}: {priority: keyof typeof STYLE}) => {
    const {icon: Icon, className} = STYLE[priority] || STYLE.Medium;
    return (
        <Badge variant="outline" className={className}>
            <Icon/>
            {priority}
        </Badge>
    );
};
