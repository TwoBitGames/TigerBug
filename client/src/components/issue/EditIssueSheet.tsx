import {useState} from 'react';
import {Bug, Lightbulb, Loader2} from 'lucide-react';
import {Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle} from '../ui/sheet';
import {Button} from '../ui/button';
import {Input} from '../ui/input';
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from '../ui/select';
import {TextEditorWithPreview} from '../TextEditorWithPreview';
import {Field, ManagerFields, toManagerPayload, toManagerValues} from './IssueFields';
import {StatusIcon, STATUSES} from './status';
import type {Post, UpdatePostData, User} from '@/types';

interface EditIssueSheetProps {
    issue: Post;
    isOpen: boolean;
    onClose: () => void;
    onSave: (data: UpdatePostData) => Promise<void>;
    projectMembers: User[];
    suggestedLabels?: string[] | null;
}

export const EditIssueSheet = ({isOpen, onClose, ...props}: EditIssueSheetProps) => (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <SheetContent side="right" className="w-full gap-0 sm:w-[600px] sm:max-w-[600px]">
            <SheetHeader className="border-b border-border px-6 py-5">
                <SheetTitle>Edit issue</SheetTitle>
                <SheetDescription>#{props.issue.id}</SheetDescription>
            </SheetHeader>
            <EditIssueForm onClose={onClose} {...props}/>
        </SheetContent>
    </Sheet>
);

const EditIssueForm = ({issue, onClose, onSave, projectMembers, suggestedLabels}: Omit<EditIssueSheetProps, 'isOpen'>) => {
    const [title, setTitle] = useState(issue.title);
    const [description, setDescription] = useState(issue.description || '');
    const [status, setStatus] = useState(issue.status);
    const [issueType, setIssueType] = useState(issue.issue_type || 'Bug');
    const [managerValues, setManagerValues] = useState(() => toManagerValues(issue));
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        setIsSaving(true);
        setError(null);
        try {
            await onSave({
                title: title.trim(),
                description,
                ...(issue.can_change_status && {status}),
                ...(issue.can_edit_manager_fields && {issue_type: issueType, ...toManagerPayload(managerValues)}),
            });
        } catch (err) {
            setError(err instanceof Error ? err.message : 'The changes could not be saved');
            setIsSaving(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
                <Field label="Title" htmlFor="edit-title">
                    <Input id="edit-title" value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={255}/>
                </Field>

                <Field label="Description" htmlFor="edit-description">
                    <TextEditorWithPreview id="edit-description" value={description} onChange={setDescription} rows={8}/>
                </Field>

                {(issue.can_change_status || issue.can_edit_manager_fields) && (
                    <div className="grid gap-4 sm:grid-cols-2">
                        {issue.can_change_status && (
                            <Field label="Status" htmlFor="edit-status">
                                <Select value={status} onValueChange={(value) => setStatus(value as Post['status'])}>
                                    <SelectTrigger id="edit-status" className="w-full"><SelectValue/></SelectTrigger>
                                    <SelectContent>
                                        {STATUSES.map((s) => (
                                            <SelectItem key={s} value={s}><StatusIcon status={s}/>{s}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </Field>
                        )}
                        {issue.can_edit_manager_fields && (
                            <Field label="Type" htmlFor="edit-type">
                                <Select value={issueType} onValueChange={(value) => setIssueType(value as Post['issue_type'])}>
                                    <SelectTrigger id="edit-type" className="w-full"><SelectValue/></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="Bug"><Bug/>Bug</SelectItem>
                                        <SelectItem value="Feature"><Lightbulb/>Feature</SelectItem>
                                    </SelectContent>
                                </Select>
                            </Field>
                        )}
                    </div>
                )}

                {issue.can_edit_manager_fields && (
                    <ManagerFields
                        idPrefix="edit"
                        values={managerValues}
                        onChange={(changes) => setManagerValues((current) => ({...current, ...changes}))}
                        members={projectMembers}
                        suggestedLabels={suggestedLabels}
                    />
                )}
            </div>

            <SheetFooter className="flex-col gap-3 border-t border-border px-6 py-4">
                {error && <p role="alert" className="whitespace-pre-line text-sm text-destructive">{error}</p>}
                <div className="flex gap-2">
                    <Button type="button" variant="outline" onClick={onClose} className="flex-1">Cancel</Button>
                    <Button type="submit" disabled={isSaving || !title.trim()} className="flex-1">
                        {isSaving && <Loader2 className="animate-spin"/>}
                        Save changes
                    </Button>
                </div>
            </SheetFooter>
        </form>
    );
};
