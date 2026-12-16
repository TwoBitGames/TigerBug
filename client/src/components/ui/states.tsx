import type {ReactNode} from 'react';
import {Loader2, AlertCircle} from 'lucide-react';
import {Button} from './button';
import {Skeleton} from './skeleton';
import {FadeIn} from '../motion';

export const PageLoader = ({label = 'Loading'}: {label?: string}) => (
    <div role="status" aria-label={label} className="flex min-h-64 items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground"/>
    </div>
);

export const ListSkeleton = ({rows = 6, className = 'h-[74px]'}: {rows?: number; className?: string}) => (
    <div role="status" aria-label="Loading" className="space-y-2">
        {Array.from({length: rows}, (_, i) => <Skeleton key={i} className={`rounded-xl ${className}`}/>)}
    </div>
);

interface MessageStateProps {
    icon?: ReactNode;
    title: string;
    description?: ReactNode;
    action?: ReactNode;
}

export const EmptyState = ({icon, title, description, action}: MessageStateProps) => (
    <FadeIn className="flex flex-col items-center px-4 py-16 text-center">
        {icon && (
            <div className="mb-4 flex size-12 items-center justify-center rounded-xl bg-muted text-muted-foreground [&_svg]:size-6">
                {icon}
            </div>
        )}
        <h2 className="text-lg font-semibold">{title}</h2>
        {description && <p className="mt-1 max-w-md text-sm text-muted-foreground">{description}</p>}
        {action && <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div>}
    </FadeIn>
);

export const ErrorState = ({title, onRetry}: {title: string; onRetry: () => void}) => (
    <EmptyState
        icon={<AlertCircle/>}
        title={title}
        description="The server could not be reached or returned an error."
        action={<Button variant="outline" onClick={onRetry}>Try again</Button>}
    />
);
