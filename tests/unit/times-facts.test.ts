// mw-g2cslw4.65, AC1 to AC3: a fact's record and the fast rule as pure code (src/learn/maths/times-facts.ts; docs/times-tables-path.md, Part 2,
// "How well he knows each fact"). The clock is a parameter in every call.
import { describe, expect, it } from 'vitest';
import { DAY, nextReview, type Schedule } from 'learn-kit/graph';
import {
  ALL_FACTS,
  FACT_KEEP,
  FAST_RULES,
  factKey,
  factLevel,
  factsOfTable,
  fastTime,
  noteFact,
  tableFast,
  tableFastCount,
  levelCounts,
  dueCount,
  type FactAnswer,
  type FactKnown,
  type FactRules,
} from '../../src/learn/maths';

const T0 = 1_000_000_000_000;
const KEY = '4x7'; // 28: two digits, so 4500 ms is its fast time
const FAST_MS = fastTime(4, 7);
const SLOW_MS = FAST_MS + 1;

const answer = (right: boolean, how: FactAnswer['how'] = 'recalled', ms?: number): FactAnswer => ({ fact: KEY, right, how, ms });
/** A record already on the schedule, answered right on `last`, due at `due`. */
const record = (patch: Partial<FactKnown> = {}, review: Partial<Schedule> = {}): FactKnown => ({
  last: [true],
  review: { step: 2, due: T0 - DAY, lastWhen: T0 - 8 * DAY, lapses: 0, rights: 0, ...review },
  ...patch,
});

describe('factKey and the 91 facts', () => {
  it('names a fact by its smaller factor first, whichever way round it is asked', () => {
    expect(factKey(7, 4)).toBe('4x7');
    expect(factKey(4, 7)).toBe('4x7');
    expect(factKey(0, 12)).toBe('0x12');
    expect(factKey(5, 5)).toBe('5x5');
  });

  it('has 91 facts, each once, and 13 for every table', () => {
    expect(ALL_FACTS).toHaveLength(91);
    expect(new Set(ALL_FACTS).size).toBe(91);
    for (let table = 0; table <= 12; table++) {
      const keys = factsOfTable(table);
      expect(keys, `table ${table}`).toHaveLength(13);
      expect(new Set(keys).size).toBe(13);
      for (const key of keys) expect(ALL_FACTS).toContain(key);
    }
    expect(factsOfTable(7)).toContain('4x7');
    expect(factsOfTable(4)).toContain('4x7');
    expect(factsOfTable(4)).toContain('4x4');
  });
});

describe('fastTime (AC2)', () => {
  it('is three seconds to think and half a second a tap, Check among them: 4, 4.5 and 5 seconds', () => {
    expect(fastTime(1, 6)).toBe(4000); // 6: one digit
    expect(fastTime(4, 7)).toBe(4500); // 28
    expect(fastTime(12, 12)).toBe(5000); // 144
    expect(fastTime(0, 9)).toBe(4000); // 0
  });

  it('reads the rules it is given, with no number of its own', () => {
    const slow: FactRules = { ...FAST_RULES, think: 10_000, tap: 1000 };
    expect(fastTime(1, 6, slow)).toBe(12_000);
    expect(fastTime(4, 7, slow)).toBe(13_000);
    expect(fastTime(12, 12, slow)).toBe(14_000);
    expect(fastTime(4, 7, { ...FAST_RULES, think: 0, tap: 100 })).toBe(300);
  });

  it('keeps the constant as the design states it', () => {
    expect(FAST_RULES.think).toBe(3000);
    expect(FAST_RULES.tap).toBe(500);
    expect(FAST_RULES.inARow).toBe(2);
    expect(FAST_RULES.allow).toBe(1);
  });
});

