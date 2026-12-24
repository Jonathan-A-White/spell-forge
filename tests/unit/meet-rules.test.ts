// mw-r3lxnc9.12 (docs/make-it-stick.md, decisions 2, 5, 7 and 8, and 'The numbers, in one constant'): the rules of a new fact's first meetings as pure
// code: in for today, cold the next day, the owed checks, stuck, new or rusty, how many at once. No screen, no storage; the clock is a parameter.
import { DAY } from 'learn-kit/graph';
import { describe, expect, it } from 'vitest';
import {
  MEET_RULES,
  atOnceNext,
  begun,
  emptyMeets,
  inForToday,
  isCold,
  noteFact,
  noteMeeting,
  owed,
  settle,
  settled,
  sittingsToday,
  standing,
  stuck,
  type Ask,
  type FactKnown,
  type Meeting,
  type Meets,
} from '../../src/learn/table-family';
import { TIMES } from '../../src/learn/maths/families';

const HOUR = 3_600_000;
const dayOf = (t: number): string => new Date(t).toISOString().slice(0, 10);
/** A sitting that ends at 19:00 on 1 December, and the next morning at 07:00. */
const EVENING = Date.UTC(2026, 11, 1, 19, 0, 0);
const MORNING = EVENING + 12 * HOUR;

const meeting = (more: Partial<Meeting> = {}): Meeting => ({ at: EVENING, way: 'coins', asks: 3, misses: 0, in: true, ...more });

/** Meets holding one meeting for each fact given, noted in the order given. */
const meetsOf = (...noted: [string, Meeting][]): Meets => noted.reduce((meets, [fact, m]) => noteMeeting(meets, fact, m), emptyMeets());

/** A record made by noteFact from answers from memory, each at its own time. */
const answered = (fact: string, answers: readonly [boolean, number][], from?: FactKnown): FactKnown => {
  let known = from;
  for (const [right, at] of answers) known = noteFact(TIMES, known, { fact, right, how: 'recalled' }, at);
  return known as FactKnown;
};

const lastMeeting = (meets: Meets, fact: string): Meeting | undefined => meets.facts[fact]?.meetings.at(-1);

describe('MEET_RULES', () => {
  it('holds the numbers of the design', () => {
    expect(MEET_RULES).toMatchObject({
      atOnce: { start: 2, most: 3 },
      gaps: [1, 2, 3],
      inARow: 2,
      switchAt: 2,
      downAt: 3,
      asksMost: 24,
      sittingsADay: 2,
      stuckAfterDays: 7,
      tiredAt: 2,
      coldAfterHours: 6,
      checksMost: 3,
      knownToNew: 1,
      learningDays: 7,
      alikeMost: 2,
      aloneAt: 3,
      restAfter: 6,
      restDays: 7,
      tellAt: 10,
      compare: { looks: [10, 15], chance: 0.05 },
    });
  });
});

describe('inForToday (AC1)', () => {
  const right = (since: number): Ask => ({ right: true, since });
  const miss = (since: number): Ask => ({ right: false, since });

  it('is true for right after 2 others then right after 3 others', () => {
    expect(inForToday([right(1), right(2), right(3)])).toBe(true);
    expect(inForToday([right(2), right(3)])).toBe(true);
  });

  it('is false with fewer than two askings, or when the last was after 1 other card', () => {
    expect(inForToday([])).toBe(false);
    expect(inForToday([right(3)])).toBe(false);
    expect(inForToday([right(2), right(1)])).toBe(false);
    expect(inForToday([right(1), right(3)])).toBe(false);
  });

  it('is false after a miss until two more such rights', () => {
    const asks = [right(2), right(3), miss(2)];
    expect(inForToday(asks)).toBe(false);
    expect(inForToday([...asks, right(1)])).toBe(false);
    expect(inForToday([...asks, right(1), right(2)])).toBe(false);
    expect(inForToday([...asks, right(1), right(2), right(3)])).toBe(true);
  });

  it('takes its numbers from the rules', () => {
    expect(inForToday([right(2)], { ...MEET_RULES, inARow: 1 })).toBe(true);
    expect(inForToday([right(2), right(3)], { ...MEET_RULES, apart: 3 })).toBe(false);
  });
});

