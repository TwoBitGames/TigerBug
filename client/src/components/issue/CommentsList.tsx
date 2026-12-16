import {formatDistanceToNow} from 'date-fns';
import {MessageSquare, MoreVertical, Pencil, Trash2} from 'lucide-react';
import {Badge} from '../ui/badge';
import {Button} from '../ui/button';
import {Textarea} from '../ui/textarea';
import {EmptyState} from '../ui/states';
import {UserAvatar} from '../ui/user-avatar';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import {MarkdownRenderer} from '../MarkdownRenderer';
import {FadeIn} from '../motion';
import type {Comment, Attachment} from '@/types';
import {AttachmentItems} from './AttachmentItems';

interface CommentsListProps {
    comments: Comment[];
    editingComment: number | null;
    editCommentText: string;
    setEditingComment: (id: number | null) => void;
    setEditCommentText: (text: string) => void;
    onEditComment: (commentId: number, message: string) => void;
    onDeleteComment: (commentId: number) => void;
    onAttachmentClick: (attachment: Attachment) => void;
    onDownloadAttachment: (attachment: Attachment) => void;
}

const roleOf = (author: Comment['author']) => {
    if (author?.is_admin) return 'Admin';
    if (author?.is_project_member) return 'Manager';
    return null;
};

export const CommentsList = ({
                                 comments,
                                 editingComment,
                                 editCommentText,
                                 setEditingComment,
                                 setEditCommentText,
                                 onEditComment,
                                 onDeleteComment,
                                 onAttachmentClick,
                                 onDownloadAttachment
                             }: CommentsListProps) => {
    if (comments.length === 0) {
        return <EmptyState icon={<MessageSquare/>} title="No comments yet"/>;
    }

    const stopEditing = () => {
        setEditingComment(null);
        setEditCommentText('');
    };

    return (
        <div className="space-y-4">
            {comments.map((comment, index) => {
                const role = roleOf(comment.author);
                return (
                    <FadeIn key={comment.id} index={index} className="flex gap-3">
                        <UserAvatar user={comment.author} className="mt-1 size-8" fallbackClassName="text-xs font-medium"/>
                        <article className="min-w-0 flex-1 rounded-xl border border-border bg-card">
                            <header className="flex min-h-10 items-center gap-2 border-b border-border py-1 pl-4 pr-1.5 text-sm">
                                <span className="max-w-1/2 shrink-0 truncate font-medium">{comment.author?.username || 'Unknown'}</span>
                                {role && <Badge variant="secondary">{role}</Badge>}
                                <time
                                    dateTime={comment.created_at}
                                    title={new Date(comment.created_at).toLocaleString()}
                                    className="min-w-0 truncate text-xs text-muted-foreground"
                                >
                                    {formatDistanceToNow(new Date(comment.created_at), {addSuffix: true})}
                                </time>
                                {(comment.can_edit || comment.can_delete) && (
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                aria-label="Comment actions"
                                                className="ml-auto size-8 text-muted-foreground"
                                            >
                                                <MoreVertical/>
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                            {comment.can_edit && (
                                                <DropdownMenuItem
                                                    onClick={() => {
                                                        setEditingComment(comment.id);
                                                        setEditCommentText(comment.message);
                                                    }}
                                                >
                                                    <Pencil/>
                                                    Edit
                                                </DropdownMenuItem>
                                            )}
                                            {comment.can_delete && (
                                                <DropdownMenuItem variant="destructive" onClick={() => onDeleteComment(comment.id)}>
                                                    <Trash2/>
                                                    Delete
                                                </DropdownMenuItem>
                                            )}
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                )}
                            </header>
                            <div className="space-y-3 p-4">
                                {editingComment === comment.id ? (
                                    <>
                                        <Textarea
                                            aria-label="Edit comment"
                                            value={editCommentText}
                                            onChange={(e) => setEditCommentText(e.target.value)}
                                            rows={3}
                                        />
                                        <div className="flex gap-2">
                                            <Button
                                                size="sm"
                                                disabled={!editCommentText.trim()}
                                                onClick={() => onEditComment(comment.id, editCommentText)}
                                            >
                                                Save
                                            </Button>
                                            <Button variant="outline" size="sm" onClick={stopEditing}>Cancel</Button>
                                        </div>
                                    </>
                                ) : <MarkdownRenderer content={comment.message} className="text-sm"/>}
                                {!!comment.attachments?.length && (
                                    <AttachmentItems
                                        attachments={comment.attachments}
                                        onOpen={onAttachmentClick}
                                        onDownload={onDownloadAttachment}
                                    />
                                )}
                            </div>
                        </article>
                    </FadeIn>
                );
            })}
        </div>
    );
};
