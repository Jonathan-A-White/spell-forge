// tests/unit/meet-pick.test.ts: which facts of a table are new to him and go together (mw-r3lxnc9.9; docs/make-it-stick.md, decision 2): `alike`, the shared
// digit pairs of two facts; who is probably known; and the pick of the least alike, the rusty first. Pure code, on the times family and on one that is not.
import { nextReview } from 'learn-kit/graph';
import { describe, expect, it } from 'vitest';
import { TIMES } from '../../src/learn/maths/families';
import {
  FAST_RULES,
  alike,
  emptyMeets,
  factKey,
  knownBetween,
  marked,
  nextCard,
  noteMeeting,
  pickNew,
  probablyKnown,
  sittingAnswered,
  startSitting,
  type FactKnown,
  type FactRecords,
  type KnownAsk,
  type RowMarks,
  type TableFamily,
} from '../../src/learn/table-family';
import { startCards } from '../../src/worlds/maths/learn-cards';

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

describe('mw-r3lxnc9.28: a row marked missed, red on the table, is not known, though its other table is solid', () => {
  // 3 x 2 missed in Fill, ×2 solid, nothing kept of the fact, and every other row of ×3 known
  const marks: RowMarks = { ...allBut(2), '2': 'missed' };

  it('is picked to be taught', () => {
    expect(pick({ marks })).toEqual([2]);
  });

  it('is not picked with no mark', () => {
    expect(pick({ marks: allBut(2) })).toEqual([]);
  });

  it('is not asked between as a fact he knows, whether or not it is being taught', () => {
    const between = knownBetween(TIMES, 3, { records: {}, marks, solid: SOLID, open: [1, 2, 3, 5, 10], now: 0 });
    const facts = between.map(({ fact }) => fact);
    expect(facts).not.toContain('2x3');
    expect(facts).toContain('1x3');
  });
});

describe('mw-r3lxnc9.43: a row red on the other table of its fact is not known either, and is taught', () => {
  // 2 x 3 missed on ×2 (row 3 there), ×2 solid, nothing kept of the fact: on ×3 it is row 2
  const tableMarks: Record<string, RowMarks> = { '2': { '3': 'missed' } };
  const about = { records: {}, solid: SOLID, learning: [], count: 3, alikeMost: 2 };
  const between = (over: { marks?: RowMarks; tableMarks?: Record<string, RowMarks>; open?: readonly number[] } = {}): string[] =>
    knownBetween(TIMES, 3, { records: {}, solid: SOLID, open: [1, 2, 3, 5, 10], now: 0, tableMarks, ...over }).map(({ fact }) => fact);

  it('is picked to be taught', () => {
    expect(pickNew(TIMES, 3, { ...about, marks: allBut(2), tableMarks })).toEqual([2]);
  });

  it('is picked though its row is known or nearly on this table', () => {
    expect(pickNew(TIMES, 3, { ...about, marks: allBut(), tableMarks })).toEqual([2]);
    expect(pickNew(TIMES, 3, { ...about, marks: { ...allBut(), '2': 'nearly' }, tableMarks })).toEqual([2]);
  });

  it('is not asked between as a fact he knows, whatever this table has marked its row', () => {
    for (const marks of [allBut(2), allBut()]) {
      expect(between({ marks })).not.toContain('2x3');
      expect(between({ marks })).toContain('1x3');
    }
  });

  it('is not among the facts of other tables that fill in, red on that table or on its twin', () => {
    const open = [1, 2, 3, 4];
    // ×1 alone solid: ×3 has two probably-known facts of its own, too few, so the other tables fill in
    const filled = (red: Record<string, RowMarks>): string[] => knownBetween(TIMES, 3, { records: {}, solid: [1], open, now: 0, tableMarks: red }).map(({ fact }) => fact);
    expect(filled({})).toContain('1x4');
    // red on ×4, the table that fills in, and on ×1, its twin
    expect(filled({ '4': { '1': 'missed' } })).not.toContain('1x4');
    expect(filled({ '1': { '4': 'missed' } })).not.toContain('1x4');
  });

  it('is nothing to a family that does not commute: the other table\'s row is another fact', () => {
    const red: Record<string, RowMarks> = { '2': { '3': 'missed' } };
    const picked = pickNew(DIVIDE, 3, { ...about, marks: { ...allBut(), '2': 'known' }, tableMarks: red });
    expect(picked).toEqual([]);
    expect(knownBetween(DIVIDE, 3, { records: {}, marks: { '2': 'known' }, solid: [], open: [3], now: 0, tableMarks: red })).toEqual([{ fact: factKey(DIVIDE, 3, 2), sure: false }]);
  });

  it('is taught in the sitting the cards start', () => {
    const run = startCards(TIMES, { table: 3, records: {}, marks: allBut(2), tableMarks, solid: SOLID, open: [1, 2, 3, 5, 10] }, 0)!;
    expect(run.sitting.taught.map(({ fact }) => fact)).toEqual(['2x3']);
    expect(run.sitting.known.map(({ fact }) => fact)).not.toContain('2x3');
  });
});

