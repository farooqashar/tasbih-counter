import {
  calculateStreak,
  formatDateKey,
  getAllTimeHistoryCount,
  getRecentDays,
  getTodayCount,
  msUntilNextDay,
} from '../utils/date';

describe('date and streak helpers', () => {
  const today = new Date(2026, 11, 29); // 2026-12-29

  it('formats local date keys as YYYY-MM-DD', () => {
    expect(formatDateKey(today)).toBe('2026-12-29');
  });

  it('calculates active streak ending today', () => {
    const history = {
      '2026-12-27': 33,
      '2026-12-28': 66,
      '2026-12-29': 10,
    };
    expect(calculateStreak(history, today)).toBe(3);
    expect(getTodayCount(history, today)).toBe(10);
    expect(getAllTimeHistoryCount(history)).toBe(109);
  });

  it('keeps streak alive when yesterday had counts and today has 0 so far', () => {
    const history = {
      '2026-12-27': 33,
      '2026-12-28': 33,
    };
    expect(calculateStreak(history, today)).toBe(2);
  });

  it('returns 0 streak when neither today nor yesterday has counts', () => {
    const history = {
      '2026-12-26': 99,
    };
    expect(calculateStreak(history, today)).toBe(0);
  });

  it('measures the time left until the next local midnight', () => {
    expect(msUntilNextDay(new Date(2026, 11, 31, 23, 59))).toBe(60_000);
    expect(msUntilNextDay(new Date(2026, 11, 29))).toBe(24 * 60 * 60 * 1000);
  });

  it('returns 7 recent days ending on today', () => {
    const days = getRecentDays({ '2026-12-29': 33 }, 7, today);
    expect(days).toHaveLength(7);
    expect(days[6]).toMatchObject({
      dateKey: '2026-12-29',
      count: 33,
      isToday: true,
    });
    expect(days[0].dateKey).toBe('2026-12-23');
  });
});
