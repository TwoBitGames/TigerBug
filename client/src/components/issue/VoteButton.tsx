import {ArrowBigUp} from 'lucide-react';
import {AnimatePresence} from 'motion/react';
import * as m from 'motion/react-m';
import {cn} from '@/lib/utils';

interface VoteButtonProps {
    count: number;
    voted: boolean;
    onToggle: () => void;
    orientation?: 'vertical' | 'horizontal';
    className?: string;
}

const COUNT_VARIANTS = {
    enter: (voted: boolean) => ({y: voted ? 14 : -14, opacity: 0}),
    center: {y: 0, opacity: 1},
    exit: (voted: boolean) => ({y: voted ? -14 : 14, opacity: 0}),
};

export const VoteButton = ({count, voted, onToggle, orientation = 'vertical', className}: VoteButtonProps) => (
    <m.button
        type="button"
        data-testid="vote-button"
        aria-pressed={voted}
        aria-label={`${voted ? 'Remove vote' : 'Vote'}, ${count} ${count === 1 ? 'vote' : 'votes'}`}
        title={voted ? 'Remove your vote' : 'Vote for this issue'}
        whileTap={{scale: 0.92}}
        onClick={(event) => {
            event.stopPropagation();
            onToggle();
        }}
        className={cn(
            'relative z-10 flex shrink-0 cursor-pointer items-center justify-center rounded-lg border text-xs font-semibold tabular-nums outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
            orientation === 'vertical' ? 'h-12 w-11 flex-col' : 'h-8 gap-1 px-2.5',
            voted
                ? 'border-primary/50 bg-primary/15 text-primary hover:bg-primary/20'
                : 'border-transparent bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground',
            className
        )}
    >
        <m.span
            initial={false}
            animate={voted ? {y: [0, -6, 0], scale: [1, 1.2, 1]} : {y: 0, scale: 1}}
            transition={{duration: 0.35}}
            className="flex"
        >
            <ArrowBigUp className={cn('size-5', voted && 'fill-current')}/>
        </m.span>
        <span className="relative inline-flex h-4 min-w-4 items-center justify-center overflow-hidden">
            <AnimatePresence mode="popLayout" initial={false} custom={voted}>
                <m.span
                    key={count}
                    custom={voted}
                    variants={COUNT_VARIANTS}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{duration: 0.22}}
                >
                    {count}
                </m.span>
            </AnimatePresence>
        </span>
    </m.button>
);
