import {Suspense} from 'react';
import type {ReactNode} from 'react';
import {Link, useLocation} from 'react-router-dom';
import * as m from 'motion/react-m';
import {FadeIn} from '../motion';
import {AdminSectionSkeleton} from '../ui/skeletons';
import {ADMIN_SECTIONS, getAdminSection} from './sections';
import {cn} from '@/lib/utils';

export const AdminLayout = ({children}: {children: ReactNode}) => {
    const {pathname} = useLocation();
    const section = getAdminSection(pathname);

    return (
        <div className="container flex flex-col gap-6 py-6 md:flex-row md:gap-10">
            <nav
                aria-label="Admin settings"
                className="-mx-4 flex shrink-0 gap-1 overflow-x-auto px-4 md:sticky md:top-20 md:mx-0 md:w-48 md:flex-col md:self-start md:px-0"
            >
                {Object.values(ADMIN_SECTIONS).map(({path, label, icon: Icon}) => {
                    const isActive = path === ADMIN_SECTIONS[section].path;
                    return (
                        <Link
                            key={path}
                            to={path}
                            aria-current={isActive ? 'page' : undefined}
                            className={cn(
                                'relative flex items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
                                isActive ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
                            )}
                        >
                            {isActive && (
                                <m.span
                                    layoutId="admin-section"
                                    className="absolute inset-0 rounded-lg bg-accent"
                                    transition={{type: 'spring', stiffness: 500, damping: 40}}
                                />
                            )}
                            <Icon className={cn('relative size-4', isActive && 'text-primary')}/>
                            <span className="relative">{label}</span>
                        </Link>
                    );
                })}
            </nav>

            <div className="min-w-0 flex-1">
                <FadeIn key={section}>
                    <Suspense fallback={<AdminSectionSkeleton section={section}/>}>{children}</Suspense>
                </FadeIn>
            </div>
        </div>
    );
};
