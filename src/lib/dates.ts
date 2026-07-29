import {
  addMinutes,
  format,
  formatISO,
  parseISO,
  startOfDay,
  endOfDay,
} from "date-fns";

export function toISO(date: Date): string {
  return formatISO(date);
}

export function fromISO(value: string): Date {
  return parseISO(value);
}

export function formatSlot(date: Date): string {
  return format(date, "EEE, MMM d · h:mm a");
}

export function formatTime(date: Date): string {
  return format(date, "h:mm a");
}

export function dayBounds(date: Date): { start: Date; end: Date } {
  return { start: startOfDay(date), end: endOfDay(date) };
}

export function slotEnd(start: Date, durationMinutes: number): Date {
  return addMinutes(start, durationMinutes);
}
