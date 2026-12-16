import {Bug, Lightbulb} from 'lucide-react';
import {Badge} from './badge';

const STYLE = {
    Bug: {icon: Bug, className: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/30'},
    Feature: {icon: Lightbulb, className: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30'},
};

export const IssueTypeBadge = ({issueType}: {issueType: keyof typeof STYLE}) => {
    const {icon: Icon, className} = STYLE[issueType] || STYLE.Bug;
    return (
        <Badge variant="outline" className={className}>
            <Icon/>
            {issueType}
        </Badge>
    );
};
