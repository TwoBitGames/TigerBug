import type {ReactNode} from 'react';

interface AdminPageProps {
    title: string;
    description: string;
    actions?: ReactNode;
    children: ReactNode;
}

export const AdminPage = ({title, description, actions, children}: AdminPageProps) => (
    <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
                <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
                <p className="text-sm text-muted-foreground">{description}</p>
            </div>
            {actions}
        </div>
        {children}
    </div>
);
