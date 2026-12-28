// Which day a sitting is on, for the streak and the calendar alike: the day it ENDED (the day he answered), and for one with
// no end the day it began. Only the day: the time a screen shows for a sitting is still the time it began.
// An answer given in a sitting is on that sitting's day, not the day of its own clock.
import type { SessionLog } from '../contracts/types';

/** The moment whose local day a sitting counts on; an invalid Date when it holds none. */
export const sittingDay = (session: Pick<SessionLog, 'startedAt' | 'endedAt'>): Date => new Date(session.endedAt ?? session.startedAt);

/**
 * The moment whose local day an answer given at `at` counts on: that of the sitting it was given in (startedAt to endedAt),
 * and its own when no sitting holds it. Of two that hold it, the one begun last (then ended first): a sitting left and
 * finished on a later day spans whatever was done in between.
 */
export function answerDay(at: Date, sittings: readonly Pick<SessionLog, 'startedAt' | 'endedAt'>[]): Date {
  let day = at;
  let began = -Infinity;
  for (const sitting of sittings) {
    const start = new Date(sitting.startedAt);
    const end = sittingDay(sitting);
    if (!(at >= start && at <= end)) continue;
    if (start.getTime() > began || (start.getTime() === began && end < day)) {
      day = end;
      began = start.getTime();
    }
  }
  return day;
}
