// src/learn/table-family/meet.ts — The rules of a new fact's first meetings (docs/make-it-stick.md, decisions 2, 5, 7 and 8): what is kept of a sitting,
// when a fact is in for today, when the next day's check is owed and what settles it, when a fact has stuck, whether it is new or rusty, and how many are
// taught at once. Pure: no screen, no storage, and the clock and the day of a time are parameters. Nothing changes a Meets in place.

import { DAY } from 'learn-kit/graph';
import type { FactKnown, FactRecords } from './facts.ts';

export interface MeetRules {
  atOnce: { start: number; most: number };
  gaps: readonly number[];
  inARow: number;
  apart: number;
  inARowAlone: number;
  switchAt: number;
  downAt: number;
  asksMost: number;
  sittingsADay: number;
  stuckAfterDays: number;
  tiredAt: number;
  coldAfterHours: number;
  checksMost: number;
  knownToNew: number;
  learningDays: number;
  alikeMost: number;
  aloneAt: number;
  restAfter: number;
  restDays: number;
  tellAt: number;
  compare: { looks: readonly number[]; chance: number };
  lostBack: number;
  putDownBack: number;
  meetingsKept: number;
  hourMs: number;
}

/**
 * Every number of these rules (the design's table, 'The numbers, in one constant'): nothing else in this file writes one. The price of a fact first there
 * the next day is not here: it is rewards' `PRICES.step`.
 */
export const MEET_RULES: MeetRules = {
  /** Facts taught in a sitting: to start with, and at most. */
  atOnce: { start: 2, most: 3 },
  /** Other cards between one asking of a new fact and the next. */
  gaps: [1, 2, 3],
  /** Right answers running that make a fact in for today. */
  inARow: 2,
  /** Each of them after at least this many other cards since the answer was last on the screen. */
  apart: 2,
  /** Right answers running that make a fact in for today where nothing could stand between its askings, whatever the cards since. */
  inARowAlone: 3,
  /** Misses of one fact in a sitting before it is shown another way. */
  switchAt: 2,
  /** Misses of one fact in a sitting before it is put down. */
  downAt: 3,
  /** The most a sitting asks. */
  asksMost: 24,
  /** Sittings of new facts in a day. */
  sittingsADay: 2,
  /** How long after it was last taught a cold right makes a fact stuck. */
  stuckAfterDays: 7,
  /** Known facts missed one after the other that end a sitting early. */
  tiredAt: 2,
  /** The next day's check is at least this long after the sitting, and on a later calendar day. */
  coldAfterHours: 6,
  /** Cold checks at the start of a sitting. */
  checksMost: 3,
  /** Known facts in a sitting for each fact taught, at least. */
  knownToNew: 1,
  /** How long after it was last taught a fact counts as still being learned, for the picker. */
  learningDays: 7,
  /** Two facts that share more digit pairs than this are not taught in one sitting. */
  alikeMost: 2,
  /** The failure from which a fact is taught alone. */
  aloneAt: 3,
  /** The failure from which a fact rests after each one. */
  restAfter: 6,
  /** How long a rest is. */
  restDays: 7,
  /** The failure at which a grown-up is told to try the fact with him. */
  tellAt: 10,
  /** Comparing two ways: the facts for each way at which a verdict is worked out, and the chance under which a gap is called a lean. */
  compare: { looks: [10, 15], chance: 0.05 },
  /** Back to `atOnce.start` when this share of a sitting's checks, or more, was lost. */
  lostBack: 0.5,
  /** Back to `atOnce.start` when a sitting put this many facts down. */
  putDownBack: 2,
  /** Meetings kept for each fact. */
  meetingsKept: 12,
  /** An hour in ms. */
  hourMs: 3_600_000,
};

/** How a fact's first look was drawn. */
export type Way = 'coins' | 'bridge' | 'trace' | 'beat' | 'story' | 'plain';

/** One sitting in which a fact was taught. */
export interface Meeting {
  /** When the sitting ended: the meetings of one sitting share it. */
  at: number;
  way: Way;
  /** The app dealt the way from a pair: it counts in the comparison. */
  fair?: true;
  asks: number;
  misses: number;
  /** In for today: only such a meeting is owed a check. */
  in: boolean;
  /** Put down at its third miss in the sitting. */
  down?: true;
  /** The sitting ended early: it counts against nothing. */
  tired?: true;
  /** The cold answer on a later day, once there is one. */
  next?: 'held' | 'lost';
}

/** The meetings of one fact. */
export interface FactMeets {
  /** Oldest first, `meetingsKept` at most. */
  meetings: readonly Meeting[];
  /** How many older ones were dropped. */
  before: number;
  /** Not taught before this time. */
  rest?: number;
  /** When he missed it as a fact he knows, with no record of it: it is begun from then, though no sitting has taught it and it has no meeting. */
  missed?: number;
}

/** What is kept of every sitting. */
export interface Meets {
  /** By fact key. */
  facts: Readonly<Record<string, FactMeets | undefined>>;
  /** Facts taught in a sitting, as the last sitting with a verdict left it. */
  atOnce: number;
  /** When the latest sittings that count toward a day's (those with a fact in for today) ended, oldest first: `sittingsToday` reads them. */
  sittings: readonly number[];
}

