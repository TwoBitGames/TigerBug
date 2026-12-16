import {useCallback, useEffect, useState} from 'react';
import {Activity, FileQuestion, MessageSquare} from 'lucide-react';
import {useAuth} from '../contexts/AuthContext';
import {useDialog} from '../contexts/DialogContext';
import {useProjects} from '../contexts/ProjectsContext';
import {useDocumentTitle} from '../hooks/use-document-title';
import {useVote} from '../hooks/use-vote';
import {RequestError} from '../lib/request';
import {postsApi, commentsApi, attachmentsApi, projectsApi} from '../services/api';
import type {Post, Comment, UpdatePostData, Attachment, User} from '../types';

import {IssueHeader} from './issue/IssueHeader';
import {IssueCard} from './issue/IssueCard';
import {IssueMetadata} from './issue/IssueMetadata';
import {AttachmentsList} from './issue/AttachmentsList';
import {AttachmentDialog} from './issue/AttachmentDialog';
import {CommentsList} from './issue/CommentsList';
import {CommentForm} from './issue/CommentForm';
import {ActivitiesList} from './issue/ActivitiesList';
import {EditIssueSheet} from './issue/EditIssueSheet';
import {SubIssues} from './issue/SubIssues';
import {isImageFile, isTextFile} from './issue/fileUtils';
import {Button} from './ui/button';
import {CommentsSkeleton, IssueDetailSkeleton} from './ui/skeletons';
import {EmptyState, ErrorState} from './ui/states';
import {Tabs, TabsContent, TabsList, TabsTrigger} from './ui/tabs';

interface IssueDetailProps {
    issueId: number;
    projectId: number;
    backLabel: string;
    onBack: () => void;
    onDeleted: () => void;
    onNavigateToIssue: (issueId: number) => void;
    onCreateSubIssue: (parentIssueId: number) => void;
}

const messageOf = (error: unknown, fallback: string) => error instanceof Error ? error.message : fallback;

