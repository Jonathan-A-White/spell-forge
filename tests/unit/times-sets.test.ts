// mw-g2cslw4.67, AC1 to AC3: the set of 10 as pure code (src/learn/maths/times-sets.ts; docs/times-tables-path.md, Part 2, "How the 10 are picked").
// The day and the seed are parameters in every call.
import { describe, expect, it } from 'vitest';
import { DAY, type Level, type Schedule } from 'learn-kit/graph';
import type { Levels } from 'learn-kit/table';
import {
  ALL_FACTS,
  SCHOOL_ORDER,
  SET_POOLS,
  SET_RULES,
  checkAnswer,
  factKey,
  factOf,
  factItem,
  factsOfTable,
  pickSet,
  poolOf,
  tableNeed,
  type FactKnown,
  type FactRecords,
  type SetPick,
  type SetRules,
} from '../../src/learn/maths';

const T0 = 1_000_000_000_000;

/** The tables' levels: each table in `solid` is solid, each in `frontier` is at the frontier, the rest are not yet. */
function levelsOf(solid: number[], frontier: number[] = []): Levels {
  const levels = new Map<string, Level>();
  for (let table = 0; table <= 12; table += 1) {
    levels.set(tableNeed(table), solid.includes(table) ? 'solid' : frontier.includes(table) ? 'frontier' : 'notYet');
  }
  return levels;
}

/** A record answered `right` on its last answer, last asked at `lastWhen` and due at `due`. */
function record(due: number, lastWhen: number, patch: Partial<FactKnown> = {}): FactKnown {
  const review: Schedule = { step: 2, due, lastWhen, lapses: 0, rights: 0 };
  return { last: [true], review, ...patch };
}
const due = (daysAgo: number): FactKnown => record(T0 - daysAgo * DAY, T0 - (daysAgo + 7) * DAY);
const known = (daysUnasked: number): FactKnown => record(T0 + 5 * DAY, T0 - daysUnasked * DAY);
const fast = (daysUnasked: number): FactKnown => record(T0 + 5 * DAY, T0 - daysUnasked * DAY, { fast: true });

const pick = (over: Partial<Parameters<typeof pickSet>[0]> & { levels: Levels }): SetPick[] =>
  pickSet({ pool: 'solid+frontier', facts: {}, now: T0, seed: 1, ...over });
const keys = (set: SetPick[]): string[] => set.map((q) => q.fact);
const sorted = (set: SetPick[]): string[] => keys(set).sort();
const asKeys = (...keysIn: string[]): string[] => [...keysIn].sort();

describe('SetPool and SET_RULES', () => {
  it('has the four pools in order, and the rules hold the only 10 and 3 of a set', () => {
    expect(SET_POOLS).toEqual(['solid', 'solid+frontier', 'frontier', 'any']);
    expect(SET_RULES.size).toBe(10);
    expect(SET_RULES.harder).toBe(3);
    expect(SET_RULES.aSitting).toBe(3);
  });
});

describe('poolOf', () => {
  const levels = levelsOf([2], [7, 8]);
  it('is solid when either of its tables is solid', () => {
    expect(poolOf('2x7', levels)).toBe('solid'); // solid and open
    expect(poolOf('2x11', levels)).toBe('solid'); // solid and closed
    expect(poolOf('2x2', levels)).toBe('solid');
  });
  it('is at the frontier when one is open and neither is solid', () => {
    expect(poolOf('7x11', levels)).toBe('frontier');
    expect(poolOf('7x8', levels)).toBe('frontier');
    expect(poolOf('8x8', levels)).toBe('frontier');
  });
  it('is not yet otherwise', () => {
    expect(poolOf('11x12', levels)).toBe('notYet');
    expect(poolOf('0x9', levels)).toBe('notYet');
  });
});