describe('isCold (AC2)', () => {
  it('is false the same day, however many hours later', () => {
    const nine = Date.UTC(2026, 11, 1, 9, 0, 0);
    expect(isCold(nine, nine + 12 * HOUR, dayOf)).toBe(false);
  });

  it('is false 5 hours later across midnight, true at 6', () => {
    const late = Date.UTC(2026, 11, 1, 22, 0, 0);
    expect(isCold(late, late + 5 * HOUR, dayOf)).toBe(false);
    expect(isCold(late, late + 6 * HOUR, dayOf)).toBe(true);
  });

  it('is true at 07:00 after a sitting at 19:00 the day before', () => {
    expect(isCold(EVENING, MORNING, dayOf)).toBe(true);
  });

  it('is never true of a time before the sitting', () => {
    expect(isCold(EVENING, EVENING - 2 * DAY, dayOf)).toBe(false);
  });
});

describe('the checks of the next day (AC3)', () => {
  it('settle marks held from a record answered right the next morning, and lost from a miss', () => {
    const meets = meetsOf(['3x4', meeting()], ['3x6', meeting()]);
    const after = settle(meets, { '3x4': answered('3x4', [[true, MORNING]]), '3x6': answered('3x6', [[false, MORNING]]) }, MORNING + HOUR, dayOf);
    expect(lastMeeting(after, '3x4')?.next).toBe('held');
    expect(lastMeeting(after, '3x6')?.next).toBe('lost');
    expect(lastMeeting(meets, '3x4')?.next).toBeUndefined();
    expect(owed(after, MORNING + HOUR, dayOf)).toEqual([]);
  });

  it('settle leaves next unset when the record has not moved since the meeting, or moved the same evening, or there is none', () => {
    const meets = meetsOf(['3x4', meeting()], ['3x6', meeting()], ['3x9', meeting()]);
    const records = { '3x4': answered('3x4', [[true, EVENING - 3 * DAY]]), '3x6': answered('3x6', [[true, EVENING + HOUR]]) };
    const after = settle(meets, records, MORNING, dayOf);
    expect(after).toEqual(meets);
  });

  it('settle leaves a fact that is not owed a check as it was', () => {
    const meets = meetsOf(['3x4', meeting({ in: false, down: true })], ['3x6', meeting({ tired: true })], ['3x9', meeting({ next: 'held' })]);
    const records = Object.fromEntries(['3x4', '3x6', '3x9'].map((f) => [f, answered(f, [[false, MORNING]])]));
    expect(settle(meets, records, MORNING, dayOf)).toEqual(meets);
  });

  it('settled is the check of Learn itself, on the spot', () => {
    const meets = meetsOf(['3x4', meeting()], ['3x6', meeting()], ['3x9', meeting({ in: false })]);
    expect(lastMeeting(settled(meets, '3x4', true), '3x4')?.next).toBe('held');
    expect(lastMeeting(settled(meets, '3x6', false), '3x6')?.next).toBe('lost');
    expect(settled(meets, '3x9', true)).toEqual(meets);
    expect(settled(meets, '7x8', true)).toEqual(meets);
    const once = settled(meets, '3x4', true);
    expect(settled(once, '3x4', false)).toEqual(once);
  });

  it('owed returns at most 3, the oldest first, and only once cold', () => {
    const meets = meetsOf(
      ['3x9', meeting({ at: EVENING })],
      ['3x4', meeting({ at: EVENING - 3 * DAY })],
      ['3x7', meeting({ at: EVENING - DAY })],
      ['3x6', meeting({ at: EVENING - 2 * DAY })],
    );
    expect(owed(meets, MORNING, dayOf)).toEqual(['3x4', '3x6', '3x7']);
    expect(owed(meets, EVENING - 2 * DAY + HOUR, dayOf)).toEqual(['3x4']);
    expect(owed(meets, MORNING, dayOf, { ...MEET_RULES, checksMost: 4 })).toEqual(['3x4', '3x6', '3x7', '3x9']);
  });

  it('owed never holds a fact whose last meeting was put down, left or tired; begun returns those, and one that was lost', () => {
    let meets = meetsOf(
      ['down', meeting({ at: EVENING - 4 * DAY, in: false, down: true })],
      ['left', meeting({ at: EVENING - 3 * DAY, in: false })],
      ['tired', meeting({ at: EVENING - 2 * DAY, tired: true })],
      ['lost', meeting({ at: EVENING - DAY, next: 'lost' })],
      ['held', meeting({ at: EVENING - DAY, next: 'held' })],
      ['waits', meeting()],
    );
    expect(owed(meets, MORNING, dayOf)).toEqual(['waits']);
    expect(begun(meets, MORNING, dayOf)).toEqual(['down', 'left', 'tired', 'lost']);
    // the last meeting is what counts: one taught again and in for today waits for its check
    meets = noteMeeting(meets, 'down', meeting());
    expect(owed(meets, MORNING, dayOf)).toEqual(['down', 'waits']);
    expect(begun(meets, MORNING, dayOf)).toEqual(['left', 'tired', 'lost']);
  });

  it('on the day of the sitting, begun leaves out a fact put down and keeps one left, lost or in a sitting that ended early', () => {
    const meets = meetsOf(
      ['down', meeting({ in: false, down: true })],
      ['downTired', meeting({ in: false, down: true, tired: true })],
      ['left', meeting({ in: false })],
      ['lost', meeting({ next: 'lost' })],
      ['tired', meeting({ tired: true })],
    );
    const sameDay = EVENING + HOUR;
    expect(dayOf(sameDay)).toBe(dayOf(EVENING));
    expect(begun(meets, sameDay, dayOf)).toEqual(['left', 'lost', 'tired']);
    // the next calendar day, few hours as that is, it is one of them again
    expect(begun(meets, EVENING + 6 * HOUR, dayOf)).toEqual(['down', 'downTired', 'left', 'lost', 'tired']);
  });

  it('begun leaves out a fact whose rest is ahead', () => {
    const noted = meetsOf(['3x4', meeting({ in: false, down: true })]);
    const resting: Meets = { ...noted, facts: { '3x4': { ...noted.facts['3x4']!, rest: MORNING + DAY } } };
    expect(begun(resting, MORNING, dayOf)).toEqual([]);
    expect(begun(resting, MORNING + DAY, dayOf)).toEqual(['3x4']);
  });
});

