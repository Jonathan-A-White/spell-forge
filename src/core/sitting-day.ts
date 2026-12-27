// Which day a sitting is on, for the streak and the calendar alike: the day it ENDED (the day he answered), and for one with
// no end the day it began. Only the day: the time a screen shows for a sitting is still the time it began.
import type { SessionLog } from '../contracts/types';

/** The moment whose local day a sitting counts on; an invalid Date when it holds none. */
export const sittingDay = (session: Pick<SessionLog, 'startedAt' | 'endedAt'>): Date => new Date(session.endedAt ?? session.startedAt);