describe('factItem', () => {
  it('makes the fact a question either way round, asked of one table', () => {
    const plain = factItem('4x7', 7, false);
    expect(plain.problem).toBe('4 × 7 = ?');
    expect(plain.answer).toBe('28');
    expect(plain.table).toBe(7);
    expect(factItem('4x7', 7, true).problem).toBe('7 × 4 = ?');
    expect(factItem('4x7', 4, true).table).toBe(4);
    expect(factOf(plain.problem)).toEqual([4, 7]);
    expect(checkAnswer(plain, '28')).toBe(true);
  });
  it('gives a hint that is not the answer, and refuses a table that is not a factor', () => {
    const item = factItem('4x7', 7);
    expect(item.hint.length).toBeGreaterThan(0);
    expect(item.hint).not.toContain(item.answer);
    expect(() => factItem('4x7', 5)).toThrow();
  });
});

describe('pickSet: which facts a pool draws on', () => {
  const levels = levelsOf([1, 2], [5]);
  const solidFacts = new Set([...factsOfTable(1), ...factsOfTable(2)]);
  const frontierFacts = new Set(factsOfTable(5).filter((key) => !solidFacts.has(key)));

  it('Solid only draws only solid facts', () => {
    const set = pick({ levels, pool: 'solid' });
    expect(set).toHaveLength(SET_RULES.size);
    for (const q of set) expect(solidFacts.has(q.fact)).toBe(true);
  });

  it('Frontier only draws only frontier facts', () => {
    const set = pick({ levels, pool: 'frontier' });
    expect(set).toHaveLength(SET_RULES.size);
    for (const q of set) expect(frontierFacts.has(q.fact)).toBe(true);
  });

  it('Solid and frontier gives 7 solid and 3 frontier when both are to hand', () => {
    const set = pick({ levels });
    expect(set).toHaveLength(SET_RULES.size);
    expect(set.filter((q) => solidFacts.has(q.fact))).toHaveLength(SET_RULES.size - SET_RULES.harder);
    expect(set.filter((q) => frontierFacts.has(q.fact))).toHaveLength(SET_RULES.harder);
  });

  it('Solid and frontier gives ten frontier facts when no table is solid', () => {
    const set = pick({ levels: levelsOf([], [1]) });
    expect(set).toHaveLength(SET_RULES.size);
    for (const q of set) expect(poolOf(q.fact, levelsOf([], [1]))).toBe('frontier');
  });

  it('Solid and frontier gives ten solid facts when no table is at the frontier', () => {
    const set = pick({ levels: levelsOf([1, 2]) });
    expect(set).toHaveLength(SET_RULES.size);
    for (const q of set) expect(solidFacts.has(q.fact)).toBe(true);
  });

  it('gives what there is when a pool has fewer facts than a set, and nothing when it has none', () => {
    // only ×12 is open: its 13 facts are all there is, however big the set.
    const lonely = levelsOf([], [12]);
    expect(pick({ levels: lonely, pool: 'frontier', rules: { ...SET_RULES, size: 100 } })).toHaveLength(13);
    expect(pick({ levels: levelsOf([]), pool: 'solid+frontier' })).toEqual([]);
    expect(pick({ levels: levelsOf([], [3]), pool: 'solid' })).toEqual([]);
    expect(pick({ levels: levelsOf([1]), pool: 'frontier' })).toEqual([]);
  });

  it('Any draws from every fact, whatever its tables', () => {
    const set = pick({ levels: levelsOf([]), pool: 'any' });
    expect(set).toHaveLength(SET_RULES.size);
    expect(ALL_FACTS).toHaveLength(91);
  });
});