describe('stuck and standing, with records made by noteFact (AC4)', () => {
  const held = meetsOf(['3x4', meeting({ next: 'held' })]).facts['3x4']!;
  const nextDay = answered('3x4', [[true, MORNING]]);
  const dayAfter = answered('3x4', [[true, MORNING + DAY]], nextDay);

  it('is false for a fact held the next day, and when it is right again the day after', () => {
    expect(stuck(held, nextDay)).toBe(false);
    expect(dayAfter.review.lastWhen).toBe(MORNING + DAY);
    expect(stuck(held, dayAfter)).toBe(false);
  });

  it('is true when it is right again 7 days after its meeting', () => {
    const weekLater = answered('3x4', [[true, EVENING + 7 * DAY]], dayAfter);
    expect(stuck(held, weekLater)).toBe(true);
  });

  it('is false a week later without a held check, or with a miss as the latest answer, or with no record', () => {
    const weekLater = answered('3x4', [[true, EVENING + 7 * DAY]], dayAfter);
    for (const next of [undefined, 'lost'] as const) {
      expect(stuck(meetsOf(['3x4', meeting({ next })]).facts['3x4']!, weekLater)).toBe(false);
    }
    expect(stuck(held, answered('3x4', [[false, EVENING + 8 * DAY]], weekLater))).toBe(false);
    expect(stuck(held, undefined)).toBe(false);
  });

  it('is false for a fact at step 3 that is missed, taught again and answered right once', () => {
    const before = EVENING - 40 * DAY;
    const wellKnown = answered(
      '3x4',
      [0, 1, 4, 7, 14, 21].map((d): [boolean, number] => [true, before + d * DAY]),
    );
    expect(wellKnown.review.step).toBe(3);
    const missed = answered('3x4', [[false, EVENING - HOUR]], wellKnown);
    // a day after the miss, so that it is due again and the right answer moves the record
    const again = answered('3x4', [[true, EVENING + DAY]], missed);
    expect(again.review).toMatchObject({ step: 1, lastWhen: EVENING + DAY });
    expect(stuck(held, again)).toBe(false);
  });

  it('stands new with no record and after five misses at step 0, rusty for [true, false], known for [false, true]', () => {
    const at = (n: number): number => EVENING + n * DAY;
    expect(standing(undefined)).toBe('new');
    const fiveMisses = answered('3x4', [1, 2, 3, 4, 5].map((d): [boolean, number] => [false, at(d)]));
    expect(fiveMisses.review.step).toBe(0);
    expect(standing(fiveMisses)).toBe('new');
    const rusty = answered('3x4', [[true, at(0)], [false, at(1)]]);
    expect(rusty.last).toEqual([true, false]);
    expect(standing(rusty)).toBe('rusty');
    const known = answered('3x4', [[false, at(0)], [true, at(1)]]);
    expect(known.last).toEqual([false, true]);
    expect(standing(known)).toBe('known');
  });

  it('stands rusty after a miss when only the review step shows he once had it', () => {
    expect(standing({ last: [false], review: { step: 1, due: EVENING, lastWhen: EVENING, lapses: 1, rights: 0 } })).toBe('rusty');
  });
});