describe('noteFact: the table of what is kept for each', () => {
  it('a right in Math from no record starts one: a right in last, the review as the kit’s some', () => {
    const next = noteFact(undefined, answer(true), T0);
    expect(next).toBeDefined();
    expect(next?.last).toEqual([true]);
    expect(next?.review).toEqual(nextReview(undefined, 'some', T0));
    expect(next?.ms).toBeUndefined();
    expect(next?.fast).toBeUndefined();
  });

  it('a right in Math on a due fact moves its review on as the kit’s some', () => {
    const before = record();
    const next = noteFact(before, answer(true), T0);
    expect(next?.last).toEqual([true, true]);
    expect(next?.review).toEqual(nextReview(before.review, 'some', T0));
  });

  it('a right on a fact that is not due leaves its review equal and still adds to last', () => {
    const before = record({}, { due: T0 + 3 * DAY });
    const next = noteFact(before, answer(true), T0);
    expect(next?.review).toEqual(before.review);
    expect(next?.last).toEqual([true, true]);
  });

  it('a miss always moves it, due or not: the kit’s not, a miss in last', () => {
    for (const due of [T0 - DAY, T0 + 30 * DAY]) {
      const before = record({}, { due, step: 4 });
      const next = noteFact(before, answer(false), T0);
      expect(next?.review).toEqual(nextReview(before.review, 'not', T0));
      expect(next?.review.step).toBe(2);
      expect(next?.review.due).toBe(T0 + DAY);
      expect(next?.last).toEqual([true, false]);
    }
  });

  it('a miss empties ms and removes fast, and the record is a new object', () => {
    const before = record({ ms: [1000, 2000], fast: true });
    const next = noteFact(before, answer(false, 'timed', 2500), T0);
    expect(next?.ms).toBeUndefined();
    expect(next?.fast).toBeUndefined();
    expect(before.ms).toEqual([1000, 2000]);
    expect(before.fast).toBe(true);
  });

  it('a miss with no record starts one that is a look again', () => {
    const next = noteFact(undefined, answer(false), T0);
    expect(next?.last).toEqual([false]);
    expect(next?.review.lapses).toBe(1);
    expect(factLevel(next)).toBe('look-again');
  });

  it('Drill is the same as Math: a first answer counts either way', () => {
    // Drill and Math both reach noteFact as a recalled answer
    expect(noteFact(undefined, answer(true, 'recalled'), T0)?.last).toEqual([true]);
    expect(noteFact(undefined, answer(false, 'recalled'), T0)?.last).toEqual([false]);
  });

  it('a right in Time me inside the fast time: its time joins ms and the review moves on as the kit’s well', () => {
    const before = record();
    const next = noteFact(before, answer(true, 'timed', FAST_MS), T0);
    expect(next?.ms).toEqual([FAST_MS]);
    expect(next?.last).toEqual([true, true]);
    expect(next?.review).toEqual(nextReview(before.review, 'well', T0));
    expect(next?.review.step).toBe(before.review.step + 1);
    expect(next?.fast).toBeUndefined(); // one is not two in a row
  });

  it('a right in Time me outside the fast time: its time joins ms and the review moves on as the kit’s some', () => {
    const before = record();
    const next = noteFact(before, answer(true, 'timed', SLOW_MS), T0);
    expect(next?.ms).toEqual([SLOW_MS]);
    expect(next?.review).toEqual(nextReview(before.review, 'some', T0));
    expect(next?.fast).toBeUndefined();
  });

  it('a right in Time me on a fact that is not due keeps the review and still keeps the time', () => {
    const before = record({}, { due: T0 + DAY });
    const next = noteFact(before, answer(true, 'timed', FAST_MS), T0);
    expect(next?.review).toEqual(before.review);
    expect(next?.ms).toEqual([FAST_MS]);
  });

  it('a miss in Time me writes no time', () => {
    const next = noteFact(record({ ms: [1000] }), answer(false, 'timed', 1000), T0);
    expect(next?.ms).toBeUndefined();
  });

  it('a helped right (a hint, a second asking, a look at the playground) writes nothing', () => {
    const before = record();
    expect(noteFact(before, answer(true, 'helped'), T0)).toBe(before);
    expect(noteFact(undefined, answer(true, 'helped'), T0)).toBeUndefined();
  });

  it('a helped miss is a miss', () => {
    const before = record({ ms: [100, 200], fast: true });
    const next = noteFact(before, answer(false, 'helped'), T0);
    expect(next?.last).toEqual([true, false]);
    expect(next?.review).toEqual(nextReview(before.review, 'not', T0));
    expect(next?.ms).toBeUndefined();
    expect(next?.fast).toBeUndefined();
  });

  it('Fill, Learn and the playground (choosing a tile) write nothing, right or wrong', () => {
    const before = record();
    expect(noteFact(before, answer(true, 'chosen'), T0)).toBe(before);
    expect(noteFact(before, answer(false, 'chosen'), T0)).toBe(before);
    expect(noteFact(undefined, answer(false, 'chosen'), T0)).toBeUndefined();
  });

  it('does not change the record it is given', () => {
    const before = record({ ms: [1000], fast: true });
    const copy = structuredClone(before);
    noteFact(before, answer(true, 'timed', FAST_MS), T0);
    noteFact(before, answer(false), T0);
    expect(before).toEqual(copy);
  });
});

