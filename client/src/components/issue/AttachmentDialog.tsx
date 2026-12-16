import {DialogSkeleton} from '../ui/skeletons';
import {Download, FileX, Trash2} from 'lucide-react';
import {useState, useEffect} from 'react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '../ui/dialog';
import {Button} from '../ui/button';
import {EmptyState} from '../ui/states';
import {attachmentsApi} from '@/services/api';
import type {Attachment} from '@/types';
import {formatFileSize, isImageFile, isTextFile} from './fileUtils';

interface AttachmentDialogProps {
    isOpen: boolean;
    onClose: () => void;
    attachment: Attachment | null;
    canEdit: boolean;
    onDownload: (attachment: Attachment) => void;
    onDelete: (attachmentId: number) => void;
}

interface TextPreview {
    content: string;
    filename: string;
    size: number;
}

export const AttachmentDialog = ({
                                     isOpen,
                                     onClose,
                                     attachment,
                                     canEdit,
                                     onDownload,
                                     onDelete
                                 }: AttachmentDialogProps) => {
    const [textPreview, setTextPreview] = useState<TextPreview | null>(null);
    const [isLoadingPreview, setIsLoadingPreview] = useState(false);
    const [previewError, setPreviewError] = useState<string | null>(null);

    useEffect(() => {
        if (attachment && isTextFile(attachment.original_filename) && isOpen) {
            loadTextPreview(attachment.id);
        } else {
            setTextPreview(null);
            setPreviewError(null);
        }
    }, [attachment, isOpen]);

    const loadTextPreview = async (attachmentId: number) => {
        setIsLoadingPreview(true);
        setPreviewError(null);
        
        try {
            setTextPreview(await attachmentsApi.getPreview(attachmentId));
        } catch (error) {
            console.error('Failed to load text preview:', error);
            setPreviewError(error instanceof Error ? error.message : 'Failed to load preview');
        } finally {
            setIsLoadingPreview(false);
        }
    };

    const renderContent = () => {
        if (!attachment) return null;

        if (isImageFile(attachment.original_filename)) {
            return (
                <div className="flex items-center justify-center rounded-lg bg-muted/50">
                    <img
                        src={attachment.url}
                        alt={attachment.original_filename}
                        className="max-w-full max-h-[70vh] object-contain rounded-lg"
                    />
                </div>
            );
        }

        if (isTextFile(attachment.original_filename)) {
            if (isLoadingPreview) {
                return (
                    <div className="p-4"><DialogSkeleton label="Loading preview"/></div>
                );
            }

            if (previewError) {
                return <EmptyState icon={<FileX/>} title="The preview could not be loaded" description={previewError}/>;
            }

            if (textPreview) {
                return (
                    <div className="w-full min-w-0">
                        <div className="bg-muted/30 rounded-lg border border-border overflow-hidden w-full">
                            <div className="bg-muted/60 px-3 py-2 border-b border-border">
                                <div className="text-xs text-muted-foreground">
                                    {formatFileSize(textPreview.size)}
                                </div>
                            </div>
                            <div className="max-h-[60vh] overflow-auto w-full">
                                <pre className="text-sm p-4 whitespace-pre-wrap font-mono leading-relaxed break-all overflow-x-auto w-full min-w-0">
                                    {textPreview.content}
                                </pre>
                            </div>
                        </div>
                    </div>
                );
            }
        }

        return <EmptyState icon={<FileX/>} title="No preview for this file type"/>;
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-h-[90vh] sm:max-w-4xl">
                <DialogHeader>
                    <DialogTitle className="truncate pr-6 leading-normal">
                        {attachment?.original_filename}
                    </DialogTitle>
                </DialogHeader>
                
                {renderContent()}
                
                <div className="flex justify-end gap-2">
                    <Button
                        variant="outline"
                        onClick={() => attachment && onDownload(attachment)}
                    >
                        <Download/>
                        Download
                    </Button>
                    {canEdit && attachment && (
                        <Button
                            variant="outline"
                            onClick={() => {
                                onDelete(attachment.id);
                                onClose();
                            }}
                            className="text-destructive hover:text-destructive"
                        >
                            <Trash2/>
                            Delete
                        </Button>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
};
