import {FolderKanban, Key, Mail, Palette, Users} from 'lucide-react';

export const ADMIN_SECTIONS = {
    users: {
        path: '/admin/users',
        label: 'Users',
        icon: Users,
        title: 'Users',
        description: 'Find accounts and decide who may administrate the system.',
    },
    projects: {
        path: '/admin/projects',
        label: 'Projects',
        icon: FolderKanban,
        title: 'Projects',
        description: 'One project per game. Select one to manage its team.',
    },
    branding: {
        path: '/admin/branding',
        label: 'Branding',
        icon: Palette,
        title: 'Branding',
        description: 'Name, logo, color and links of your bug tracker.',
    },
    smtp: {
        path: '/admin/smtp',
        label: 'Email',
        icon: Mail,
        title: 'Email',
        description: 'The mail server for verification codes, password resets and notifications.',
    },
    oauth: {
        path: '/admin/oauth',
        label: 'OAuth',
        icon: Key,
        title: 'OAuth',
        description: 'Let people sign in with their existing accounts.',
    },
} as const;

export type AdminSection = keyof typeof ADMIN_SECTIONS;

export const getAdminSection = (pathname: string): AdminSection =>
    (Object.keys(ADMIN_SECTIONS) as AdminSection[]).find((key) => pathname.startsWith(ADMIN_SECTIONS[key].path)) || 'users';
