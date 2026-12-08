import { env } from '../config/env.js';
import { ISchedule } from '../models/Schedule.js';

export interface TimeSlot {
  startTime: string;
  endTime: string;
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function minutesToTime(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Returns current date ("YYYY-MM-DD") and time ("HH:mm") in the configured clinic timezone.
 */
export function getNowInClinicTimezone(timeZone: string = env.CLINIC_TIMEZONE): {
  dateStr: string;
  timeStr: string;
  minutesSinceMidnight: number;
} {
  const now = new Date();
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(now);
  const map: Record<string, string> = {};
  for (const part of parts) {
    map[part.type] = part.value;
  }

  const hour = map.hour === '24' ? '00' : map.hour;
  const dateStr = `${map.year}-${map.month}-${map.day}`;
  const timeStr = `${hour}:${map.minute}`;
  return {
    dateStr,
    timeStr,
    minutesSinceMidnight: timeToMinutes(timeStr),
  };
}

/**
 * Returns day of week (0 = Sunday ... 6 = Saturday) for a YYYY-MM-DD date string.
 */
export function getDayOfWeek(dateStr: string): number {
  const [year, month, day] = dateStr.split('-').map(Number);
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  return utcDate.getUTCDay();
}

export function isPastDate(dateStr: string, timeZone: string = env.CLINIC_TIMEZONE): boolean {
  const { dateStr: today } = getNowInClinicTimezone(timeZone);
  return dateStr < today;
}

export function isPastDateTime(
  dateStr: string,
  startTime: string,
  timeZone: string = env.CLINIC_TIMEZONE
): boolean {
  const { dateStr: today, minutesSinceMidnight } = getNowInClinicTimezone(timeZone);
  if (dateStr < today) return true;
  if (dateStr > today) return false;
  return timeToMinutes(startTime) <= minutesSinceMidnight;
}

/**
 * Generates all valid slots for a schedule on a given date, excluding breaks,
 * blocked dates, non-working days, and past times (for today).
 */
export function generateScheduleSlots(
  schedule: Pick<
    ISchedule,
    'workingDays' | 'startTime' | 'endTime' | 'slotDuration' | 'breakStart' | 'breakEnd' | 'blockedDates'
  >,
  dateStr: string,
  timeZone: string = env.CLINIC_TIMEZONE
): TimeSlot[] {
  if (isPastDate(dateStr, timeZone)) {
    return [];
  }

  if (schedule.blockedDates?.includes(dateStr)) {
    return [];
  }

  const dow = getDayOfWeek(dateStr);
  if (!schedule.workingDays.includes(dow)) {
    return [];
  }

  const startMin = timeToMinutes(schedule.startTime);
  const endMin = timeToMinutes(schedule.endTime);
  const duration = schedule.slotDuration;

  if (duration <= 0 || startMin >= endMin) {
    return [];
  }

  const hasBreak = Boolean(schedule.breakStart && schedule.breakEnd);
  const breakStartMin = hasBreak && schedule.breakStart ? timeToMinutes(schedule.breakStart) : -1;
  const breakEndMin = hasBreak && schedule.breakEnd ? timeToMinutes(schedule.breakEnd) : -1;

  const { dateStr: today, minutesSinceMidnight } = getNowInClinicTimezone(timeZone);
  const isToday = dateStr === today;

  const slots: TimeSlot[] = [];
  for (let current = startMin; current + duration <= endMin; current += duration) {
    const slotEnd = current + duration;

    // Skip slots overlapping with break
    if (hasBreak && breakStartMin < breakEndMin) {
      const overlapsBreak = current < breakEndMin && slotEnd > breakStartMin;
      if (overlapsBreak) continue;
    }

    // Skip past slots for today
    if (isToday && current <= minutesSinceMidnight) {
      continue;
    }

    slots.push({
      startTime: minutesToTime(current),
      endTime: minutesToTime(slotEnd),
    });
  }

  return slots;
}

