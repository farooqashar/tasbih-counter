import type { DailyHistory } from '../types/tasbih';

export interface RecentDay {
  dateKey: string;
  label: string;
  count: number;
  isToday: boolean;
}

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function formatDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(date: Date, delta: number): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  copy.setDate(copy.getDate() + delta);
  return copy;
}

export function getTodayKey(now: Date = new Date()): string {
  return formatDateKey(now);
}

export function msUntilNextDay(now: Date = new Date()): number {
  const nextDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return nextDay.getTime() - now.getTime();
}

export function getTodayCount(
  dailyHistory: DailyHistory,
  now: Date = new Date()
): number {
  return dailyHistory[getTodayKey(now)] ?? 0;
}

export function getAllTimeHistoryCount(dailyHistory: DailyHistory): number {
  return Object.values(dailyHistory).reduce((sum, value) => sum + (value > 0 ? value : 0), 0);
}

/**
 * Consecutive days with at least 1 count.
 * If today has 0 counts so far, checks whether yesterday starts an active streak
 * so the streak stays alive until the day ends.
 */
export function calculateStreak(
  dailyHistory: DailyHistory,
  now: Date = new Date()
): number {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayKey = formatDateKey(today);
  const yesterday = addDays(today, -1);
  const yesterdayKey = formatDateKey(yesterday);

  let cursor: Date;
  if ((dailyHistory[todayKey] ?? 0) > 0) {
    cursor = today;
  } else if ((dailyHistory[yesterdayKey] ?? 0) > 0) {
    cursor = yesterday;
  } else {
    return 0;
  }

  let streak = 0;
  while (true) {
    const key = formatDateKey(cursor);
    if ((dailyHistory[key] ?? 0) > 0) {
      streak += 1;
      cursor = addDays(cursor, -1);
    } else {
      break;
    }
  }
  return streak;
}

export function getRecentDays(
  dailyHistory: DailyHistory,
  days: number = 7,
  now: Date = new Date()
): RecentDay[] {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const result: RecentDay[] = [];
  for (let offset = -(days - 1); offset <= 0; offset += 1) {
    const d = addDays(today, offset);
    const dateKey = formatDateKey(d);
    result.push({
      dateKey,
      label: WEEKDAY_LABELS[d.getDay()],
      count: dailyHistory[dateKey] ?? 0,
      isToday: offset === 0,
    });
  }
  return result;
}
