import {useState} from 'react';
import {Plus, X} from 'lucide-react';
import {AnimatePresence} from 'motion/react';
import * as m from 'motion/react-m';
import {Badge} from './badge';
import {Button} from './button';
import {Input} from './input';

interface LabelInputProps {
    id: string;
    labels: string[];
    onChange: (labels: string[]) => void;
    suggestions?: string[];
    placeholder?: string;
}

export const LabelInput = ({id, labels, onChange, suggestions = [], placeholder = 'Add label...'}: LabelInputProps) => {
    const [value, setValue] = useState('');
    const openSuggestions = suggestions.filter((label) => !labels.includes(label));

    const add = (label: string) => {
        const trimmed = label.trim();
        if (trimmed && !labels.includes(trimmed)) onChange([...labels, trimmed]);
    };

    const addTyped = () => {
        add(value);
        setValue('');
    };

    return (
        <div className="space-y-2">
            {labels.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                    <AnimatePresence initial={false} mode="popLayout">
                        {labels.map((label) => (
                            <m.span
                                key={label}
                                layout
                                initial={{opacity: 0, scale: 0.85}}
                                animate={{opacity: 1, scale: 1}}
                                exit={{opacity: 0, scale: 0.85}}
                                transition={{duration: 0.15}}
                            >
                                <Badge variant="secondary" className="h-7 pr-1 pl-2.5">
                                    {label}
                                    <button
                                        type="button"
                                        onClick={() => onChange(labels.filter((l) => l !== label))}
                                        aria-label={`Remove label ${label}`}
                                        className="cursor-pointer rounded p-1 text-muted-foreground transition-colors hover:bg-background/60 hover:text-foreground"
                                    >
                                        <X className="size-3"/>
                                    </button>
                                </Badge>
                            </m.span>
                        ))}
                    </AnimatePresence>
                </div>
            )}
            <div className="flex gap-2">
                <Input
                    id={id}
                    value={value}
                    maxLength={50}
                    placeholder={placeholder}
                    onChange={(e) => setValue(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                            e.preventDefault();
                            addTyped();
                        }
                    }}
                />
                <Button type="button" variant="outline" onClick={addTyped} disabled={!value.trim()}>Add</Button>
            </div>
            {openSuggestions.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs text-muted-foreground">Suggested:</span>
                    {openSuggestions.map((label) => (
                        <button
                            key={label}
                            type="button"
                            onClick={() => add(label)}
                            aria-label={`Add label ${label}`}
                            className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-md border border-dashed border-border px-2 text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
                        >
                            <Plus className="size-3"/>
                            {label}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};
