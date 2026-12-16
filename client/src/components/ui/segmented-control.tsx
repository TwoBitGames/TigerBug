import {useId} from 'react';
import type {ReactNode} from 'react';
import * as m from 'motion/react-m';
import {cn} from '@/lib/utils';

interface SegmentedControlProps<T extends string> {
    label: string;
    value: T;
    onChange: (value: T) => void;
    options: ReadonlyArray<{value: T; label: string; icon?: ReactNode; count?: number}>;
    tone?: 'primary' | 'subtle';
    className?: string;
}

export function SegmentedControl<T extends string>({label, value, onChange, options, tone = 'primary', className}: SegmentedControlProps<T>) {
    const id = useId();

    return (
        <div
            role="group"
            aria-label={label}
            className={cn('inline-flex items-center rounded-lg border border-border bg-secondary/60 p-1', className)}
        >
            {options.map((option) => {
                const selected = option.value === value;
                return (
                    <button
                        key={option.value}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => onChange(option.value)}
                        className={cn(
                            'relative flex h-7 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
                            selected ? (tone === 'primary' ? 'text-primary-foreground' : 'text-foreground') : 'text-muted-foreground hover:text-foreground'
                        )}
                    >
                        {selected && (
                            <m.span
                                layoutId={id}
                                className={cn('absolute inset-0 rounded-md', tone === 'primary' ? 'bg-primary' : 'bg-background shadow-sm dark:bg-input')}
                                transition={{type: 'spring', stiffness: 500, damping: 40}}
                            />
                        )}
                        <span className="relative z-10 flex items-center gap-1.5 [&_svg]:size-3.5">
                            {option.icon}
                            {option.label}
                        </span>
                    </button>
                );
            })}
        </div>
    );
}