describe('pickSet: which facts come first', () => {
  const levels = levelsOf([1]);
  const table = factsOfTable(1); // 13 solid facts
  const [a, b, c, d, e, f, g, h, i, j, k, l, m] = table as [string, string, string, string, string, string, string, string, string, string, string, string, string];
  // due: a (4 days over), b (2), c (9): longest overdue is c, then a, then b.
  // no record: d, e. known and not fast: f unasked 20 days, g 5, h 12. fast: i 30 days, j 3, k 9, l 15, m 6.
  const facts: FactRecords = {
    [a]: due(4),
    [b]: due(2),
    [c]: due(9),
    [f]: known(20),
    [g]: known(5),
    [h]: known(12),
    [i]: fast(30),
    [j]: fast(3),
    [k]: fast(9),
    [l]: fast(15),
    [m]: fast(6),
  };
  const first = (size: number) => sorted(pick({ levels, pool: 'solid', facts, rules: { ...SET_RULES, size } }));

  it('puts the due first, the longest overdue first', () => {
    expect(first(1)).toEqual(asKeys(c));
    expect(first(2)).toEqual(asKeys(c, a));
    expect(first(3)).toEqual(asKeys(c, a, b));
  });

  it('then those with no record', () => {
    expect(first(5)).toEqual(asKeys(c, a, b, d, e));
  });

  it('then those known and not fast, the longest unasked first', () => {
    expect(first(6)).toEqual(asKeys(c, a, b, d, e, f));
    expect(first(7)).toEqual(asKeys(c, a, b, d, e, f, h));
    expect(first(8)).toEqual(asKeys(c, a, b, d, e, f, h, g));
  });

  it('then the fast ones, the longest unasked first', () => {
    expect(first(9)).toEqual(asKeys(c, a, b, d, e, f, h, g, i));
    expect(first(11)).toEqual(asKeys(c, a, b, d, e, f, h, g, i, l, k));
    expect(first(13)).toEqual(asKeys(...table));
  });

  it('does not count a fact as due before its day', () => {
    const notYet: FactRecords = { [a]: record(T0 + DAY, T0 - 30 * DAY), [b]: known(1) };
    const set = pick({ levels, pool: 'solid', facts: notYet, rules: { ...SET_RULES, size: 11 } });
    // eleven of the thirteen: the eleven with no record, so neither a nor b
    expect(keys(set)).not.toContain(a);
    expect(keys(set)).not.toContain(b);
  });

  it('puts those answered right before first among frontier facts, then those missed, then those not met', () => {
    const open = levelsOf([], [5]);
    const row = factsOfTable(5);
    const right = row.slice(0, 3);
    const missed = row.slice(3, 6);
    const records: Record<string, FactKnown> = {};
    for (const key of right) records[key] = known(10);
    for (const key of missed) records[key] = { last: [false], review: { step: 0, due: T0 + DAY, lastWhen: T0 - DAY, lapses: 1, rights: 0 } };
    const firstOf = (size: number) => sorted(pick({ levels: open, pool: 'frontier', facts: records, rules: { ...SET_RULES, size } }));
    expect(firstOf(3)).toEqual(asKeys(...right));
    expect(firstOf(6)).toEqual(asKeys(...right, ...missed));
  });

  it('treats a fact he got right once and missed since as missed, not right', () => {
    const open = levelsOf([], [5]);
    const row = factsOfTable(5);
    const records: FactRecords = {
      [row[0]]: { last: [true, false], review: { step: 0, due: T0 + DAY, lastWhen: T0, lapses: 1, rights: 0 } },
      [row[1]]: known(2),
    };
    expect(sorted(pick({ levels: open, pool: 'frontier', facts: records, rules: { ...SET_RULES, size: 1 } }))).toEqual([row[1]]);
  });
});

