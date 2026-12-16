import {useState} from 'react';
import type {ReactNode} from 'react';
import {AnimatePresence, LazyMotion, MotionConfig} from 'motion/react';
import * as m from 'motion/react-m';
import {cn} from '@/lib/utils';

const loadFeatures = () => import('@/lib/motion-features').then((module) => module.default);

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export const MotionProvider = ({children}: {children: ReactNode}) => (
    <LazyMotion features={loadFeatures} strict>
        <MotionConfig reducedMotion="user" transition={{duration: 0.2, ease: EASE_OUT}}>
            {children}
        </MotionConfig>
    </LazyMotion>
);

interface FadeInProps {
    children: ReactNode;
    className?: string;
    index?: number;
    skipInitial?: boolean;
}

export const FadeIn = ({children, className, index = 0, skipInitial = false}: FadeInProps) => (
    <m.div
        className={className}
        initial={skipInitial ? false : {opacity: 0, y: 6}}
        animate={{opacity: 1, y: 0}}
        transition={{duration: 0.22, ease: EASE_OUT, delay: Math.min(index, 10) * 0.02}}
    >
        {children}
    </m.div>
);

export const Collapse = ({open, children, className}: {open: boolean; children: ReactNode; className?: string}) => {
    const [settled, setSettled] = useState(open);

    return (
        <AnimatePresence initial={false}>
            {open && (
                <m.div
                    key="content"
                    initial={{height: 0, opacity: 0}}
                    animate={{height: 'auto', opacity: 1}}
                    exit={{height: 0, opacity: 0}}
                    onAnimationStart={() => setSettled(false)}
                    onAnimationComplete={() => setSettled(true)}
                    className={cn(!settled && 'overflow-hidden', className)}
                >
                    {children}
                </m.div>
            )}
        </AnimatePresence>
    );
};
