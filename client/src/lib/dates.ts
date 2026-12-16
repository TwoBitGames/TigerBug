import {format, startOfDay, differenceInCalendarDays} from 'date-fns';

export const toDateString = (date: Date): string => format(date, 'yyyy-MM-dd');

export const parseDueDate = (value: string): Date => {
    const [year, month, day] = value.slice(0, 10).split('-').map(Number);
    return new Date(year, month - 1, day);
};

export const daysUntil = (value: string): number => differenceInCalendarDays(parseDueDate(value), startOfDay(new Date()));

export const formatDueDate = (value: string): string =>
    parseDueDate(value).toLocaleDateString(undefined, {day: 'numeric', month: 'short', year: 'numeric'});
