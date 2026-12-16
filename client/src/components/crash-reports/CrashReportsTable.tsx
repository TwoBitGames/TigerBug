import {Card, CardContent} from '@/components/ui/card';
import {EmptyState} from '@/components/ui/states';
import {Pagination} from '@/components/ui/pagination';
import {Button} from '@/components/ui/button';
import {Badge} from '@/components/ui/badge';
import {Table, TableBody, TableCell, TableHead, TableHeader, TableRow} from '@/components/ui/table';
import {
    Bug,
    Eye,
    Clock,
    Trash2,
    FileText
} from 'lucide-react';
import type {CrashReport} from '@/types';

interface CrashReportsTableProps {
    crashReports: CrashReport[];
    pagination: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
        hasNext: boolean;
        hasPrev: boolean;
    };
    onViewDetails: (crash: CrashReport) => void;
    onDeleteCrashReport: (crashId: number, crashError?: string) => void;
    onPageChange: (newPage: number) => void;
    isFiltered: boolean;
}

const getStatusVariant = (status: string) => {
    switch (status) {
        case 'New':
            return 'default';
        case 'Reviewing':
            return 'secondary';
        case 'Converted':
            return 'default';
        case 'Ignored':
            return 'outline';
        default:
            return 'outline';
    }
};

const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
};

const getStatusBadge = (status: string) => (
    <Badge variant={getStatusVariant(status) as any}>
        {status}
    </Badge>
);

export const CrashReportsTable = ({
                                      crashReports,
                                      pagination,
                                      onViewDetails,
                                      onDeleteCrashReport,
                                      onPageChange,
                                      isFiltered
                                  }: CrashReportsTableProps) => {
    if (crashReports.length === 0) {
        return isFiltered
            ? <EmptyState icon={<Bug/>} title="No matching crash reports" description="Try another search term or status."/>
            : <EmptyState icon={<Bug/>} title="No crash reports" description="When your game sends a crash, it shows up here for review."/>;
    }

    return (
        <Card className="overflow-hidden py-0">
            <CardContent className="p-0">
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow className="bg-muted/50">
                                <TableHead className="w-[80px]">ID</TableHead>
                                <TableHead>Error Message</TableHead>
                                <TableHead className="w-[120px]">Status</TableHead>
                                <TableHead className="w-[100px] text-center">Frequency</TableHead>
                                <TableHead className="w-[150px]">Version</TableHead>
                                <TableHead className="w-[120px]">Source Location</TableHead>
                                <TableHead className="w-[160px]">Date</TableHead>
                                <TableHead className="w-[140px] text-center">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {crashReports.map((crash) => (
                                <TableRow key={crash.id} className="hover:bg-muted/30 transition-colors">
                                    <TableCell className="font-mono text-sm">
                                        #{crash.id}
                                    </TableCell>
                                    <TableCell className="max-w-[300px]">
                                        <div className="space-y-1">
                                            <p className="text-sm font-medium truncate">
                                                {crash.error_message || 'Unknown Error'}
                                            </p>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        {getStatusBadge(crash.status)}
                                    </TableCell>
                                    <TableCell className="text-center">
                                        <div className="flex items-center justify-center">
                                            <Badge variant="outline" className="font-mono">
                                                {crash.crash_frequency}x
                                            </Badge>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-sm">
                                        {crash.application_version || 'Unknown'}
                                    </TableCell>
                                    <TableCell className="text-sm">
                                        {crash.script_line ? (
                                            <div className="flex items-center gap-1">
                                                <FileText className="h-3 w-3 text-muted-foreground"/>
                                                <span className="font-mono">{crash.script_line}</span>
                                            </div>
                                        ) : (
                                            <span className="text-muted-foreground">Unknown</span>
                                        )}
                                    </TableCell>
                                    <TableCell className="text-sm text-muted-foreground">
                                        <div className="flex items-center gap-1">
                                            <Clock className="h-3 w-3"/>
                                            {formatDate(crash.created_at)}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-2">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => onViewDetails(crash)}
                                                className="h-8"
                                            >
                                                <Eye className="h-4 w-4"/>
                                                View
                                            </Button>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => onDeleteCrashReport(crash.id, crash.error_message)}
                                                className="h-8 text-destructive hover:text-destructive"
                                            >
                                                <Trash2 className="h-4 w-4"/>
                                                Delete
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>

                {pagination.totalPages > 1 && (
                    <Pagination
                        className="border-t border-border p-4"
                        page={pagination.page}
                        totalPages={pagination.totalPages}
                        total={pagination.total}
                        pageSize={pagination.limit}
                        itemName="reports"
                        onPageChange={onPageChange}
                    />
                )}

            </CardContent>
        </Card>
    );
};
