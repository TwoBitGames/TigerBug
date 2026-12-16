import {useState, useEffect} from 'react';
import type {ReactNode} from 'react';
import {Link} from 'react-router-dom';
import {DialogSkeleton} from '@/components/ui/skeletons';
import {Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter} from '@/components/ui/dialog';
import {Button} from '@/components/ui/button';
import {Textarea} from '@/components/ui/textarea';
import {Label} from '@/components/ui/label';
import {SegmentedControl} from '@/components/ui/segmented-control';
import {Tabs, TabsContent, TabsList, TabsTrigger} from '@/components/ui/tabs';
import {GitBranch} from 'lucide-react';
import type {CrashReport} from '@/types';
import {cn} from '@/lib/utils';
import {CrashStatusBadge} from './CrashStatusBadge';
import {CRASH_STATUS} from './status';

interface CrashReportDetailDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    crashReport: CrashReport | null;
    loading: boolean;
    onNotesChange: (notes: string) => void;
    onStatusUpdate: (status: string) => void;
    onConvertToIssue: () => void;
    updatingStatus: boolean;
}

const PREVIEW_LENGTH = 800;

const STATUS_OPTIONS = (['New', 'Reviewing'] as const).map((value) => {
    const {icon: Icon} = CRASH_STATUS[value];
    return {value, label: value, icon: <Icon/>};
});

const formatDate = (dateString: string) => new Date(dateString).toLocaleString();

const Section = ({title, children}: {title: string; children: ReactNode}) => (
    <section className="space-y-2">
        <h3 className="text-sm font-medium">{title}</h3>
        {children}
    </section>
);

const Code = ({children, className}: {children: ReactNode; className?: string}) => (
    <pre className={cn('overflow-auto whitespace-pre-wrap break-words rounded-lg border border-border bg-muted p-4 font-mono text-xs leading-relaxed', className)}>
        {children}
    </pre>
);

const Fact = ({label, children}: {label: string; children: ReactNode}) => (
    <div className="bg-card p-4">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="mt-1 break-words text-sm font-medium">{children}</dd>
    </div>
);

