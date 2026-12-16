import {File, FileArchive, FileCode, FileImage, FileSpreadsheet, FileText} from 'lucide-react';
import {cn} from '@/lib/utils';
import {isImageFile, isTextFile} from './fileUtils';

const DOCUMENTS = ['txt', 'md', 'log', 'pdf', 'doc', 'docx'];
const ARCHIVES = ['zip', 'rar', '7z', 'gz', 'tar'];
const SHEETS = ['csv', 'xls', 'xlsx'];

const iconFor = (filename: string) => {
    const extension = filename.toLowerCase().split('.').pop() || '';
    if (isImageFile(filename)) return FileImage;
    if (DOCUMENTS.includes(extension)) return FileText;
    if (ARCHIVES.includes(extension)) return FileArchive;
    if (SHEETS.includes(extension)) return FileSpreadsheet;
    if (isTextFile(filename)) return FileCode;
    return File;
};

export const FileIcon = ({filename, className}: {filename: string; className?: string}) => {
    const Icon = iconFor(filename);
    return (
        <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground', className)}>
            <Icon aria-hidden className="size-4.5"/>
        </span>
    );
};
