import type {Attachment} from '@/types';
import {AttachmentItems} from './AttachmentItems';

interface AttachmentsListProps {
    attachments: Attachment[];
    canEdit: boolean;
    onAttachmentClick: (attachment: Attachment) => void;
    onDownload: (attachment: Attachment) => void;
    onDelete: (attachmentId: number) => void;
}

export const AttachmentsList = ({attachments, canEdit, onAttachmentClick, onDownload, onDelete}: AttachmentsListProps) => {
    if (attachments.length === 0) return null;

    return (
        <section className="space-y-3">
            <h2 className="text-base font-semibold">
                Attachments <span className="font-normal text-muted-foreground">{attachments.length}</span>
            </h2>
            <AttachmentItems
                attachments={attachments}
                onOpen={onAttachmentClick}
                onDownload={onDownload}
                onDelete={canEdit ? onDelete : undefined}
            />
        </section>
    );
};
