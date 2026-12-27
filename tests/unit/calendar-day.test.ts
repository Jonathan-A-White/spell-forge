// A day with no time ("2026-12-26": a test date) is that day at LOCAL midnight, in every zone (mw-r3lxnc9.85).
// Run under more than one zone: TZ=America/New_York, TZ=UTC, TZ=Asia/Tokyo.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { dayToDate, dateToDay, localMidnightOfUtcDay, daysBetween, dayOf } from '../../src/core/calendar-day';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('a calendar day', () => {
  it('goes to a Date at local midnight and back to the same day', () => {
    const at = dayToDate('2026-12-26')!;
    expect([at.getFullYear(), at.getMonth(), at.getDate(), at.getHours(), at.getMinutes()]).toEqual([2026, 11, 26, 0, 0]);
    expect(dateToDay(at)).toBe('2026-12-26');
  });

  it('is the same day back for every day of a year, over the changes of the clocks too', () => {
    for (let i = 0; i < 365; i++) {
      const day = new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10);
      const at = dayToDate(day)!;
      expect(dateToDay(at)).toBe(day);
      expect(at.getHours()).toBe(0);
    }
  });

  it.each(['2026-02-31', '2026-13-01', '2026-00-10', '2025-02-29', 'next Friday', '2026-12-26T00:00:00Z', ''])('%s is no day', (text) => {
    expect(dayToDate(text)).toBeNull();
  });

  it('writes no day for a Date that is none', () => {
    expect(dateToDay(new Date('nonsense'))).toBe('');
  });

  // The gate runs in UTC, where midnight UTC is local midnight: this case sets a zone, so that the gate sees the fault too.
  it('is local midnight in New York, and midnight UTC is moved to it', () => {
    vi.stubEnv('TZ', 'America/New_York');
    expect(dayToDate('2026-12-26')!.toISOString()).toBe('2026-12-26T05:00:00.000Z');
    expect(localMidnightOfUtcDay(new Date('2026-12-26T00:00:00Z')).toISOString()).toBe('2026-12-26T05:00:00.000Z');
  });

  it('leaves a moment that is not exactly midnight UTC as it is', () => {
    for (const moment of ['2026-12-20T18:31:07Z', '2026-12-26T00:00:00.001Z', '2026-12-26T05:00:00Z']) {
      expect(localMidnightOfUtcDay(new Date(moment)).toISOString()).toBe(new Date(moment).toISOString());
    }
    expect(Number.isNaN(localMidnightOfUtcDay(new Date('nonsense')).getTime())).toBe(true);
  });
});

describe('the days between two days', () => {
  it('counts the local days, whatever the hours', () => {
    expect(daysBetween(new Date(2026, 10, 3, 0, 0), new Date(2026, 10, 3, 23, 59))).toBe(0);
    expect(daysBetween(new Date(2026, 10, 3, 23, 59), new Date(2026, 10, 4, 0, 0))).toBe(1);
    expect(daysBetween(new Date(2026, 10, 10, 9), new Date(2026, 10, 3, 21))).toBe(-7);
    expect(daysBetween(new Date(2026, 11, 31), new Date(2027, 0, 1))).toBe(1);
  });

  // New York's clocks: forward on March 8, 2026, back on November 1.
  it('counts 7 across either change of the clocks', () => {
    vi.stubEnv('TZ', 'America/New_York');
    expect(daysBetween(new Date(2026, 9, 31, 0, 30), new Date(2026, 10, 7))).toBe(7);
    expect(daysBetween(new Date(2026, 2, 7, 0, 30), new Date(2026, 2, 14))).toBe(7);
  });
});

describe('the day of a moment, as read on screen', () => {
  it.each(['America/New_York', 'UTC', 'Asia/Tokyo'])('is the local day in %s, late and early', (zone) => {
    vi.stubEnv('TZ', zone);
    expect(dayOf(new Date(2026, 10, 3, 21).getTime())).toBe('November 3, 2026');
    expect(dayOf(new Date(2026, 10, 3, 0, 30).getTime())).toBe('November 3, 2026');
  });
});
