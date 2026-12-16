import {ArrowLeft, Edit2, MoreVertical, Trash2} from 'lucide-react';
import {Button} from '../ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '../ui/dropdown-menu';

interface IssueHeaderProps {
    canEdit: boolean;
    canDelete: boolean;
    backLabel: string;
    onBack: () => void;
    onEdit: () => void;
    onDelete: () => void;
}

export const IssueHeader = ({canEdit, canDelete, backLabel, onBack, onEdit, onDelete}: IssueHeaderProps) => {
    return (
        <div className="flex items-center justify-between">
            <Button
                variant="ghost"
                onClick={onBack}
                className="text-muted-foreground hover:text-foreground hover:bg-accent cursor-pointer"
            >
                <ArrowLeft className="h-4 w-4"/>
                {backLabel}
            </Button>

            <div className="flex items-center space-x-2">
                {canEdit && (
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={onEdit}
                        className="border-border text-muted-foreground hover:bg-accent cursor-pointer"
                    >
                        <Edit2 className="h-4 w-4"/>
                        Edit Issue
                    </Button>
                )}

                {canDelete && (
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button
                                variant="ghost"
                                size="sm"
                                aria-label="More actions"
                                className="text-muted-foreground hover:text-foreground cursor-pointer"
                            >
                                <MoreVertical className="h-4 w-4"/>
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="bg-popover border-border">
                            <DropdownMenuItem
                                onClick={onDelete}
                                variant="destructive"
                            >
                                <Trash2 className="h-4 w-4"/>
                                Delete Issue
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                )}
            </div>
        </div>
    );
};