describe('last holds five and ms three', () => {
  it('keeps the latest five answers, oldest first', () => {
    let known: FactKnown | undefined;
    const rights = [true, false, true, true, true, true, false];
    rights.forEach((right, i) => {
      known = noteFact(known, answer(right), T0 + i * 2 * DAY);
    });
    expect(known?.last).toEqual([true, true, true, true, false]);
    expect(known?.last).toHaveLength(FACT_KEEP.last);
    expect(FACT_KEEP.last).toBe(5);
  });

  it('keeps the latest three times, oldest first', () => {
    let known: FactKnown | undefined;
    [9000, 8000, 7000, 6000, 5000].forEach((ms, i) => {
      known = noteFact(known, answer(true, 'timed', ms), T0 + i * 2 * DAY);
    });
    expect(known?.ms).toEqual([7000, 6000, 5000]);
    expect(known?.ms).toHaveLength(FACT_KEEP.ms);
    expect(FACT_KEEP.ms).toBe(3);
  });
});

describe('fast', () => {
  it('is not set by one timed right inside the fast time, and is set by two in a row', () => {
    const one = noteFact(undefined, answer(true, 'timed', FAST_MS), T0);
    expect(one?.fast).toBeUndefined();
    expect(factLevel(one)).toBe('know-it');
    const two = noteFact(one, answer(true, 'timed', FAST_MS - 500), T0 + DAY);
    expect(two?.fast).toBe(true);
    expect(factLevel(two)).toBe('fast');
  });

  it('is not set by two timed rights when one was outside, nor by untimed rights between', () => {
    const slow = noteFact(undefined, answer(true, 'timed', SLOW_MS), T0);
    const then = noteFact(slow, answer(true, 'timed', FAST_MS), T0 + DAY);
    expect(then?.fast).toBeUndefined();
    const untimed = noteFact(then, answer(true, 'recalled'), T0 + 2 * DAY);
    expect(untimed?.fast).toBeUndefined();
    const again = noteFact(untimed, answer(true, 'timed', FAST_MS), T0 + 3 * DAY);
    expect(again?.fast).toBe(true); // his last two times, SLOW_MS ignored, are both inside
  });

  it('is set at the fast time itself (inside means not over)', () => {
    const a = noteFact(undefined, answer(true, 'timed', FAST_MS), T0);
    expect(noteFact(a, answer(true, 'timed', FAST_MS), T0 + DAY)?.fast).toBe(true);
  });

  it('stays set after a later slow right, and the slow time is kept', () => {
    const fast = record({ ms: [FAST_MS, FAST_MS], fast: true });
    const next = noteFact(fast, answer(true, 'timed', SLOW_MS * 3), T0);
    expect(next?.fast).toBe(true);
    expect(next?.ms).toEqual([FAST_MS, FAST_MS, SLOW_MS * 3]);
    expect(factLevel(next)).toBe('fast');
  });

  it('is lost by a miss and earned again by two more', () => {
    const fast = record({ ms: [FAST_MS, FAST_MS], fast: true });
    const missed = noteFact(fast, answer(false), T0);
    expect(missed?.fast).toBeUndefined();
    const one = noteFact(missed, answer(true, 'timed', FAST_MS), T0 + DAY);
    expect(one?.fast).toBeUndefined();
    expect(noteFact(one, answer(true, 'timed', FAST_MS), T0 + 2 * DAY)?.fast).toBe(true);
  });

  it('reads the number in a row and the time from the rules given', () => {
    const three: FactRules = { ...FAST_RULES, inARow: 3 };
    let known: FactKnown | undefined;
    for (let i = 0; i < 2; i++) known = noteFact(known, answer(true, 'timed', FAST_MS), T0 + i * DAY, three);
    expect(known?.fast).toBeUndefined();
    known = noteFact(known, answer(true, 'timed', FAST_MS), T0 + 2 * DAY, three);
    expect(known?.fast).toBe(true);

    const strict: FactRules = { ...FAST_RULES, think: 1000 };
    const tight = fastTime(4, 7, strict);
    expect(tight).toBe(2500);
    const a = noteFact(undefined, answer(true, 'timed', tight + 1), T0, strict);
    expect(noteFact(a, answer(true, 'timed', tight + 1), T0 + DAY, strict)?.fast).toBeUndefined();
  });

  it('a fact whose key is not a fact is refused', () => {
    expect(() => noteFact(undefined, { fact: 'nine', right: true, how: 'recalled' }, T0)).toThrow();
  });
});

