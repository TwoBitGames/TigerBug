import {useEffect, useState} from 'react';
import {X} from 'lucide-react';
import {Button} from '../ui/button';
import {FileIcon} from './FileIcon';
import {formatFileSize} from './fileUtils';

const Preview = ({file}: {file: File}) => {
    const [url, setUrl] = useState<string | null>(null);

    useEffect(() => {
        if (!file.type.startsWith('image/')) return;
        const objectUrl = URL.createObjectURL(file);
        setUrl(objectUrl);
        return () => URL.revokeObjectURL(objectUrl);
    }, [file]);

    return url
        ? <img src={url} alt="" className="size-9 shrink-0 rounded-md object-cover"/>
        : <FileIcon filename={file.name}/>;
};

export const PendingFiles = ({files, onRemove}: {files: File[]; onRemove: (index: number) => void}) => {
    if (files.length === 0) return null;

    return (
        <ul className="grid gap-2 sm:grid-cols-2">
            {files.map((file, index) => (
                <li key={`${file.name}-${file.lastModified}-${index}`} className="flex items-center gap-2.5 rounded-lg border border-border bg-card p-1.5">
                    <Preview file={file}/>
                    <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm" title={file.name}>{file.name}</span>
                        <span className="block text-xs text-muted-foreground">{formatFileSize(file.size)}</span>
                    </span>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove ${file.name}`}
                        onClick={() => onRemove(index)}
                        className="size-8 text-muted-foreground"
                    >
                        <X/>
                    </Button>
                </li>
            ))}
        </ul>
    );
};