/** The local day of a time, as text: two times of one day give the same. */
export type DayOf = (time: number) => string;

/** One asking of a fact in a sitting. */
export interface Ask {
  right: boolean;
  /** Other cards since its answer was last on the screen. */
  since: number;
}

/** Nothing taught yet. */
export const emptyMeets = (rules: MeetRules = MEET_RULES): Meets => ({ facts: {}, atOnce: rules.atOnce.start, sittings: [] });

const lastOf = <T>(items: readonly T[]): T | undefined => items[items.length - 1];

/** Whether the last `inARow` askings were right, each with `apart` or more other cards since the answer was on the screen. */
export function inForToday(asks: readonly Ask[], rules: MeetRules = MEET_RULES): boolean {
  return asks.length >= rules.inARow && asks.slice(-rules.inARow).every((ask) => ask.right && ask.since >= rules.apart);
}

/** Whether `now` is cold against a sitting at `taughtAt`: a later calendar day, and at least `coldAfterHours` later. */
export function isCold(taughtAt: number, now: number, dayOf: DayOf, rules: MeetRules = MEET_RULES): boolean {
  return now - taughtAt >= rules.coldAfterHours * rules.hourMs && dayOf(now) !== dayOf(taughtAt);
}

/** Whether a fact's last meeting waits for its check: a fact put down, left or in a sitting that ended early is never owed one. */
const waits = (meeting: Meeting): boolean => meeting.in && !meeting.down && !meeting.tired && meeting.next === undefined;

/** Each fact with its last meeting, the oldest meeting first. */
function lastMeetings(meets: Meets): { fact: string; meeting: Meeting; rest: number | undefined }[] {
  return Object.entries(meets.facts)
    .flatMap(([fact, kept]) => {
      const meeting = kept && lastOf(kept.meetings);
      return meeting ? [{ fact, meeting, rest: kept.rest }] : [];
    })
    .sort((a, b) => a.meeting.at - b.meeting.at);
}

/** The facts owed a check at `now`, the oldest sitting first, `checksMost` at most. */
export function owed(meets: Meets, now: number, dayOf: DayOf, rules: MeetRules = MEET_RULES): string[] {
  return lastMeetings(meets)
    .filter(({ meeting }) => waits(meeting) && isCold(meeting.at, now, dayOf, rules))
    .slice(0, rules.checksMost)
    .map(({ fact }) => fact);
}

/**
 * What one sitting says of how many to teach at once: `start` when it put `putDownBack` facts down; once its checks are all made, `most` when every fact
 * it taught was held and `start` when `lostBack` of the checks or more were lost, 'same' for anything between; undefined while it says nothing yet.
 */
function verdictOf(sitting: readonly { meeting: Meeting; waiting: boolean }[], rules: MeetRules): number | 'same' | undefined {
  const meetings = sitting.map(({ meeting }) => meeting);
  if (meetings.filter((meeting) => meeting.down).length >= rules.putDownBack) return rules.atOnce.start;
  const checked = meetings.filter((meeting) => meeting.next !== undefined);
  if (!checked.length || sitting.some(({ waiting }) => waiting)) return undefined;
  if (meetings.every((meeting) => meeting.next === 'held')) return rules.atOnce.most;
  const lost = checked.filter((meeting) => meeting.next === 'lost').length;
  return lost >= checked.length * rules.lostBack ? rules.atOnce.start : 'same';
}

/** How many facts to teach in a sitting at `now`: read from the latest sitting that says anything, else `meets.atOnce`. A tired meeting changes nothing. */
export function atOnceNext(meets: Meets, now: number, rules: MeetRules = MEET_RULES): number {
  const sittings = new Map<number, { meeting: Meeting; waiting: boolean }[]>();
  for (const kept of Object.values(meets.facts)) {
    for (const meeting of kept?.meetings ?? []) {
      if (meeting.tired || meeting.at > now) continue;
      const sitting = sittings.get(meeting.at) ?? [];
      // only a fact's last meeting can still be owed its check
      sitting.push({ meeting, waiting: meeting === lastOf(kept!.meetings) && waits(meeting) });
      sittings.set(meeting.at, sitting);
    }
  }
  for (const [, sitting] of [...sittings].sort(([a], [b]) => b - a)) {
    const verdict = verdictOf(sitting, rules);
    if (verdict !== undefined) return verdict === 'same' ? meets.atOnce : verdict;
  }
  return meets.atOnce;
}

/** A Meets after a change to its meetings, with `atOnce` kept up with them, so that a sitting that says 'same' has the number before it to keep. */
const withAtOnce = (meets: Meets, rules: MeetRules): Meets => ({ ...meets, atOnce: atOnceNext(meets, Number.POSITIVE_INFINITY, rules) });