describe('factLevel: the four levels', () => {
  it('new when there is no record', () => {
    expect(factLevel(undefined)).toBe('new');
  });
  it('look again when the last answer from memory was a miss', () => {
    expect(factLevel(record({ last: [true, true, false] }))).toBe('look-again');
  });
  it('know it when the last answer from memory was right', () => {
    expect(factLevel(record({ last: [false, true] }))).toBe('know-it');
  });
  it('fast when it is know it and fast is set', () => {
    expect(factLevel(record({ last: [true], fast: true }))).toBe('fast');
  });
  it('after a miss and then a helped right it is still look again', () => {
    const missed = noteFact(record(), answer(false), T0);
    expect(factLevel(noteFact(missed, answer(true, 'helped'), T0 + DAY))).toBe('look-again');
  });
});

describe('tableFast', () => {
  const fastRecord = record({ ms: [1, 1], fast: true });
  const factsWith = (table: number, fastCount: number): Record<string, FactKnown> => {
    const facts: Record<string, FactKnown> = {};
    factsOfTable(table).forEach((key, i) => {
      if (i < fastCount) facts[key] = fastRecord;
    });
    return facts;
  };

  it('is true at 12 of the 13 facts fast and false at 11', () => {
    expect(tableFast(6, factsWith(6, 13))).toBe(true);
    expect(tableFast(6, factsWith(6, 12))).toBe(true);
    expect(tableFast(6, factsWith(6, 11))).toBe(false);
    expect(tableFast(6, {})).toBe(false);
  });

  it('counts only the table’s own facts, and a fast fact shared with another table counts in both', () => {
    const facts = factsWith(6, 13);
    expect(tableFastCount(6, facts)).toBe(13);
    expect(tableFastCount(4, facts)).toBe(1); // 4x6
    expect(tableFast(4, facts)).toBe(false);
  });

  it('reads the allowance from the rules given', () => {
    expect(tableFast(6, factsWith(6, 12), { ...FAST_RULES, allow: 0 })).toBe(false);
    expect(tableFast(6, factsWith(6, 11), { ...FAST_RULES, allow: 2 })).toBe(true);
  });
});

describe('the counts the words need', () => {
  it('counts the levels of the 91, "You know 34 of the 91. 21 are fast."', () => {
    const facts: Record<string, FactKnown> = {};
    ALL_FACTS.slice(0, 21).forEach((key) => (facts[key] = record({ last: [true], fast: true })));
    ALL_FACTS.slice(21, 34).forEach((key) => (facts[key] = record({ last: [false, true] })));
    ALL_FACTS.slice(34, 40).forEach((key) => (facts[key] = record({ last: [true, false] })));
    const counts = levelCounts(facts);
    expect(counts).toEqual({ new: 51, 'look-again': 6, 'know-it': 13, fast: 21 });
    expect(counts['know-it'] + counts.fast).toBe(34);
  });

  it('counts a table’s levels from its own 13 keys', () => {
    const facts = { [factKey(3, 7)]: record({ fast: true }), [factKey(9, 9)]: record() };
    expect(levelCounts(facts, factsOfTable(7))).toEqual({ new: 12, 'look-again': 0, 'know-it': 0, fast: 1 });
  });

  it('counts the facts due for a check: a record whose day has come', () => {
    const facts = {
      '0x1': record({}, { due: T0 - 1 }),
      '0x2': record({}, { due: T0 }),
      '0x3': record({}, { due: T0 + 1 }),
    };
    expect(dueCount(facts, T0)).toBe(2);
    expect(dueCount({}, T0)).toBe(0);
    expect(dueCount(facts, T0, ['0x1', '0x3', '0x4'])).toBe(1);
  });
});
