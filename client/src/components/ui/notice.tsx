import type {ReactNode} from 'react';
import {CircleAlert, CircleCheck} from 'lucide-react';
import {cn} from '@/lib/utils';

const TONES = {
    error: {icon: CircleAlert, role: 'alert', className: 'border-destructive/30 bg-destructive/10 text-destructive'},
    success: {icon: CircleCheck, role: 'status', className: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'},
};

export const Notice = ({tone, children, className}: {tone: keyof typeof TONES; children: ReactNode; className?: string}) => {
    const {icon: Icon, role, className: toneClass} = TONES[tone];
    return (
        <div role={role} className={cn('flex items-start gap-2 rounded-lg border p-3 text-sm', toneClass, className)}>
            <Icon aria-hidden className="mt-0.5 size-4 shrink-0"/>
            <div className="min-w-0 whitespace-pre-line break-words">{children}</div>
        </div>
    );
};
