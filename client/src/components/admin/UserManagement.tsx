import {useCallback, useEffect, useRef, useState} from 'react';
import {Search} from 'lucide-react';
import {Badge} from '../ui/badge';
import {Button} from '../ui/button';
import {Card} from '../ui/card';
import {Input} from '../ui/input';
import {Pagination} from '../ui/pagination';
import {TableSkeleton} from '../ui/skeletons';
import {EmptyState, ErrorState} from '../ui/states';
import {ADMIN_SECTIONS} from './sections';
import {Table, TableBody, TableCell, TableHead, TableHeader, TableRow} from '../ui/table';
import {UserAvatar} from '../ui/user-avatar';
import {AdminPage} from './AdminPage';
import {adminApi} from '@/services/api';
import {useAuth} from '@/contexts/AuthContext';
import {useDialog} from '@/contexts/DialogContext';
import {useDebounce} from '@/hooks/use-debounce';
import {cn} from '@/lib/utils';
import type {User} from '@/types';

const PAGE_SIZE = 25;

export const UserManagement = () => {
    const {user: currentUser} = useAuth();
    const {confirm, toast} = useDialog();
    const [search, setSearch] = useState('');
    const debouncedSearch = useDebounce(search, 300);
    const [page, setPage] = useState(1);
    const [data, setData] = useState<Awaited<ReturnType<typeof adminApi.getUsers>> | null>(null);
    const [isFetching, setIsFetching] = useState(true);
    const [hasError, setHasError] = useState(false);
    const latestRequest = useRef(0);

    const loadUsers = useCallback(async () => {
        const request = ++latestRequest.current;
        setIsFetching(true);
        setHasError(false);
        try {
            const response = await adminApi.getUsers(page, PAGE_SIZE, debouncedSearch);
            if (request === latestRequest.current) setData(response);
        } catch (error) {
            console.error('Failed to load users:', error);
            if (request === latestRequest.current) setHasError(true);
        } finally {
            if (request === latestRequest.current) setIsFetching(false);
        }
    }, [page, debouncedSearch]);

    useEffect(() => {
        loadUsers();
    }, [loadUsers]);

    const handleRoleChange = async (user: User) => {
        const makeAdmin = !user.is_admin;
        const confirmed = await confirm(
            makeAdmin
                ? `${user.username} will be able to manage all projects, users and system settings.`
                : `${user.username} will lose access to the admin area.`,
            makeAdmin ? 'Grant admin privileges?' : 'Remove admin privileges?'
        );
        if (!confirmed) return;

        try {
            await adminApi.updateUserRole(user.id, makeAdmin);
            setData((current) => current && {
                ...current,
                users: current.users.map((u) => u.id === user.id ? {...u, is_admin: makeAdmin} : u),
            });
            toast(makeAdmin ? `${user.username} is now an admin` : `${user.username} is no longer an admin`, {variant: 'success'});
        } catch (error) {
            toast(error instanceof Error ? error.message : 'The role could not be changed', {variant: 'destructive'});
        }
    };

    return (
        <AdminPage
            {...ADMIN_SECTIONS.users}
            actions={(
                <div className="relative w-full sm:w-64">
                    <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"/>
                    <Input
                        type="search"
                        aria-label="Search users"
                        placeholder="Search name or email"
                        value={search}
                        onChange={(e) => {
                            setSearch(e.target.value);
                            setPage(1);
                        }}
                        className="pl-9"
                    />
                </div>
            )}
        >
            {hasError && !data ? <ErrorState title="Users could not be loaded" onRetry={loadUsers}/>
                : !data ? <TableSkeleton label="Loading users"/>
                : data.users.length === 0 ? <EmptyState icon={<Search/>} title="No users found" description={`Nobody matches "${debouncedSearch}".`}/>
                : (
                    <div className={cn('space-y-4 transition-opacity', isFetching && 'opacity-60')}>
                        <Card className="gap-0 overflow-hidden py-0">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="pl-4">User</TableHead>
                                        <TableHead className="hidden sm:table-cell">Role</TableHead>
                                        <TableHead className="hidden sm:table-cell">Joined</TableHead>
                                        <TableHead className="pr-4 text-right"><span className="sr-only">Actions</span></TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {data.users.map((user) => (
                                        <TableRow key={user.id}>
                                            <TableCell className="w-full max-w-0 pl-4 sm:w-1/2">
                                                <div className="flex items-center gap-3">
                                                    <UserAvatar user={user} className="size-8" fallbackClassName="text-xs"/>
                                                    <div className="min-w-0">
                                                        <div className="truncate font-medium">
                                                            {user.username}
                                                            {user.id === currentUser?.id && <span className="ml-1.5 font-normal text-muted-foreground">(you)</span>}
                                                        </div>
                                                        <div className="truncate text-xs text-muted-foreground">{user.email}</div>
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell className="hidden sm:table-cell">
                                                <Badge variant={user.is_admin ? 'default' : 'secondary'}>{user.is_admin ? 'Admin' : 'User'}</Badge>
                                            </TableCell>
                                            <TableCell className="hidden text-muted-foreground sm:table-cell">
                                                {user.created_at ? new Date(user.created_at).toLocaleDateString() : '–'}
                                            </TableCell>
                                            <TableCell className="pr-4 text-right">
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => handleRoleChange(user)}
                                                    disabled={user.id === currentUser?.id}
                                                    title={user.id === currentUser?.id ? 'You cannot change your own role' : undefined}
                                                    className={cn(user.is_admin && 'text-destructive hover:text-destructive')}
                                                >
                                                    {user.is_admin ? 'Remove admin' : 'Make admin'}
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </Card>
                        <Pagination
                            page={data.pagination.page}
                            totalPages={data.pagination.totalPages}
                            total={data.pagination.total}
                            pageSize={PAGE_SIZE}
                            itemName="users"
                            onPageChange={setPage}
                        />
                    </div>
                )}
        </AdminPage>
    );
};