export const CrashReportDetailDialog = ({
                                            open,
                                            onOpenChange,
                                            crashReport,
                                            loading,
                                            onNotesChange,
                                            onStatusUpdate,
                                            onConvertToIssue,
                                            updatingStatus
                                        }: CrashReportDetailDialogProps) => {
    const [localNotes, setLocalNotes] = useState('');
    const [lastSavedNotes, setLastSavedNotes] = useState('');

    useEffect(() => {
        const notes = (open && crashReport?.notes) || '';
        setLocalNotes(notes);
        setLastSavedNotes(notes);
    }, [open, crashReport]);

    const handleNotesBlur = () => {
        if (localNotes !== lastSavedNotes) {
            onNotesChange(localNotes);
            setLastSavedNotes(localNotes);
        }
    };

    if (!crashReport && !loading) return null;

    const report = loading ? null : crashReport;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-5xl">
                <DialogHeader className="shrink-0 border-b border-border py-5 pl-6 pr-12">
                    <DialogTitle className="flex flex-wrap items-center gap-2.5 text-lg">
                        {report ? `Crash report #${report.id}` : 'Crash report'}
                        {report && <CrashStatusBadge status={report.status}/>}
                    </DialogTitle>
                    <DialogDescription className="line-clamp-2 break-words text-left">
                        {report ? report.error_message || 'No error message was sent' : 'Loading details'}
                    </DialogDescription>
                </DialogHeader>

                {report ? (
                    <Tabs defaultValue="overview" className="min-h-0 flex-1 gap-0">
                        <div className="shrink-0 px-6 pt-4">
                            <TabsList>
                                <TabsTrigger value="overview" className="cursor-pointer px-2 sm:px-3">Overview</TabsTrigger>
                                <TabsTrigger value="stacktrace" className="cursor-pointer px-2 sm:px-3">Stack Trace</TabsTrigger>
                                <TabsTrigger value="environment" className="cursor-pointer px-2 sm:px-3">Environment</TabsTrigger>
                            </TabsList>
                        </div>

                        <div className="min-h-0 flex-1 overflow-y-auto p-6">
                            <TabsContent value="overview" className="space-y-6">
                                <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border lg:grid-cols-4">
                                    <Fact label="Occurrences">{report.crash_frequency}</Fact>
                                    <Fact label="Version">{report.application_version || 'Unknown'}</Fact>
                                    <Fact label="Source location">
                                        {report.script_line ? <code>{report.script_line}</code> : 'Unknown'}
                                    </Fact>
                                    <Fact label="First reported">{formatDate(report.created_at)}</Fact>
                                </dl>

                                <div className="grid gap-6 lg:grid-cols-3">
                                    <div className="space-y-5">
                                        <Section title="Status">
                                            {report.status === 'Converted' ? (
                                                <p className="text-sm text-muted-foreground">
                                                    Converted to{' '}
                                                    {report.converted_to_issue_id ? (
                                                        <Link
                                                            to={`/projects/${report.project_id}/issues/${report.converted_to_issue_id}`}
                                                            className="font-medium text-foreground underline underline-offset-4"
                                                        >
                                                            issue #{report.converted_to_issue_id}
                                                        </Link>
                                                    ) : 'an issue'}
                                                </p>
                                            ) : (
                                                <SegmentedControl<string>
                                                    label="Status"
                                                    tone="subtle"
                                                    value={report.status}
                                                    options={STATUS_OPTIONS}
                                                    onChange={(status) => {
                                                        if (!updatingStatus && status !== report.status) onStatusUpdate(status);
                                                    }}
                                                />
                                            )}
                                        </Section>
                                        <div className="space-y-2">
                                            <Label htmlFor="notes">Notes</Label>
                                            <Textarea
                                                id="notes"
                                                value={localNotes}
                                                onChange={(e) => setLocalNotes(e.target.value)}
                                                onBlur={handleNotesBlur}
                                                placeholder="Findings, steps to reproduce..."
                                                className="min-h-32"
                                            />
                                            <p className="text-xs text-muted-foreground">Saved when you leave the field.</p>
                                        </div>
                                    </div>

                                    <div className="min-w-0 space-y-5 lg:col-span-2">
                                        {report.error_message && (
                                            <Section title="Error message">
                                                <Code className="max-h-48 text-destructive">{report.error_message}</Code>
                                            </Section>
                                        )}
                                        {report.user_story && (
                                            <Section title="What the player did">
                                                <p className="whitespace-pre-wrap break-words rounded-lg border border-border p-4 text-sm leading-relaxed">
                                                    {report.user_story}
                                                </p>
                                            </Section>
                                        )}
                                        <Section title="Crash data">
                                            <Code className="max-h-64">
                                                {report.crash_data?.slice(0, PREVIEW_LENGTH)}
                                                {report.crash_data?.length > PREVIEW_LENGTH && '...'}
                                            </Code>
                                            {report.crash_data?.length > PREVIEW_LENGTH && (
                                                <p className="text-xs text-muted-foreground">The full data is in the Stack Trace tab.</p>
                                            )}
                                        </Section>
                                    </div>
                                </div>
                            </TabsContent>

                            <TabsContent value="stacktrace" className="space-y-6">
                                {report.stack_trace && (
                                    <Section title="Stack trace"><Code className="max-h-96">{report.stack_trace}</Code></Section>
                                )}
                                <Section title="Complete crash data"><Code className="max-h-96">{report.crash_data}</Code></Section>
                            </TabsContent>

                            <TabsContent value="environment">
                                <dl className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2">
                                    <Fact label="Operating system">{report.operating_system || 'Unknown'}</Fact>
                                    <Fact label="Version">{report.application_version || 'Unknown'}</Fact>
                                    <Fact label="IP address">{report.ip_address || 'Unknown'}</Fact>
                                    <Fact label="Last updated">{formatDate(report.updated_at)}</Fact>
                                    <div className="sm:col-span-2">
                                        <Fact label="User agent">{report.user_agent || 'Unknown'}</Fact>
                                    </div>
                                </dl>
                            </TabsContent>
                        </div>
                    </Tabs>
                ) : (
                    <div className="p-6"><DialogSkeleton label="Loading crash report"/></div>
                )}

                <DialogFooter className="shrink-0 border-t border-border px-6 py-4">
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
                    {report && report.status !== 'Converted' && (
                        <Button onClick={onConvertToIssue}>
                            <GitBranch/>
                            Convert to Issue
                        </Button>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