describe('mw-r3lxnc9.36: a row marked known or nearly with no record is asked between, though not sure, and is still not taught', () => {
  const marks: RowMarks = { '2': 'known', '4': 'known', '7': 'nearly', '8': 'missed' };
  const between = (records: FactRecords = {}, rowMarks: RowMarks = marks) =>
    knownBetween(TIMES, 3, { records, marks: rowMarks, solid: SOLID, open: [1, 2, 3, 5, 10], now: 0 });
  const unsure = (...facts: string[]) => facts.map((fact) => ({ fact, sure: false }));

  it('is among the known facts, after the probably-known ones and each once', () => {
    // 3 x 2 is probably known and marked: once, in its own place. 3 x 8 is marked missed
    expect(between()).toEqual(unsure(...keys(0, 1, 2, 5, 10, 4, 7)));
  });

  it('comes after the two sure facts that can find him worn out, and before the rest', () => {
    // two sure misses running end a sitting, and an unsure one between them starts the count again
    const had = (last: number): FactKnown => ({ last: [true], review: { step: 1, due: 1, lastWhen: last, lapses: 0, rights: 1 } });
    const facts = between({ '1x1': had(-3), '2x2': had(-2), '5x5': had(-1) });
    expect(facts.slice(5)).toEqual([
      { fact: '1x1', sure: true },
      { fact: '2x2', sure: true },
      ...unsure('3x4', '3x7'),
      { fact: '5x5', sure: true },
    ]);
  });

  it('is not taught', () => {
    const picked = pick({ marks, count: 13 });
    for (const row of [4, 7]) expect(picked).not.toContain(row);
  });

  it('goes by its record when it has one', () => {
    expect(between({ '3x4': record(true), '3x7': record(false) })).toEqual([...unsure(...keys(0, 1, 2, 5, 10)), { fact: '3x4', sure: true }]);
  });

  it('is not asked again as the probably-known fact of its other table', () => {
    // 3 x 4 marked known on ×3, with ×3 solid and ×4 not, is probably known on ×4 too. 3 x 3 was missed, so this table's own are too few and ×4 is read
    const facts = knownBetween(TIMES, 3, { records: { '3x3': record(false) }, marks: { '4': 'known' }, solid: [3], open: [3, 4], now: 0 });
    expect(facts).toEqual(unsure('0x3', '3x4', '0x4'));
  });

  it('is passed by while Learn teaches it: met, its row raised to nearly, and no record yet', () => {
    // 3 x 7 was in for today an hour ago and waits for its check the next day
    const now = 100 * 86_400_000;
    const meets = noteMeeting(emptyMeets(), '3x7', { at: now - 3_600_000, way: 'plain', asks: 3, misses: 0, in: true });
    const knows = { table: 3, records: {}, marks, solid: SOLID, open: [1, 2, 3, 5, 10], meets };
    expect(knownBetween(TIMES, 3, { ...knows, now })).toEqual(unsure(...keys(0, 1, 2, 5, 10, 4)));
    // and so in the sitting the cards start
    expect(startCards(TIMES, knows, now)!.sitting.known).toEqual(unsure(...keys(0, 1, 2, 5, 10, 4)));
  });

  it('is among the known facts in a family that does not commute too', () => {
    expect(knownBetween(DIVIDE, 3, { records: {}, marks: { '2': 'known' }, solid: [], open: [3], now: 0 })).toEqual(unsure(factKey(DIVIDE, 3, 2)));
  });
});

