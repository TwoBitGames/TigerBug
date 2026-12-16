import {useRef} from 'react';
import {Loader2, Paperclip} from 'lucide-react';
import {Button} from '../ui/button';
import {TextEditorWithPreview} from '../TextEditorWithPreview';
import {PendingFiles} from './PendingFiles';
import {describeInvalidFiles, validateFiles} from './fileUtils';

interface CommentFormProps {
    newComment: string;
    setNewComment: (value: string) => void;
    commentAttachments: File[];
    setCommentAttachments: React.Dispatch<React.SetStateAction<File[]>>;
    onSubmit: () => void;
    isSubmitting: boolean;
    onAlert: (message: string) => Promise<void>;
}

export const CommentForm = ({
                                newComment,
                                setNewComment,
                                commentAttachments,
                                setCommentAttachments,
                                onSubmit,
                                isSubmitting,
                                onAlert
                            }: CommentFormProps) => {
    const fileInput = useRef<HTMLInputElement>(null);

    const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const {valid, invalid} = validateFiles(Array.from(event.target.files || []));
        event.target.value = '';
        setCommentAttachments((prev) => [...prev, ...valid]);
        if (invalid.length > 0) await onAlert(describeInvalidFiles(invalid));
    };

    return (
        <div className="space-y-3">
            <TextEditorWithPreview
                value={newComment}
                onChange={setNewComment}
                placeholder="Write a comment..."
                rows={3}
            />

            <PendingFiles
                files={commentAttachments}
                onRemove={(index) => setCommentAttachments((prev) => prev.filter((_, i) => i !== index))}
            />

            <div className="flex items-center justify-between">
                <input
                    ref={fileInput}
                    type="file"
                    multiple
                    onChange={handleFileUpload}
                    className="hidden"
                    accept="image/*,.pdf,.doc,.docx,.txt,.log,.zip"
                />
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => fileInput.current?.click()}
                    className="text-muted-foreground"
                >
                    <Paperclip/>
                    Attach files
                </Button>
                <Button onClick={onSubmit} disabled={!newComment.trim() || isSubmitting} size="sm">
                    {isSubmitting && <Loader2 className="animate-spin"/>}
                    Add Comment
                </Button>
            </div>
        </div>
    );
};
