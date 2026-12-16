import {useState, useEffect} from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogFooter
} from '@/components/ui/dialog';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from '@/components/ui/select';
import {TextEditorWithPreview} from '@/components/TextEditorWithPreview';
import {PRIORITIES} from '@/components/issue/IssueFields';
import {SegmentedControl} from '@/components/ui/segmented-control';
import {GitBranch, Bug, Globe, Lightbulb, Lock} from 'lucide-react';
import type {ConvertToIssueData, CrashReport} from '@/types';

interface ConvertToIssueDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    crashReport?: CrashReport | null;
    onConvert: (data: ConvertToIssueData) => void;
}

const VISIBILITY = [
    {value: 'public', label: 'Public', icon: <Globe/>},
    {value: 'private', label: 'Private', icon: <Lock/>},
] as const;

export const ConvertToIssueDialog = ({
                                         open,
                                         onOpenChange,
                                         crashReport,
                                         onConvert
                                     }: ConvertToIssueDialogProps) => {
    const [convertData, setConvertData] = useState<ConvertToIssueData>({
        priority: 'High',
        issue_type: 'Bug',
        is_private: false
    });

    useEffect(() => {
        if (crashReport && open) {
            const defaultTitle = `Crash Report #${crashReport.id}: ${crashReport.error_message || 'Application Crash'}`;
            const defaultDescription = generateDefaultDescription(crashReport);

            setConvertData({
                title: defaultTitle,
                description: defaultDescription,
                priority: 'High',
                issue_type: 'Bug',
                is_private: false
            });
        }
    }, [crashReport, open]);

    const generateDefaultDescription = (crash: CrashReport): string => {
        let description = `# Crash Report Analysis\n\n`;
        description += `**Crash Report ID:** ${crash.id}\n`;
        description += `**Frequency:** ${crash.crash_frequency} occurrence(s)\n`;
        description += `**First Reported:** ${new Date(crash.created_at).toLocaleDateString()}\n\n`;

        if (crash.error_message) {
            description += `## Error Message\n\`\`\`\n${crash.error_message}\n\`\`\`\n\n`;
        }

        if (crash.script_line) {
            description += `**Script:Line:** ${crash.script_line}\n\n`;
        }

        if (crash.stack_trace) {
            description += `\n## Stack Trace\n\`\`\`\n${crash.stack_trace}\n\`\`\`\n\n`;
        }

        description += `\n## Additional Information\n`;
        description += `The complete crash data has been attached to this issue for detailed analysis.\n`;
        description += `\n*Please add any additional context, steps to reproduce, or notes about this crash below.*`;

        return description;
    };

    const handleConvert = () => {
        onConvert(convertData);
        setConvertData({
            priority: 'High',
            issue_type: 'Bug',
            is_private: false
        });
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
                <DialogHeader className="flex-shrink-0">
                    <DialogTitle>Convert to issue</DialogTitle>
                    <DialogDescription>
                        Creates an issue from crash report #{crashReport?.id}. The complete crash data is attached as a file.
                    </DialogDescription>
                </DialogHeader>
                <div className="-mx-6 min-h-0 flex-1 space-y-6 overflow-y-auto px-6 py-2">
                    <div className="space-y-3">
                        <Label htmlFor="title" className="text-sm font-medium">Issue Title</Label>
                        <Input
                            id="title"
                            value={convertData.title || ''}
                            onChange={(e) => setConvertData(prev => ({...prev, title: e.target.value}))}
                            placeholder={`Crash Report #${crashReport?.id}: ${crashReport?.error_message || 'Application Crash'}`}
                        />
                    </div>
                    <div className="space-y-3">
                        <Label htmlFor="description" className="text-sm font-medium">Description</Label>
                        <TextEditorWithPreview
                            id="description"
                            value={convertData.description || ''}
                            onChange={(value) => setConvertData(prev => ({...prev, description: value}))}
                            placeholder="What happened, and what did you expect?"
                            rows={5}
                        />
                    </div>

                    <div className="space-y-3">
                        <Label className="text-sm font-medium">Visibility</Label>
                        <SegmentedControl
                            label="Visibility"
                            tone="subtle"
                            value={convertData.is_private ? 'private' : 'public'}
                            onChange={(value) => setConvertData(prev => ({...prev, is_private: value === 'private'}))}
                            options={VISIBILITY}
                            className="flex w-fit"
                        />
                        <p className="text-xs text-muted-foreground">
                            {convertData.is_private ? 'Only your team can see this issue' : 'Everyone can see this issue'}
                        </p>
                    </div>

                    <div className="grid grid-cols-2 gap-6">
                        <div className="space-y-3">
                            <Label htmlFor="priority" className="text-sm font-medium">Priority</Label>
                            <Select value={convertData.priority} onValueChange={(value) => setConvertData(prev => ({
                                ...prev,
                                priority: value as any
                            }))}>
                                <SelectTrigger className="w-full">
                                    <SelectValue/>
                                </SelectTrigger>
                                <SelectContent>
                                    {PRIORITIES.map(({value, dot}) => (
                                        <SelectItem key={value} value={value}>
                                            <span className={`size-2 rounded-full ${dot}`}/>
                                            {value}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-3">
                            <Label htmlFor="issue_type" className="text-sm font-medium">Type</Label>
                            <Select value={convertData.issue_type} onValueChange={(value) => setConvertData(prev => ({
                                ...prev,
                                issue_type: value as any
                            }))}>
                                <SelectTrigger className="w-full">
                                    <SelectValue/>
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Bug">
                                        <div className="flex items-center gap-2">
                                            <Bug/>
                                            Bug
                                        </div>
                                    </SelectItem>
                                    <SelectItem value="Feature">
                                        <div className="flex items-center gap-2">
                                            <Lightbulb/>
                                            Feature
                                        </div>
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </div>
                <DialogFooter className="flex-shrink-0">
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        Cancel
                    </Button>
                    <Button onClick={handleConvert}>
                        <GitBranch className="h-4 w-4"/>
                        Convert to Issue
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