/** The last meeting of each fact given gets its cold answer. */
function withNext(meets: Meets, answers: readonly (readonly [string, boolean])[], rules: MeetRules): Meets {
  if (!answers.length) return meets;
  const facts = { ...meets.facts };
  for (const [fact, right] of answers) {
    const kept = facts[fact]!;
    const last = lastOf(kept.meetings)!;
    facts[fact] = { ...kept, meetings: [...kept.meetings.slice(0, -1), { ...last, next: right ? 'held' : 'lost' }] };
  }
  return withAtOnce({ ...meets, facts }, rules);
}

/** Learn's own check of a fact, on the spot. A fact that waits for no check is left as it was. */
export function settled(meets: Meets, fact: string, right: boolean, rules: MeetRules = MEET_RULES): Meets {
  const meeting = lastOf(meets.facts[fact]?.meetings ?? []);
  return meeting && waits(meeting) ? withNext(meets, [[fact, right]], rules) : meets;
}

/**
 * Settles the owed checks it can from the facts' own records: an answer given on another screen, when the record's last answer is cold against the
 * meeting. 'held' when his latest answer is right, 'lost' when it is a miss. A record not touched since then settles nothing.
 */
export function settle(meets: Meets, records: FactRecords, now: number, dayOf: DayOf, rules: MeetRules = MEET_RULES): Meets {
  const answers: [string, boolean][] = [];
  for (const { fact, meeting } of lastMeetings(meets)) {
    const known = records[fact];
    const latest = known && lastOf(known.last);
    if (latest === undefined || !waits(meeting) || !isCold(meeting.at, now, dayOf, rules)) continue;
    if (isCold(meeting.at, known!.review.lastWhen, dayOf, rules)) answers.push([fact, latest]);
  }
  return withNext(meets, answers, rules);
}

/**
 * Whether a fact has stuck: it was there the next day, his latest answer is right, and that answer is `stuckAfterDays` or more after it was last taught.
 * Not the review's step: a fact at step 3 that is missed falls to step 1, and one right answer leaves it there.
 */
export function stuck(fact: FactMeets, known: FactKnown | undefined, rules: MeetRules = MEET_RULES): boolean {
  const meeting = lastOf(fact.meetings);
  if (!meeting || meeting.next !== 'held' || !known || !lastOf(known.last)) return false;
  return known.review.lastWhen - meeting.at >= rules.stuckAfterDays * DAY;
}

/** What a fact's record says of it: never met (or so long missed that it is new again), once had and now missed, or had. */
export type Standing = 'new' | 'rusty' | 'known';

export function standing(known: FactKnown | undefined): Standing {
  if (!known) return 'new';
  if (lastOf(known.last)) return 'known';
  return known.last.some(Boolean) || known.review.step > 0 ? 'rusty' : 'new';
}

/**
 * The facts already begun, to teach before any new one, the oldest first: lost, put down, left or in a sitting that ended early, or missed as one he knows
 * and not yet taught, and not resting. One put down is none of them on the day it was put down: he is told it comes back another day.
 */
export function begun(meets: Meets, now: number, dayOf: DayOf): string[] {
  const today = dayOf(now);
  const taught = lastMeetings(meets)
    .filter(({ meeting }) => meeting.next === 'lost' || !meeting.in || meeting.tired)
    .filter(({ meeting }) => !(meeting.down && dayOf(meeting.at) === today))
    .map(({ fact, meeting, rest }) => ({ fact, at: meeting.at, rest }));
  const missed = Object.entries(meets.facts).flatMap(([fact, kept]) =>
    kept && kept.meetings.length === 0 && kept.missed !== undefined ? [{ fact, at: kept.missed, rest: kept.rest }] : [],
  );
  return [...taught, ...missed]
    .filter(({ rest }) => !(rest !== undefined && rest > now))
    .sort((a, b) => a.at - b.at)
    .map(({ fact }) => fact);
}

/**
 * A fact asked as one he knows, with no record of it, and missed: begun from `at`. It has no meeting, so it is no sitting of the day, no way to compare
 * and no failure of the fact. One already kept is left as it was.
 */
export function noteMissed(meets: Meets, fact: string, at: number): Meets {
  return meets.facts[fact] ? meets : { ...meets, facts: { ...meets.facts, [fact]: { meetings: [], before: 0, missed: at } } };
}

/** A meeting kept: appended to its fact's, `meetingsKept` at most with the dropped counted, and its sitting counted once if the fact is in for today. */
export function noteMeeting(meets: Meets, fact: string, meeting: Meeting, rules: MeetRules = MEET_RULES): Meets {
  const kept = meets.facts[fact] ?? { meetings: [], before: 0 };
  const all = [...kept.meetings, meeting];
  const meetings = all.slice(-rules.meetingsKept);
  const counts = meeting.in && !meets.sittings.includes(meeting.at);
  return withAtOnce(
    {
      ...meets,
      facts: { ...meets.facts, [fact]: { ...kept, meetings, before: kept.before + (all.length - meetings.length) } },
      sittings: counts ? [...meets.sittings, meeting.at].slice(-rules.meetingsKept) : meets.sittings,
    },
    rules,
  );
}

/** How many sittings of the day of `now` count: those with a fact in for today. */
export function sittingsToday(meets: Meets, now: number, dayOf: DayOf): number {
  const today = dayOf(now);
  return meets.sittings.filter((at) => dayOf(at) === today).length;
}