export const IssueDetail = ({
                                issueId,
                                projectId,
                                backLabel,
                                onBack,
                                onDeleted,
                                onNavigateToIssue,
                                onCreateSubIssue,
                            }: IssueDetailProps) => {
    const {isAuthenticated, sessionId, setLoginOpen} = useAuth();
    const {confirm, alert, toast} = useDialog();
    const {projects} = useProjects();

    const [issue, setIssue] = useState<Post | null>(null);
    const [loadError, setLoadError] = useState<'missing' | 'failed' | null>(null);
    const [comments, setComments] = useState<Comment[] | null>(null);
    const [commentsFailed, setCommentsFailed] = useState(false);
    const [projectMembers, setProjectMembers] = useState<User[]>([]);
    const [revision, setRevision] = useState(0);

    const [isEditSheetOpen, setIsEditSheetOpen] = useState(false);
    const [newComment, setNewComment] = useState('');
    const [commentAttachments, setCommentAttachments] = useState<File[]>([]);
    const [isSubmittingComment, setIsSubmittingComment] = useState(false);
    const [editingComment, setEditingComment] = useState<number | null>(null);
    const [editCommentText, setEditCommentText] = useState('');

    const [selectedAttachment, setSelectedAttachment] = useState<Attachment | null>(null);
    const [isAttachmentDialogOpen, setIsAttachmentDialogOpen] = useState(false);

    const attachments = issue?.attachments || [];
    const canEdit = Boolean(issue?.can_edit);
    const canDelete = Boolean(issue?.can_delete);
    useDocumentTitle(issue?.title);

    const loadIssue = useCallback(async () => {
        try {
            setIssue(await postsApi.getById(projectId, issueId));
            setLoadError(null);
        } catch (error) {
            const isMissing = error instanceof RequestError && [403, 404].includes(error.status);
            if (isMissing) setIssue(null);
            setLoadError(isMissing ? 'missing' : 'failed');
        }
    }, [projectId, issueId]);

    const loadComments = useCallback(async () => {
        setCommentsFailed(false);
        try {
            setComments(await commentsApi.getAll(projectId, issueId));
        } catch (error) {
            console.error('Failed to load comments:', error);
            setCommentsFailed(true);
        }
    }, [projectId, issueId]);

    useEffect(() => {
        loadIssue();
        loadComments();
    }, [loadIssue, loadComments, sessionId]);

    const canEditManagerFields = Boolean(issue?.can_edit_manager_fields);
    useEffect(() => {
        if (!canEditManagerFields) return;
        projectsApi.getMembers(projectId).then(setProjectMembers).catch((error) => {
            console.error('Failed to load project members:', error);
        });
    }, [projectId, canEditManagerFields]);

    const handleSaveIssue = async (data: UpdatePostData) => {
        await postsApi.update(projectId, issueId, data);
        await loadIssue();
        setRevision((r) => r + 1);
        setIsEditSheetOpen(false);
        toast('Changes saved', {variant: 'success', duration: 2500});
    };

    const handleDeleteIssue = async () => {
        if (!await confirm('The issue and its comments will be deleted. This cannot be undone.', 'Delete this issue?')) return;

        try {
            await postsApi.delete(projectId, issueId);
            toast('Issue deleted', {variant: 'success'});
            onDeleted();
        } catch (error) {
            toast(messageOf(error, 'The issue could not be deleted'), {variant: 'destructive'});
        }
    };

    const updateIssue = useCallback((_id: number, change: (post: Post) => Post) => {
        setIssue((current) => current && change(current));
    }, []);
    const vote = useVote(updateIssue);

    const handleSubmitComment = async () => {
        if (!newComment.trim() || !isAuthenticated) return;

        try {
            setIsSubmittingComment(true);
            const createdComment = await commentsApi.create(projectId, issueId, {message: newComment.trim()});

            if (commentAttachments.length > 0) {
                try {
                    await attachmentsApi.upload(commentAttachments, 'comment', createdComment.id);
                } catch (uploadError) {
                    toast(messageOf(uploadError, 'The attachments could not be uploaded'), {variant: 'destructive'});
                }
            }

            setNewComment('');
            setCommentAttachments([]);
            await loadComments();
        } catch (error) {
            toast(messageOf(error, 'The comment could not be saved'), {variant: 'destructive'});
        } finally {
            setIsSubmittingComment(false);
        }
    };

    const handleEditComment = async (commentId: number, message: string) => {
        try {
            await commentsApi.update(projectId, issueId, commentId, {message});
            setEditingComment(null);
            setEditCommentText('');
            await loadComments();
        } catch (error) {
            toast(messageOf(error, 'The comment could not be saved'), {variant: 'destructive'});
        }
    };

    const handleDeleteComment = async (commentId: number) => {
        const confirmed = await confirm('Are you sure you want to delete this comment?');
        if (!confirmed) return;

        try {
            await commentsApi.delete(projectId, issueId, commentId);
            await loadComments();
        } catch (error) {
            toast(messageOf(error, 'The comment could not be deleted'), {variant: 'destructive'});
        }
    };

    const handleDownloadAttachment = (attachment: Attachment) => attachmentsApi.download(attachment);

    const handleDeleteAttachment = async (attachmentId: number) => {
        const confirmed = await confirm('Are you sure you want to delete this attachment?');
        if (!confirmed) return;

        try {
            await attachmentsApi.delete(attachmentId);
            setIsAttachmentDialogOpen(false);
            await Promise.all([loadIssue(), loadComments()]);
        } catch (error) {
            toast(messageOf(error, 'The attachment could not be deleted'), {variant: 'destructive'});
        }
    };

    const handleAttachmentClick = (attachment: Attachment) => {
        if (isImageFile(attachment.original_filename) || isTextFile(attachment.original_filename)) {
            setSelectedAttachment(attachment);
            setIsAttachmentDialogOpen(true);
        } else {
            handleDownloadAttachment(attachment);
        }
    };

    if (!issue) {
        if (loadError === 'failed') return <ErrorState title="The issue could not be loaded" onRetry={loadIssue}/>;
        if (loadError === 'missing') {
            return (
                <EmptyState
                    icon={<FileQuestion/>}
                    title="Issue not available"
                    description={isAuthenticated
                        ? 'It was deleted or you do not have access to it.'
                        : 'It was deleted or is only visible to team members.'}
                    action={(
                        <>
                            <Button variant="outline" onClick={onBack}>{backLabel}</Button>
                            {!isAuthenticated && <Button onClick={() => setLoginOpen(true)}>Sign In</Button>}
                        </>
                    )}
                />
            );
        }
        return (
            <IssueDetailSkeleton/>
        );
    }

    const hasMetadata = Boolean(issue.assignee || issue.story_points || issue.time_estimate || issue.due_date || issue.labels?.length);

    return (
        <div className="space-y-6">
            <IssueHeader
                canEdit={canEdit}
                canDelete={canDelete}
                backLabel={backLabel}
                onBack={onBack}
                onEdit={() => setIsEditSheetOpen(true)}
                onDelete={handleDeleteIssue}
            />

            <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
                <div className="min-w-0 flex-1">
                    <IssueCard issue={issue} onToggleVote={() => vote(issue)}/>
                </div>
                {hasMetadata && (
                    <div className="lg:w-72 lg:shrink-0">
                        <IssueMetadata issue={issue}/>
                    </div>
                )}
            </div>

            <AttachmentsList
                attachments={attachments}
                canEdit={canEdit}
                onAttachmentClick={handleAttachmentClick}
                onDownload={handleDownloadAttachment}
                onDelete={handleDeleteAttachment}
            />

            {!issue.parent_issue_id && (
                <SubIssues
                    issue={issue}
                    onSubIssueClick={onNavigateToIssue}
                    onCreateSubIssue={() => onCreateSubIssue(issue.id)}
                />
            )}

            <Tabs key={isAuthenticated ? 'member' : 'visitor'} defaultValue="comments" className="space-y-4">
                <TabsList className="cursor-pointer">
                    <TabsTrigger value="comments" className="flex items-center gap-2 cursor-pointer">
                        <MessageSquare className="h-4 w-4"/>
                        Comments {comments && `(${comments.length})`}
                    </TabsTrigger>
                    {isAuthenticated && (
                        <TabsTrigger value="activities" className="flex items-center gap-2 cursor-pointer">
                            <Activity className="h-4 w-4"/>
                            Activities
                        </TabsTrigger>
                    )}
                </TabsList>

                <TabsContent value="comments" className="space-y-4">
                    {comments ? <CommentsList
                        comments={comments}
                        editingComment={editingComment}
                        editCommentText={editCommentText}
                        setEditingComment={setEditingComment}
                        setEditCommentText={setEditCommentText}
                        onEditComment={handleEditComment}
                        onDeleteComment={handleDeleteComment}
                        onAttachmentClick={handleAttachmentClick}
                        onDownloadAttachment={handleDownloadAttachment}
                    /> : commentsFailed
                        ? <ErrorState title="The comments could not be loaded" onRetry={loadComments}/>
                        : <CommentsSkeleton/>}

                    {isAuthenticated ? (
                        <CommentForm
                            newComment={newComment}
                            setNewComment={setNewComment}
                            commentAttachments={commentAttachments}
                            setCommentAttachments={setCommentAttachments}
                            onSubmit={handleSubmitComment}
                            isSubmitting={isSubmittingComment}
                            onAlert={alert}
                        />
                    ) : (
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 px-5 py-4">
                            <p className="text-sm text-muted-foreground">Sign in to join the discussion.</p>
                            <Button variant="outline" size="sm" onClick={() => setLoginOpen(true)}>Sign In</Button>
                        </div>
                    )}
                </TabsContent>

                <TabsContent value="activities">
                    <ActivitiesList
                        projectId={projectId}
                        postId={issueId}
                        key={revision}
                    />
                </TabsContent>
            </Tabs>

            <AttachmentDialog
                isOpen={isAttachmentDialogOpen}
                onClose={() => setIsAttachmentDialogOpen(false)}
                attachment={selectedAttachment}
                canEdit={canEdit}
                onDownload={handleDownloadAttachment}
                onDelete={handleDeleteAttachment}
            />

            <EditIssueSheet
                issue={issue}
                isOpen={isEditSheetOpen}
                onClose={() => setIsEditSheetOpen(false)}
                onSave={handleSaveIssue}
                projectMembers={projectMembers}
                suggestedLabels={projects.find((p) => p.id === projectId)?.suggested_labels}
            />
        </div>
    );
};