describe('how many at once (AC5)', () => {
  /** A sitting at `day` days on: a meeting for each fact, then Learn's check of each that is given. */
  const sitting = (meets: Meets, day: number, facts: Record<string, { check?: boolean; more?: Partial<Meeting> }>): Meets => {
    let next = meets;
    for (const [fact, { more }] of Object.entries(facts)) next = noteMeeting(next, fact, meeting({ at: EVENING + day * DAY, ...more }));
    for (const [fact, { check }] of Object.entries(facts)) if (check !== undefined) next = settled(next, fact, check);
    return next;
  };
  const many = (meets: Meets, at = EVENING + 100 * DAY): number => atOnceNext(meets, at);
  const down = { more: { in: false, down: true as const } };

  it('goes 2, then 3 after a sitting whose facts were all held, then 2 after one that lost half, and 2 after a sitting that put two facts down', () => {
    let meets = emptyMeets();
    expect(many(meets)).toBe(2);
    meets = sitting(meets, 0, { a: { check: true }, b: { check: true } });
    expect(many(meets)).toBe(3);
    meets = sitting(meets, 1, { c: { check: true }, d: { check: false } });
    expect(many(meets)).toBe(2);
    meets = sitting(meets, 2, { e: { check: true }, f: { check: true } });
    expect(many(meets)).toBe(3);
    meets = sitting(meets, 3, { g: down, h: down });
    expect(many(meets)).toBe(2);
    expect(meets.atOnce).toBe(2);
  });

  it('waits for the checks: a sitting not settled changes nothing, one settled from the records does', () => {
    let meets = sitting(emptyMeets(), 0, { a: {}, b: {} });
    expect(many(meets)).toBe(2);
    meets = settled(meets, 'a', true);
    expect(many(meets)).toBe(2);
    meets = settled(meets, 'b', true);
    expect(many(meets)).toBe(3);

    const noted = meetsOf(['3x4', meeting()]);
    const after = settle(noted, { '3x4': answered('3x4', [[true, MORNING]]) }, MORNING, dayOf);
    expect(many(after)).toBe(3);
  });

  it('stays at 3 when fewer than half were lost', () => {
    let meets = sitting(emptyMeets(), 0, { a: { check: true }, b: { check: true } });
    meets = sitting(meets, 1, { c: { check: true }, d: { check: true }, e: { check: false } });
    expect(many(meets)).toBe(3);
  });

  it('does not rise when a fact of the sitting was put down or left, the others held', () => {
    expect(many(sitting(emptyMeets(), 0, { a: { check: true }, b: down }))).toBe(2);
    expect(many(sitting(emptyMeets(), 0, { a: { check: true }, b: { more: { in: false } } }))).toBe(2);
  });

  it('keeps a sitting of two put down over an older one that held, while the newer one waits for its check', () => {
    let meets = sitting(emptyMeets(), 0, { a: { check: true }, b: { check: true } });
    meets = sitting(meets, 1, { c: down, d: down });
    meets = sitting(meets, 2, { e: {}, f: {} });
    expect(many(meets)).toBe(2);
  });

  it('is not changed by a tired meeting', () => {
    let meets = sitting(emptyMeets(), 0, { a: { check: true }, b: { check: true } });
    meets = sitting(meets, 1, { c: { more: { in: false, down: true, tired: true } }, d: { more: { in: false, down: true, tired: true } } });
    expect(many(meets)).toBe(3);
  });
});