describe('mw-r3lxnc9.60: a met fact with no record is not asked between as a probably-known one', () => {
  const now = 100 * 86_400_000;
  /** Met an hour ago and waiting for its check the next day: no record yet. */
  const met = (fact: string) => noteMeeting(emptyMeets(), fact, { at: now - 3_600_000, way: 'plain', asks: 3, misses: 0, in: true });

  it('is not among the known facts though its twin table is solid', () => {
    // 2 x 3 was met, and ×2 turned solid before its check: its row on ×3 is unmarked, or raised to nearly by the sitting
    for (const marks of [{}, { '2': 'nearly' }] as RowMarks[]) {
      const knows = { table: 3, records: {}, marks, solid: SOLID, open: [1, 2, 3, 5, 10], meets: met('2x3') };
      const facts = knownBetween(TIMES, 3, { ...knows, now }).map(({ fact }) => fact);
      expect(facts).not.toContain('2x3');
      expect(facts).toContain('1x3');
    }
  });

  it('is not among the facts of other tables that fill in', () => {
    // ×1 alone solid: ×3 has too few of its own, so 1 x 4 of the ×4 table fills in unless it is being taught
    const knows = { table: 3, records: {}, solid: [1], open: [1, 2, 3, 4], now };
    expect(knownBetween(TIMES, 3, knows).map(({ fact }) => fact)).toContain('1x4');
    const facts = knownBetween(TIMES, 3, { ...knows, meets: met('1x4') }).map(({ fact }) => fact);
    expect(facts).not.toContain('1x4');
    expect(facts).toContain('0x4');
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

describe('mw-r3lxnc9.13 AC6: the known facts in the order to ask them', () => {
  const DAY = 86_400_000;
  const NOW = 100 * DAY;
  /** A fact at know it, due at `due` days and last answered at `last` days. */
  const had = (due: number, last: number, fast?: boolean): FactKnown => ({
    last: [true],
    review: { step: 1, due: due * DAY, lastWhen: last * DAY, lapses: 0, rights: 1 },
    ...(fast ? { fast: true } : {}),
  });
  const between = (records: FactRecords, open: readonly number[] = [1, 2, 3, 5, 10]) =>
    knownBetween(TIMES, 3, { records, solid: SOLID, open, now: NOW });

  it('gives this table\'s probably-known facts, then the due, then the longest unasked, no fact twice', () => {
    const records = {
      '2x2': had(200, 90),
      '2x5': had(200, 70),
      // due, and answered later than the two above: due comes first
      '5x5': had(99, 95),
      '1x1': had(98, 92, true),
      // in two open tables, once
      '2x10': had(200, 80),
      '2x3': had(200, 85),
      // a miss and a fact of no open table are not known
      '5x7': record(false),
      '7x7': had(1, 1),
    };
    expect(between(records)).toEqual([
      ...['0x3', '1x3', '3x5', '3x10'].map((fact) => ({ fact, sure: false })),
      ...['1x1', '5x5', '2x5', '2x10', '2x3', '2x2'].map((fact) => ({ fact, sure: true })),
    ]);
  });

  it('gives 3 x 0, 3 x 1, 3 x 2, 3 x 5 and 3 x 10 when they have no record', () => {
    expect(between({})).toEqual(keys(0, 1, 2, 5, 10).map((fact) => ({ fact, sure: false })));
  });

  it('gives nothing of a family that does not commute but what its records hold', () => {
    const records = { '6d3': had(1, 1) };
    expect(knownBetween(DIVIDE, 3, { records, solid: [1, 2], open: [1, 2, 3], now: NOW })).toEqual([{ fact: '6d3', sure: true }]);
  });
});

/** The cards of a sitting in which every answer is right: the fact of each, a look card among them. */
function cardsOf(teach: readonly string[], known: readonly KnownAsk[]): string[] {
  let sitting = startSitting({ teach, known });
  const shown: string[] = [];
  for (let card = nextCard(sitting); card.kind !== 'end'; card = nextCard(sitting)) {
    shown.push(card.fact);
    expect(shown.length).toBeLessThan(100);
    sitting = card.kind === 'look' ? marked(sitting, true) : sittingAnswered(sitting, true);
  }
  return shown;
}

/** How often each of some facts is among the cards. */
const times = (shown: readonly string[], facts: readonly KnownAsk[]): number[] => facts.map(({ fact }) => shown.filter((s) => s === fact).length);

describe('mw-r3lxnc9.34 AC1: a child with no solid table and no answers kept is not asked one known fact again and again', () => {
  const open = [1, 2, 3, 4];
  const teach = pickNew(TIMES, 4, { records: {}, marks: {}, solid: [], learning: [], count: 2, alikeMost: 2 }).map((row) => factKey(TIMES, 4, row));
  const known = knownBetween(TIMES, 4, { records: {}, solid: [], open, now: 0 });

  it('asks no known fact more than twice in a sitting of x4 with tables 1 to 4 open', () => {
    const shown = cardsOf(teach, known);
    for (const count of times(shown, known)) expect(count).toBeLessThanOrEqual(2);
  });

  it('asks 4 x 0 first, then the other x0 facts of the tables he has, none as sure', () => {
    expect(known).toEqual(['0x4', '0x1', '0x2', '0x3'].map((fact) => ({ fact, sure: false })));
  });
});

describe('mw-r3lxnc9.34: when the known facts are used up', () => {
  const one: KnownAsk[] = [{ fact: 'k', sure: false }];

  it('asks the only known one twice running only to make the gap of a lone new fact, never three times', () => {
    expect(cardsOf(['A'], one)).toEqual(['A', 'k', 'A', 'k', 'k', 'A', 'k', 'k', 'A']);
  });

  it('puts a fact in for today between before it asks a known one again', () => {
    // three new facts and one known: A is in for today at card 11, so at card 15, when nothing is due, it stands between and k does not
    expect(cardsOf(['A', 'B', 'C'], one)).toEqual(['A', 'k', 'A', 'B', 'k', 'B', 'A', 'C', 'B', 'C', 'A', 'k', 'C', 'B', 'A', 'B', 'C']);
  });
});
