import {useState} from 'react';
import {formatDistanceToNow} from 'date-fns';
import {Download, Trash2} from 'lucide-react';
import {Button} from '../ui/button';
import type {Attachment} from '@/types';
import {FileIcon} from './FileIcon';
import {isImageFile} from './fileUtils';

interface AttachmentItemsProps {
    attachments: Attachment[];
    onOpen: (attachment: Attachment) => void;
    onDownload: (attachment: Attachment) => void;
    onDelete?: (attachmentId: number) => void;
}

type ItemProps = Omit<AttachmentItemsProps, 'attachments'> & {attachment: Attachment};

const FileName = ({attachment}: {attachment: Attachment}) => (
    <span className="min-w-0 flex-1">
        <span className="block truncate text-sm" title={attachment.original_filename}>{attachment.original_filename}</span>
        <span className="block truncate text-xs text-muted-foreground">
            {formatDistanceToNow(new Date(attachment.uploaded_at), {addSuffix: true})}
        </span>
    </span>
);

const Actions = ({attachment, onDownload, onDelete}: Omit<ItemProps, 'onOpen'>) => (
    <span className="flex shrink-0">
        <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Download ${attachment.original_filename}`}
            onClick={() => onDownload(attachment)}
            className="size-8 text-muted-foreground"
        >
            <Download/>
        </Button>
        {onDelete && (
            <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Delete ${attachment.original_filename}`}
                onClick={() => onDelete(attachment.id)}
                className="size-8 text-muted-foreground hover:text-destructive"
            >
                <Trash2/>
            </Button>
        )}
    </span>
);

const ImageItem = ({attachment, onOpen, ...actions}: ItemProps) => {
    const [failed, setFailed] = useState(false);

    return (
        <li className="overflow-hidden rounded-lg border border-border bg-card">
            <button
                type="button"
                onClick={() => onOpen(attachment)}
                className="flex aspect-video w-full cursor-pointer items-center justify-center bg-muted outline-none transition-opacity hover:opacity-85 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
                {failed
                    ? <FileIcon filename={attachment.original_filename}/>
                    : (
                        <img
                            src={attachment.url}
                            alt={attachment.original_filename}
                            loading="lazy"
                            onError={() => setFailed(true)}
                            className="size-full object-cover"
                        />
                    )}
            </button>
            <div className="flex items-center gap-2 border-t border-border py-2 pl-3 pr-1.5">
                <FileName attachment={attachment}/>
                <Actions attachment={attachment} {...actions}/>
            </div>
        </li>
    );
};

const FileItem = ({attachment, onOpen, ...actions}: ItemProps) => (
    <li className="flex items-center gap-1 rounded-lg border border-border bg-card p-1.5 transition-colors hover:border-foreground/20">
        <button
            type="button"
            onClick={() => onOpen(attachment)}
            className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
            <FileIcon filename={attachment.original_filename}/>
            <FileName attachment={attachment}/>
        </button>
        <Actions attachment={attachment} {...actions}/>
    </li>
);

export const AttachmentItems = ({attachments, ...actions}: AttachmentItemsProps) => {
    const images = attachments.filter((attachment) => isImageFile(attachment.original_filename));
    const files = attachments.filter((attachment) => !isImageFile(attachment.original_filename));

    return (
        <div className="space-y-3">
            {images.length > 0 && (
                <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {images.map((attachment) => <ImageItem key={attachment.id} attachment={attachment} {...actions}/>)}
                </ul>
            )}
            {files.length > 0 && (
                <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {files.map((attachment) => <FileItem key={attachment.id} attachment={attachment} {...actions}/>)}
                </ul>
            )}
        </div>
    );
};
