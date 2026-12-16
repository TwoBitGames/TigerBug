import {Suspense} from 'react';
import type {ReactNode} from 'react';
import {Link, useLocation} from 'react-router-dom';
import {FolderKanban, Key, Mail, Palette, Users} from 'lucide-react';
import * as m from 'motion/react-m';
import {FadeIn} from '../motion';
import {PageLoader} from '../ui/states';
import {cn} from '@/lib/utils';

const SECTIONS = [
    {path: '/admin/users', label: 'Users', icon: Users},
    {path: '/admin/projects', label: 'Projects', icon: FolderKanban},
    {path: '/admin/branding', label: 'Branding', icon: Palette},
    {path: '/admin/smtp', label: 'Email', icon: Mail},
    {path: '/admin/oauth', label: 'OAuth', icon: Key},
];

export const AdminLayout = ({children}: {children: ReactNode}) => {
    const {pathname} = useLocation();
    const active = SECTIONS.find(({path}) => pathname.startsWith(path)) || SECTIONS[0];

    return (
        <div className="container flex flex-col gap-6 py-6 md:flex-row md:gap-10">
            <nav
                aria-label="Admin settings"
                className="-mx-4 flex shrink-0 gap-1 overflow-x-auto px-4 md:sticky md:top-20 md:mx-0 md:w-48 md:flex-col md:self-start md:px-0"
            >
                {SECTIONS.map(({path, label, icon: Icon}) => {
                    const isActive = path === active.path;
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
                <Suspense fallback={<PageLoader/>}>
                    <FadeIn key={active.path}>{children}</FadeIn>
                </Suspense>
            </div>
        </div>
    );
};
