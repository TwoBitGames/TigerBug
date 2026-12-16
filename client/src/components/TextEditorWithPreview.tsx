import {useState} from 'react';
import {Eye, Pencil} from 'lucide-react';
import {SegmentedControl} from './ui/segmented-control';
import {Textarea} from './ui/textarea';
import {MarkdownRenderer} from './MarkdownRenderer';
import {cn} from '../lib/utils';

const MODES = [
    {value: 'edit', label: 'Edit', icon: <Pencil/>},
    {value: 'preview', label: 'Preview', icon: <Eye/>},
] as const;

interface TextEditorWithPreviewProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    rows?: number;
    className?: string;
    id?: string;
    disabled?: boolean;
}

export const TextEditorWithPreview = ({
                                          value,
                                          onChange,
                                          placeholder = 'Write your content...',
                                          rows = 6,
                                          className,
                                          id,
                                          disabled = false
                                      }: TextEditorWithPreviewProps) => {
    const [activeTab, setActiveTab] = useState<'edit' | 'preview'>('edit');

    return (
        <div className={cn(
            "relative border border-border rounded-lg overflow-hidden bg-background transition-[border-color,box-shadow] focus-within:ring-[3px] focus-within:ring-ring/50 focus-within:border-ring",
            className
        )}>
            <div className="relative">
                {activeTab === 'edit' ? (
                    <Textarea
                        id={id}
                        value={value}
                        onChange={(e) => onChange(e.target.value)}
                        placeholder={placeholder}
                        rows={rows}
                        disabled={disabled}
                        className="border-0 resize-none focus:ring-0 focus:ring-offset-0 focus-visible:ring-0 focus-visible:ring-offset-0 rounded-none bg-transparent outline-none p-3 min-h-[140px]"
                    />
                ) : (
                    <div
                        className="p-3 min-h-[140px] bg-background rounded-t-lg"
                        style={{minHeight: `${rows * 1.5}em`}}
                    >
                        {value.trim() ? (
                            <MarkdownRenderer
                                content={value}
                                className="text-sm"
                            />
                        ) : (
                            <div className="text-muted-foreground text-sm">
                                Nothing to preview
                            </div>
                        )}
                    </div>
                )}
            </div>

            <div className="flex items-center justify-between border-t border-border bg-muted/20 px-3 py-1.5">
                <span className="text-xs text-muted-foreground">Markdown supported</span>
                <SegmentedControl label="Editor mode" size="sm" tone="subtle" value={activeTab} onChange={setActiveTab} options={MODES}/>
            </div>
        </div>
    );
};