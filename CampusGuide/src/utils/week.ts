import type { Week, WeekAnchor } from '@/data/types';

const DAY_MS = 86_400_000;

/** Monday 00:00 in the device's local time zone. */
export function currentMonday(now: Date = new Date()): Date {
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const daysSinceMonday = (monday.getDay() + 6) % 7;
  monday.setDate(monday.getDate() - daysSinceMonday);
  return monday;
}

/** Local calendar date as YYYY-MM-DD (no UTC conversion). */
export function toDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function dayNumber(date: Date): number {
  // Compare calendar days via UTC values so DST shifts cannot change the count.
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
}

function parseDateString(value: string): Date | null {
  const parts = value.split('-').map(Number);
  if (parts.length !== 3 || parts.some((part) => !Number.isInteger(part))) {
    return null;
  }
  const [year, month, day] = parts;
  const parsed = new Date(year, month - 1, day);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }
  return parsed;
}

/**
 * The student picks A or B once; every later Monday flips the value.
 * With no anchor, the app falls back to A until the student chooses one.
 */
export function resolveCurrentWeek(anchor: WeekAnchor | null, now: Date = new Date()): Week {
  if (!anchor) {
    return 'A';
  }

  const anchorDate = parseDateString(anchor.anchorDate);
  if (!anchorDate) {
    return anchor.value;
  }

  const elapsedDays = Math.round(
    (dayNumber(currentMonday(now)) - dayNumber(anchorDate)) / DAY_MS,
  );
  const elapsedWeeks = Math.trunc(elapsedDays / 7);
  const flipCount = ((elapsedWeeks % 2) + 2) % 2;

  if (flipCount === 0) {
    return anchor.value;
  }

  return anchor.value === 'A' ? 'B' : 'A';
}
