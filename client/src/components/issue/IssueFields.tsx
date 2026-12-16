import type {ReactNode} from 'react';
import {Lock, Unlock} from 'lucide-react';
import {DatePicker} from '../ui/date-picker';
import {Input} from '../ui/input';
import {Label} from '../ui/label';
import {LabelInput} from '../ui/label-input';
import {SegmentedControl} from '../ui/segmented-control';
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from '../ui/select';
import {UserAvatar} from '../ui/user-avatar';
import {parseDueDate, toDateString} from '@/lib/dates';
import type {Post, User} from '@/types';

export interface ManagerValues {
    priority: Post['priority'];
    isPrivate: boolean;
    assigneeId: string;
    storyPoints: string;
    timeEstimate: string;
    dueDate: Date | undefined;
    labels: string[];
}

export const UNASSIGNED = 'unassigned';

export const toManagerValues = (issue?: Partial<Post> | null): ManagerValues => ({
    priority: issue?.priority || 'Medium',
    isPrivate: issue?.is_private || false,
    assigneeId: issue?.assignee_id?.toString() || UNASSIGNED,
    storyPoints: issue?.story_points?.toString() || '',
    timeEstimate: issue?.time_estimate?.toString() || '',
    dueDate: issue?.due_date ? parseDueDate(issue.due_date) : undefined,
    labels: issue?.labels || [],
});

export const toManagerPayload = (values: ManagerValues) => ({
    priority: values.priority,
    is_private: values.isPrivate,
    assignee_id: values.assigneeId === UNASSIGNED ? null : parseInt(values.assigneeId),
    story_points: values.storyPoints ? parseInt(values.storyPoints) : null,
    time_estimate: values.timeEstimate ? parseInt(values.timeEstimate) : null,
    due_date: values.dueDate ? toDateString(values.dueDate) : null,
    labels: values.labels,
});

export const Field = ({label, htmlFor, children, hint, error}: {
    label: string;
    htmlFor: string;
    children: ReactNode;
    hint?: string;
    error?: string;
}) => (
    <div className="min-w-0 space-y-2">
        <Label htmlFor={htmlFor}>{label}</Label>
        {children}
        {error ? <p role="alert" className="text-xs text-destructive">{error}</p>
            : hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
);

export const PRIORITIES: Array<{value: Post['priority']; dot: string}> = [
    {value: 'Low', dot: 'bg-green-500'},
    {value: 'Medium', dot: 'bg-yellow-500'},
    {value: 'High', dot: 'bg-orange-500'},
    {value: 'Critical', dot: 'bg-red-500'},
];

interface ManagerFieldsProps {
    idPrefix: string;
    values: ManagerValues;
    onChange: (changes: Partial<ManagerValues>) => void;
    members: User[];
    suggestedLabels?: string[] | null;
}

export const ManagerFields = ({idPrefix, values, onChange, members, suggestedLabels}: ManagerFieldsProps) => (
    <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Priority" htmlFor={`${idPrefix}-priority`}>
                <Select value={values.priority} onValueChange={(priority) => onChange({priority: priority as Post['priority']})}>
                    <SelectTrigger id={`${idPrefix}-priority`} className="w-full"><SelectValue/></SelectTrigger>
                    <SelectContent>
                        {PRIORITIES.map(({value, dot}) => (
                            <SelectItem key={value} value={value}>
                                <span className={`size-2 rounded-full ${dot}`}/>
                                {value}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </Field>
            <Field label="Assignee" htmlFor={`${idPrefix}-assignee`}>
                <Select value={values.assigneeId} onValueChange={(assigneeId) => onChange({assigneeId})}>
                    <SelectTrigger id={`${idPrefix}-assignee`} className="w-full"><SelectValue/></SelectTrigger>
                    <SelectContent>
                        <SelectItem value={UNASSIGNED}>Unassigned</SelectItem>
                        {members.map((member) => (
                            <SelectItem key={member.id} value={String(member.id)}>
                                <UserAvatar user={member} className="size-5" fallbackClassName="text-[10px]"/>
                                {member.username}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Story Points" htmlFor={`${idPrefix}-points`}>
                <Input
                    id={`${idPrefix}-points`}
                    type="number"
                    min="1"
                    max="100"
                    placeholder="1–100"
                    value={values.storyPoints}
                    onChange={(e) => onChange({storyPoints: e.target.value})}
                />
            </Field>
            <Field label="Estimate (hours)" htmlFor={`${idPrefix}-estimate`}>
                <Input
                    id={`${idPrefix}-estimate`}
                    type="number"
                    min="0"
                    max="999"
                    placeholder="0–999"
                    value={values.timeEstimate}
                    onChange={(e) => onChange({timeEstimate: e.target.value})}
                />
            </Field>
            <Field label="Due Date" htmlFor={`${idPrefix}-due-date`}>
                <DatePicker
                    id={`${idPrefix}-due-date`}
                    date={values.dueDate}
                    onDateChange={(dueDate) => onChange({dueDate})}
                    placeholder="No date"
                />
            </Field>
        </div>

        <Field label="Labels" htmlFor={`${idPrefix}-labels`}>
            <LabelInput
                id={`${idPrefix}-labels`}
                labels={values.labels}
                onChange={(labels) => onChange({labels})}
                suggestions={suggestedLabels || []}
            />
        </Field>

        <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
                <p className="text-sm font-medium">Visibility</p>
                <p className="text-xs text-muted-foreground">
                    {values.isPrivate ? 'Only your team can see this issue' : 'Everyone can see this issue'}
                </p>
            </div>
            <SegmentedControl
                label="Visibility"
                tone="subtle"
                value={values.isPrivate ? 'private' : 'public'}
                onChange={(value) => onChange({isPrivate: value === 'private'})}
                options={[
                    {value: 'public', label: 'Public', icon: <Unlock/>},
                    {value: 'private', label: 'Private', icon: <Lock/>},
                ]}
            />
        </div>
    </div>
);
