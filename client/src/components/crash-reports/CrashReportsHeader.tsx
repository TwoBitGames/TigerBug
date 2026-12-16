import { Button } from '@/components/ui/button';
import { RefreshCw, Trash2 } from 'lucide-react';
import type { Project } from '@/types';

interface CrashReportsHeaderProps {
  onRefresh: () => void;
  onClearAll: () => void;
  crashReportsCount: number;
  project?: Project | null;
}

export const CrashReportsHeader = ({ onRefresh, onClearAll, crashReportsCount, project }: CrashReportsHeaderProps) => {
  return (
    <div className="space-y-2">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Crash reports</h1>
          <p className="text-sm text-muted-foreground">
            {project?.name ? `Crashes sent by ${project.name}` : 'Crashes sent by your game'}
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          <Button 
            variant="outline" 
            onClick={onRefresh}
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
          {crashReportsCount > 0 && project?.crash_reports_enabled && (
            <Button 
              variant="outline"
              onClick={onClearAll}
              className="text-destructive hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
              Clear All ({crashReportsCount})
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
