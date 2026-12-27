import { db } from '../db';
import { daysBetween } from '../../core/calendar-day';
import { sittingDay } from '../../core/sitting-day';
import type { StreakData, DayProgress } from '../../contracts/types';

function toISODate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getMondayOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function buildWeekProgress(monday: Date, completedDates: Set<string>, sessionCountByDate: Map<string, number>): DayProgress[] {
  const week: DayProgress[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(d.getDate() + i);
    const iso = toISODate(d);
    week.push({
      date: iso,
      completed: completedDates.has(iso),
      sessionCount: sessionCountByDate.get(iso) ?? 0,
    });
  }
  return week;
}

/** Count weekdays (Mon–Fri) strictly between two dates, exclusive of both endpoints. */
function weekdaysMissedBetween(a: Date, b: Date): number {
  let count = 0;
  // Use local-time consistently to avoid UTC/local mismatch across timezones
  const current = new Date(a.getFullYear(), a.getMonth(), a.getDate());
  current.setDate(current.getDate() + 1);
  const endISO = toISODate(b);
  while (toISODate(current) < endISO) {
    const day = current.getDay(); // 0=Sun, 6=Sat (local)
    if (day !== 0 && day !== 6) {
      count++;
    }
    current.setDate(current.getDate() + 1);
  }
  return count;
}

/** The days of the unbroken run that ends on `last`, as far back as the counted days show it. */
function runEndingAt(last: string, countedDays: Iterable<string>): { length: number; first: string } {
  let first = last;
  let length = 1;
  const earlier = [...countedDays].filter((d) => d < last).sort().reverse();
  for (const day of earlier) {
    if (weekdaysMissedBetween(new Date(`${day}T00:00:00`), new Date(`${first}T00:00:00`)) > 0) break;
    first = day;
    length += 1;
  }
  return { length, first };
}

export const streakRepo = {
  /** The row as it is kept, for the backup. A screen reads `get`, which shows a broken streak as 0. */
  async getStored(profileId: string): Promise<StreakData | null> {
    return (await db.streaks.get(profileId)) ?? null;
  },

  async get(profileId: string, now: Date = new Date()): Promise<StreakData | null> {
    const streak = await db.streaks.get(profileId);
    if (!streak) return null;

    // Validate stored streak against current date — if weekdays have been
    // missed since the last session, the streak is broken. It is only shown so,
    // never stored: a sitting kept at a close and paid later may be the missed
    // day, and it goes on from the stored count.
    if (streak.currentStreak > 0 && streak.lastSessionDate) {
      const lastDate = new Date(streak.lastSessionDate);
      const gap = daysBetween(lastDate, now);
      if (gap > 0 && weekdaysMissedBetween(lastDate, now) > 0) {
        streak.currentStreak = 0;
      }
    }

    return streak;
  },

  async initialize(profileId: string): Promise<StreakData> {
    const existing = await db.streaks.get(profileId);
    if (existing) return existing;
    const streak: StreakData = {
      profileId,
      currentStreak: 0,
      longestStreak: 0,
      lastSessionDate: null,
      weeklyProgress: buildWeekProgress(getMondayOfWeek(new Date()), new Set(), new Map()),
    };
    await db.streaks.add(streak);
    return streak;
  },

  async recordSession(profileId: string, sessionDate: Date, wordsAttempted: number): Promise<StreakData> {
    let streak = await db.streaks.get(profileId);
    if (!streak) {
      streak = await this.initialize(profileId);
    }

    // A qualifying session requires at least 2 words attempted
    const qualifying = wordsAttempted >= 2;
    if (!qualifying) return streak;

    const today = toISODate(sessionDate);

    if (streak.lastSessionDate) {
      const lastDate = new Date(streak.lastSessionDate);
      const gap = daysBetween(lastDate, sessionDate);

      if (gap <= 0) {
        // Same day — no streak change, just update weekly
      } else if (weekdaysMissedBetween(lastDate, sessionDate) === 0) {
        // No weekdays missed — weekends don't break streaks
        streak.currentStreak += 1;
      } else {
        // Missed at least one weekday — reset
        streak.currentStreak = 1;
      }
    } else {
      // First ever session
      streak.currentStreak = 1;
    }

    // A session recorded late may be older than the newest day counted: that day stays the last.
    const newest = streak.lastSessionDate && new Date(streak.lastSessionDate) > sessionDate
      ? new Date(streak.lastSessionDate)
      : sessionDate;
    streak.lastSessionDate = newest;

    // Rebuild weekly progress
    const monday = getMondayOfWeek(newest);
    const sessions = await db.sessionLogs.where('profileId').equals(profileId).toArray();
    const completedDates = new Set<string>();
    const sessionCountByDate = new Map<string, number>();

    for (const s of sessions) {
      if (s.endedAt && s.wordsAttempted >= 2) {
        // the day he answered, as the streak and the calendar count it
        const d = toISODate(sittingDay(s));
        completedDates.add(d);
        sessionCountByDate.set(d, (sessionCountByDate.get(d) ?? 0) + 1);
      }
    }
    // The session being recorded is in the log already (earn writes it first); without one it still counts its day
    completedDates.add(today);
    if (!sessionCountByDate.has(today)) sessionCountByDate.set(today, 1);

    // A day recorded late, not counted before, may join the run that ends on the newest day: a kept sitting paid after a
    // newer one (mw-r3lxnc9.74). It takes a day counted before it, so that there is a run it was cut off from. The logs
    // may show less than the stored count (a restored profile), so this only ever raises it.
    const last = toISODate(newest);
    if (today < last && sessionCountByDate.get(today) === 1 && [...completedDates].some((d) => d < today)) {
      const run = runEndingAt(last, completedDates);
      if (run.first <= today) streak.currentStreak = Math.max(streak.currentStreak, run.length);
    }

    if (streak.currentStreak > streak.longestStreak) {
      streak.longestStreak = streak.currentStreak;
    }

    streak.weeklyProgress = buildWeekProgress(monday, completedDates, sessionCountByDate);

    await db.streaks.put(streak);
    return streak;
  },

  async delete(profileId: string): Promise<void> {
    await db.streaks.delete(profileId);
  },
};