describe('pickSet: no fact twice, and each asked of one table', () => {
  it('has no fact twice in a set, under any pool and seed', () => {
    for (const pool of SET_POOLS) {
      for (let seed = 0; seed < 12; seed += 1) {
        const set = pick({ levels: levelsOf([1, 2, 5], [10]), pool, seed });
        expect(new Set(keys(set)).size).toBe(set.length);
      }
    }
    const whole = pick({ levels: levelsOf([]), pool: 'any', rules: { ...SET_RULES, size: 500 } });
    expect(whole).toHaveLength(91);
    expect(new Set(keys(whole)).size).toBe(91);
  });

  it('asks a solid fact of a solid table of its two, the later in the school order when both would do', () => {
    const levels = levelsOf([2, 5], [7]);
    const all = pick({ levels, pool: 'solid', rules: { ...SET_RULES, size: 500 } });
    const table = (key: string) => all.find((q) => q.fact === key)?.table;
    expect(table('2x7')).toBe(2); // 7 is open, not solid: the solid table owns the try
    expect(table('5x7')).toBe(5);
    expect(table('2x5')).toBe(5); // both would do: 5 comes later in the school order than 2
    expect(table('2x2')).toBe(2);
    expect(SCHOOL_ORDER.indexOf(5)).toBeGreaterThan(SCHOOL_ORDER.indexOf(2));
  });

  it('asks a frontier fact of an open table, the later in the school order when both would do', () => {
    const levels = levelsOf([2], [7, 8]);
    const all = pick({ levels, pool: 'frontier', rules: { ...SET_RULES, size: 500 } });
    const table = (key: string) => all.find((q) => q.fact === key)?.table;
    expect(table('7x8')).toBe(8);
    expect(table('7x11')).toBe(7); // 11 is closed
    expect(table('3x8')).toBe(8);
    expect(table('8x8')).toBe(8);
  });

  it('treats ×0 as the first in the school order', () => {
    const levels = levelsOf([0, 3]);
    const all = pick({ levels, pool: 'solid', rules: { ...SET_RULES, size: 500 } });
    expect(all.find((q) => q.fact === '0x3')?.table).toBe(3);
  });

  it('under Any, a fact of two closed tables can be picked and carries the later of them', () => {
    const levels = levelsOf([1]);
    const all = pick({ levels, pool: 'any', rules: { ...SET_RULES, size: 500 } });
    const q = all.find((x) => x.fact === '11x12');
    expect(q?.table).toBe(12);
    expect(poolOf('11x12', levels)).toBe('notYet');
    expect(all.find((x) => x.fact === '0x11')?.table).toBe(11);
    expect(all.find((x) => x.fact === '9x11')?.table).toBe(11); // 11 comes after 9 in the school order
    expect(all.find((x) => x.fact === '3x4')?.table).toBe(4); // 4 comes after 3
    expect(all.find((x) => x.fact === '1x12')?.table).toBe(1); // the one solid table of its two
  });

  it('gives each question an item of its table, in the way round the pick says', () => {
    const set = pick({ levels: levelsOf([1, 2], [5]), seed: 3 });
    for (const q of set) {
      const factors = factOf(q.item.problem);
      expect(factors && factKey(factors[0], factors[1])).toBe(q.fact);
      expect(q.item.table).toBe(q.table);
      expect(q.item).toEqual(factItem(q.fact, q.table, q.swapped));
    }
  });
});

describe('pickSet: the seed', () => {
  const levels = levelsOf([1, 2, 5], [10]);
  it('gives the same ten for the same seed', () => {
    expect(pick({ levels, seed: 42 })).toEqual(pick({ levels, seed: 42 }));
  });
  it('gives another order for another seed', () => {
    const orders = new Set<string>();
    for (let seed = 1; seed <= 6; seed += 1) orders.add(keys(pick({ levels, seed })).join());
    expect(orders.size).toBeGreaterThan(1);
    expect(keys(pick({ levels, seed: 1 })).join()).not.toBe(keys(pick({ levels, seed: 2 })).join());
  });
  it('asks some facts one way round and some the other, by the seed', () => {
    const ways = new Set<boolean>();
    for (let seed = 1; seed <= 6; seed += 1) for (const q of pick({ levels, seed })) ways.add(q.swapped);
    expect(ways).toEqual(new Set([true, false]));
  });
  it('does not change a set when only the order of the keys it reads changes', () => {
    const reversed = new Map([...levels].reverse());
    expect(pick({ levels: reversed, seed: 9 })).toEqual(pick({ levels, seed: 9 }));
  });
});

describe('pickSet: other rules', () => {
  it('gives a set of 6 with 2 from the frontier for a size of 6 and 2 harder', () => {
    const levels = levelsOf([1, 2], [5]);
    const rules: SetRules = { size: 6, harder: 2, aSitting: 3 };
    const set = pick({ levels, rules });
    expect(set).toHaveLength(6);
    expect(set.filter((q) => poolOf(q.fact, levels) === 'frontier')).toHaveLength(2);
    expect(set.filter((q) => poolOf(q.fact, levels) === 'solid')).toHaveLength(4);
  });

  it('gives a set of 4 with all 4 harder when the rules say so', () => {
    const levels = levelsOf([1], [2]);
    const set = pick({ levels, rules: { size: 4, harder: 4, aSitting: 1 } });
    expect(set).toHaveLength(4);
    for (const q of set) expect(poolOf(q.fact, levels)).toBe('frontier');
  });
});
