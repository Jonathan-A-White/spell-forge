// tests/unit/meet-pick.test.ts: which facts of a table are new to him and go together (mw-r3lxnc9.9; docs/make-it-stick.md, decision 2): `alike`, the shared
// digit pairs of two facts; who is probably known; and the pick of the least alike, the rusty first. Pure code, on the times family and on one that is not.
import { nextReview } from 'learn-kit/graph';
import { describe, expect, it } from 'vitest';
import { TIMES } from '../../src/learn/maths/families';
import { FAST_RULES, alike, pickNew, probablyKnown, type FactKnown, type FactRecords, type RowMarks, type TableFamily } from '../../src/learn/table-family';

/** The division family of table-family.test.ts, as far as a pick reads it: it does not commute. */
const DIVIDE: TableFamily = {
  id: 'divide',
  sign: '÷',
  code: 'd',
  tables: [1, 2, 3, 4],
  rows: [0, 1, 2, 3, 4, 5],
  order: [1, 2, 3, 4],
  commutes: false,
  fact: (table, row) => ({ left: table * row, right: table, answer: row }),
  hint: () => 'Think of the times table of the number you share by.',
  rules: { fast: FAST_RULES },
  words: {
    name: 'Division tables',
    table: (table) => `The ${table} division table`,
    short: (table) => `÷${table}`,
    said: (table, row) => `${table * row} divided by ${table} is ${row}`,
  },
};

const SOLID = [1, 2, 5, 10];
const record = (right: boolean, fast?: boolean): FactKnown => ({ last: [right], review: nextReview(undefined, right, 0), ...(fast ? { fast: true } : {}) });
const keys = (...rows: number[]): string[] => rows.map((row) => (row < 3 ? `${row}x3` : `3x${row}`));

interface About {
  records?: FactRecords;
  marks?: RowMarks;
  solid?: readonly number[];
  learning?: readonly string[];
  count?: number;
}
/** A pick of the ×3 table as the cards ask for it: three, none alike more than 2, with ×1, ×2, ×5 and ×10 solid. */
const pick = ({ records = {}, marks = {}, solid = SOLID, learning = [], count = 3 }: About = {}): number[] =>
  pickNew(TIMES, 3, { records, marks, solid, learning, count, alikeMost: 2 });
/** Marks that leave exactly `left` of the rows. */
const allBut = (...left: number[]): RowMarks => Object.fromEntries(TIMES.rows.filter((row) => !left.includes(row)).map((row) => [String(row), 'known' as const]));

describe('AC1: alike, the pairs of different digits two facts share', () => {
  it.each([
    ['3x4', '3x7', 3],
    ['3x4', '3x8', 3],
    ['4x7', '4x8', 3],
    ['3x4', '3x6', 1],
    ['3x6', '3x9', 0],
    ['7x8', '3x8', 0],
  ])('%s and %s share %i', (a, b, shared) => {
    expect(alike(TIMES, a, b)).toBe(shared);
    expect(alike(TIMES, b, a)).toBe(shared);
  });
});

describe('who is probably known', () => {
  const known = (row: number, records: FactRecords = {}): boolean => probablyKnown(TIMES, 3, row, { records, solid: SOLID });

  it('is a fact with no record whose other table is solid, or is not in the order tables open in', () => {
    expect(TIMES.rows.filter((row) => known(row))).toEqual([0, 1, 2, 5, 10]);
  });

  it('is not a fact with a record, which says what it says', () => {
    expect(known(2, { '2x3': record(false) })).toBe(false);
  });

  it('is no fact of a family that does not commute: there is no twin', () => {
    expect(probablyKnown(DIVIDE, 3, 1, { records: {}, solid: [1, 2] })).toBe(false);
  });
});

describe('AC2: the least alike are picked', () => {
  it('for ×3 takes 3 × 3, 3 × 4 and 3 × 6, and never a fact of a solid table', () => {
    expect(pick()).toEqual([3, 4, 6]);
    const all = pick({ count: 13 });
    for (const row of [0, 1, 2, 5, 10]) expect(all).not.toContain(row);
  });

  it('with those being learned, holds two: 3 × 9 and 3 × 11', () => {
    expect(pick({ learning: keys(3, 4, 6) })).toEqual([9, 11]);
  });

  it('never picks a fact being learned', () => {
    expect(pick({ learning: keys(3), count: 13 })).not.toContain(3);
  });
});

describe('AC3: all too alike', () => {
  it('takes the lowest score alone when every candidate is passed over', () => {
    expect(pick({ marks: allBut(7, 8), learning: keys(4), count: 2 })).toEqual([7]);
  });
});

describe('AC4: the rusty first, the known never', () => {
  it('picks a fact to look again before a new one, though it is more alike', () => {
    expect(pick({ records: { '3x12': record(false) }, count: 1 })).toEqual([12]);
    expect(pick({ records: { '3x8': record(false) }, learning: keys(3), count: 2 })[0]).toBe(8);
  });

  it('never picks a fact at know it or fast, a row marked known or nearly; a row marked missed is one', () => {
    const records = { '3x3': record(true), '3x4': record(true, true) };
    const picked = pick({ records, marks: { '6': 'known', '7': 'nearly', '8': 'missed' }, count: 13 });
    for (const row of [3, 4, 6, 7]) expect(picked).not.toContain(row);
    expect(picked).toContain(8);
  });

  it('is empty when there is no candidate', () => {
    expect(pick({ marks: allBut() })).toEqual([]);
  });

  it('picks of a family that is not times', () => {
    const picked = pickNew(DIVIDE, 4, { records: {}, marks: {}, solid: [1], learning: [], count: 3, alikeMost: 2 });
    expect(picked.length).toBeGreaterThan(0);
    for (const row of picked) expect(DIVIDE.rows).toContain(row);
  });
});
