import {useEffect, useState} from 'react';
import {Bug, Lightbulb, Loader2, Upload, X} from 'lucide-react';
import {Button} from './ui/button';
import {Input} from './ui/input';
import {Label} from './ui/label';
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from './ui/select';
import {TextEditorWithPreview} from './TextEditorWithPreview';
import {Collapse} from './motion';
import {Field, ManagerFields, toManagerPayload, toManagerValues} from './issue/IssueFields';
import {formatFileSize, validateFiles} from './issue/fileUtils';
import {useDialog} from '../contexts/DialogContext';
import {useAuth} from '../contexts/AuthContext';
import {useProjects} from '../contexts/ProjectsContext';
import {projectsApi} from '../services/api';
import {cn} from '../lib/utils';
import type {Project, CreatePostData, User, Post} from '../types';

interface CreateIssueProps {
    projects: Project[];
    selectedProject: number;
    parentIssue?: Post | null;
    onSubmit: (projectId: number, data: CreatePostData, files: File[]) => Promise<void>;
    onCancel: () => void;
}

const ISSUE_TYPES = [
    {
        value: 'Bug' as const,
        icon: Bug,
        text: "Something isn't working as expected, like a crash, an error or odd behavior.",
        iconClass: 'bg-red-500/15 text-red-600 dark:text-red-400',
        selectedClass: 'border-red-500/60 bg-red-500/10 ring-1 ring-red-500/60',
    },
    {
        value: 'Feature' as const,
        icon: Lightbulb,
        text: 'An idea for something new, or a way to make existing things better.',
        iconClass: 'bg-blue-500/15 text-blue-600 dark:text-blue-400',
        selectedClass: 'border-blue-500/60 bg-blue-500/10 ring-1 ring-blue-500/60',
    },
];