describe('the meetings kept and the sittings of a day (AC6)', () => {
  it('keeps 12 of 13 meetings, the oldest first, and counts the one dropped in before', () => {
    let meets = emptyMeets();
    for (let n = 0; n < 13; n += 1) meets = noteMeeting(meets, '7x8', meeting({ at: EVENING + n * DAY }));
    const fact = meets.facts['7x8']!;
    expect(fact.meetings).toHaveLength(12);
    expect(fact.before).toBe(1);
    expect(fact.meetings[0].at).toBe(EVENING + DAY);
    expect(fact.meetings.at(-1)?.at).toBe(EVENING + 12 * DAY);
    meets = noteMeeting(meets, '7x8', meeting({ at: EVENING + 13 * DAY }));
    expect(meets.facts['7x8']?.before).toBe(2);
  });

  it('changes nothing in place, and keeps the rest of a fact', () => {
    const empty = emptyMeets();
    const one = noteMeeting(empty, '3x4', meeting());
    expect(empty).toEqual(emptyMeets());
    const resting: Meets = { ...one, facts: { '3x4': { ...one.facts['3x4']!, rest: MORNING } } };
    expect(noteMeeting(resting, '3x4', meeting()).facts['3x4']?.rest).toBe(MORNING);
    expect(resting.facts['3x4']?.meetings).toHaveLength(1);
  });

  it('counts a sitting once one of its facts is in for today, and once however many are', () => {
    const at = MORNING;
    let meets = meetsOf(['a', meeting({ at, in: false })], ['b', meeting({ at, in: false, down: true })]);
    expect(sittingsToday(meets, at, dayOf)).toBe(0);
    meets = noteMeeting(meets, 'c', meeting({ at: at + HOUR }));
    meets = noteMeeting(meets, 'd', meeting({ at: at + HOUR }));
    expect(sittingsToday(meets, at + 2 * HOUR, dayOf)).toBe(1);
    meets = noteMeeting(meets, 'a', meeting({ at: at + 3 * HOUR }));
    expect(sittingsToday(meets, at + 4 * HOUR, dayOf)).toBe(2);
    expect(sittingsToday(meets, at + DAY, dayOf)).toBe(0);
  });
});