export const CreateIssue = ({projects, selectedProject, parentIssue, onSubmit, onCancel}: CreateIssueProps) => {
    const {alert} = useDialog();
    const {user} = useAuth();
    const {memberProjectIds} = useProjects();
    const [projectId, setProjectId] = useState(String(parentIssue?.project_id ?? selectedProject));
    const [issueType, setIssueType] = useState<'Bug' | 'Feature' | null>(null);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [managerValues, setManagerValues] = useState(() => toManagerValues({priority: parentIssue?.priority}));
    const [attachments, setAttachments] = useState<File[]>([]);
    const [projectMembers, setProjectMembers] = useState<User[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isDragOver, setIsDragOver] = useState(false);
    const [showErrors, setShowErrors] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);

    const project = projects.find((p) => p.id === Number(projectId));
    const canEditManagerFields = user?.is_admin || memberProjectIds.includes(Number(projectId));

    useEffect(() => {
        if (!canEditManagerFields) return;
        projectsApi.getMembers(Number(projectId)).then(setProjectMembers).catch((error) => {
            console.error('Failed to load project members:', error);
        });
    }, [projectId, canEditManagerFields]);

    const errors = {
        type: !issueType && 'Choose a type',
        title: !title.trim() && 'Give the issue a title',
        description: !description.trim() && 'Describe what happened or what you would like to see',
    };
    const errorFor = (field: keyof typeof errors) => (showErrors && errors[field]) || undefined;

    const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(event.target.files || []);
        const {valid, invalid} = validateFiles(files);

        if (invalid.length > 0) {
            await alert(`Some files were not added:\n${invalid.map(f => `- ${f.name} (${f.size > 10 * 1024 * 1024 ? 'too large' : 'invalid type'})`).join('\n')}`);
        }

        setAttachments(prev => [...prev, ...valid]);

        event.target.value = '';
    };

    const handleDragOver = (event: React.DragEvent) => {
        event.preventDefault();
        setIsDragOver(true);
    };

    const handleDragLeave = (event: React.DragEvent) => {
        event.preventDefault();
        setIsDragOver(false);
    };

    const handleDrop = async (event: React.DragEvent) => {
        event.preventDefault();
        setIsDragOver(false);

        const files = Array.from(event.dataTransfer.files);
        const {valid, invalid} = validateFiles(files);

        if (invalid.length > 0) {
            await alert(`Some files were not added:\n${invalid.map(f => `- ${f.name} (${f.size > 10 * 1024 * 1024 ? 'too large' : 'invalid type'})`).join('\n')}`);
        }

        setAttachments(prev => [...prev, ...valid]);
    };

    const removeAttachment = (index: number) => {
        setAttachments(prev => prev.filter((_, i) => i !== index));
    };

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        if (!issueType || errors.title || errors.description) {
            setShowErrors(true);
            const firstInvalid = !issueType ? 'issue-type-Bug' : errors.title ? 'issue-title' : 'issue-description';
            document.getElementById(firstInvalid)?.focus();
            return;
        }

        setIsSubmitting(true);
        setSubmitError(null);
        try {
            const managerData = canEditManagerFields
                ? Object.fromEntries(Object.entries(toManagerPayload(managerValues)).filter(([, value]) => value !== null))
                : {};
            await onSubmit(Number(projectId), {
                title: title.trim(),
                description,
                issue_type: issueType,
                parent_issue_id: parentIssue?.id,
                ...managerData,
            }, attachments);
        } catch (error) {
            setSubmitError(error instanceof Error ? error.message : 'The issue could not be created');
            setIsSubmitting(false);
        }
    };

    return (
        <main className="mx-auto max-w-2xl">
            <div className="mb-6">
                <h1 className="text-2xl font-bold tracking-tight">
                    {parentIssue ? 'New sub-issue' : 'New issue'}
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    {parentIssue
                        ? <>Part of <span className="text-foreground">{parentIssue.title}</span> #{parentIssue.id}</>
                        : 'Report a bug or request a new feature'}
                </p>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-6">
                {projects.length > 1 && !parentIssue && (
                    <Field label="Project" htmlFor="issue-project">
                        <Select value={projectId} onValueChange={(value) => {
                            setProjectId(value);
                            setManagerValues((current) => ({...current, assigneeId: toManagerValues().assigneeId}));
                        }}>
                            <SelectTrigger id="issue-project" className="w-full"><SelectValue/></SelectTrigger>
                            <SelectContent>
                                {projects.map((p) => <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </Field>
                )}

                <div className="space-y-2">
                    <Label id="issue-type-label">Type</Label>
                    <div role="group" aria-labelledby="issue-type-label" className="grid gap-3 sm:grid-cols-2">
                        {ISSUE_TYPES.map(({value, icon: Icon, text, iconClass, selectedClass}) => (
                            <button
                                key={value}
                                id={`issue-type-${value}`}
                                type="button"
                                aria-pressed={issueType === value}
                                onClick={() => setIssueType(value)}
                                className={cn(
                                    'flex cursor-pointer items-start gap-3 rounded-xl border p-4 text-left outline-none transition-all duration-200 focus-visible:ring-2 focus-visible:ring-ring',
                                    issueType === value ? selectedClass : 'border-border bg-card hover:border-foreground/20 hover:bg-accent/40',
                                    errorFor('type') && 'border-destructive/60'
                                )}
                            >
                                <span className={cn('rounded-lg p-2', iconClass)}><Icon className="size-5"/></span>
                                <span>
                                    <span className="block text-sm font-semibold">{value}</span>
                                    <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">{text}</span>
                                </span>
                            </button>
                        ))}
                    </div>
                    {errorFor('type') && <p role="alert" className="text-xs text-destructive">{errorFor('type')}</p>}
                </div>

                <Field label="Title" htmlFor="issue-title" error={errorFor('title')}>
                    <Input
                        id="issue-title"
                        placeholder="Player falls through the moving platform in level 3"
                        value={title}
                        maxLength={255}
                        aria-invalid={!!errorFor('title')}
                        onChange={(e) => setTitle(e.target.value)}
                    />
                </Field>

                <Field label="Description" htmlFor="issue-description" error={errorFor('description')}>
                    <TextEditorWithPreview
                        id="issue-description"
                        value={description}
                        onChange={setDescription}
                        placeholder="What did you do, what happened, and what did you expect?"
                        rows={6}
                    />
                </Field>

                {canEditManagerFields && (
                    <ManagerFields
                        idPrefix="issue"
                        values={managerValues}
                        onChange={(changes) => setManagerValues((current) => ({...current, ...changes}))}
                        members={projectMembers}
                        suggestedLabels={project?.suggested_labels}
                    />
                )}

                <div className="space-y-3">
                    <Label htmlFor="file-upload">Attachments</Label>
                    <div
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                        className={`border-2 border-dashed rounded-lg p-6 text-center bg-secondary/30 hover:border-accent transition-colors backdrop-blur-sm ${
                            isDragOver ? 'border-primary bg-primary/10' : 'border-border'
                        }`}
                    >
                        <Upload className="h-8 w-8 text-muted-foreground mx-auto mb-2"/>
                        <p className="text-sm text-muted-foreground mb-2">
                            {isDragOver ? 'Drop files here' : 'Drag and drop files here, or click to browse'}
                        </p>
                        <Input type="file" multiple onChange={handleFileUpload} className="hidden" id="file-upload"/>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => document.getElementById("file-upload")?.click()}
                        >
                            Choose Files
                        </Button>
                    </div>

                    {attachments.length > 0 && (
                        <div className="space-y-2">
                            {attachments.map((file, index) => (
                                <div
                                    key={index}
                                    className="flex items-center justify-between p-3 bg-muted/50 rounded-lg border border-border"
                                >
                                    <div className="flex-1 min-w-0">
                                        <span className="text-sm truncate block">{file.name}</span>
                                        <span className="text-xs text-muted-foreground">{formatFileSize(file.size)}</span>
                                    </div>
                                    <Button
                                        type="button"
                                        aria-label={`Remove ${file.name}`}
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => removeAttachment(index)}
                                        className="text-muted-foreground ml-2"
                                    >
                                        <X className="h-4 w-4"/>
                                    </Button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <Collapse open={!!submitError}>
                    <p role="alert" className="whitespace-pre-line rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                        {submitError}
                    </p>
                </Collapse>

                <div className="flex justify-end gap-3 pt-2">
                    <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
                    <Button type="submit" disabled={isSubmitting}>
                        {isSubmitting && <Loader2 className="animate-spin"/>}
                        Create Issue
                    </Button>
                </div>
            </form>
        </main>
    );
};
