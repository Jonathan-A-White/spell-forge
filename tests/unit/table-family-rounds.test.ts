// mw-9m54psq.4, AC1: the times family's set of 10, timed round and path, frozen from the code before the rounds took a family (src/learn/table-family/
// path.ts, sets.ts and timed.ts). Every expected value below was written from origin/main's code and is not recomputed: the same seed gives the same set
// and the same round, and the same state gives the same next step.
import { describe, expect, it } from 'vitest';
import type { Level, Schedule } from 'learn-kit/graph';
import type { Levels } from 'learn-kit/table';
import * as family from '../../src/learn/table-family';
import type { Piece, RoundsFamily } from '../../src/learn/table-family';
import {
  holdFromRound,
  markCounts,
  nextStep,
  pickSet,
  startTimed,
  tableNeed,
  type FactKnown,
  type FactRecords,
  type SetPool,
  type TablePathState,
} from '../../src/learn/maths';

const T0 = 1_000_000_000_000;
const DAY_MS = 86_400_000;

function levelsOf(solid: number[], frontier: number[]): Levels {
  const levels = new Map<string, Level>();
  for (let table = 0; table <= 12; table += 1) {
    levels.set(tableNeed(table), solid.includes(table) ? 'solid' : frontier.includes(table) ? 'frontier' : 'notYet');
  }
  return levels;
}

const record = (due: number, lastWhen: number, last: boolean[], fast = false): FactKnown => {
  const review: Schedule = { step: 2, due, lastWhen, lapses: 0, rights: 0 };
  return fast ? { last, review, fast: true } : { last, review };
};

const FACTS: FactRecords = {
  '1x3': record(T0 - 3 * DAY_MS, T0 - 9 * DAY_MS, [true]),
  '2x2': record(T0 - 1 * DAY_MS, T0 - 5 * DAY_MS, [true], true),
  '5x7': record(T0 + 5 * DAY_MS, T0 - 2 * DAY_MS, [true]),
  '2x9': record(T0 + 2 * DAY_MS, T0 - 6 * DAY_MS, [false]),
  '3x4': record(T0 + DAY_MS, T0 - 1 * DAY_MS, [true]),
  '4x6': record(T0 + DAY_MS, T0 - 1 * DAY_MS, [false]),
  '4x4': record(T0 + DAY_MS, T0 - 1 * DAY_MS, [false, true]),
  '6x3': record(T0 + DAY_MS, T0 - 1 * DAY_MS, [true]),
};

/** A pick as one line: fact|table|pool|swapped|problem. */
const line = (p: ReturnType<typeof pickSet>[number]): string => `${p.fact}|${p.table}|${p.pool}|${p.swapped ? 'swapped' : 'plain'}|${p.item.problem}`;

describe('the set of 10, frozen (AC1)', () => {
  const levels = levelsOf([1, 2, 5, 10], [3, 4, 6]);
  const FROZEN: Record<string, string[]> = {
    '1 solid': [
      '2x11|2|solid|swapped|2 × 11 = ?',
      '1x5|5|solid|plain|1 × 5 = ?',
      '5x8|5|solid|plain|8 × 5 = ?',
      '6x10|10|solid|plain|6 × 10 = ?',
      '10x10|10|solid|plain|10 × 10 = ?',
      '10x11|10|solid|plain|11 × 10 = ?',
      '1x12|1|solid|plain|12 × 1 = ?',
      '1x3|1|solid|plain|3 × 1 = ?',
      '2x4|2|solid|swapped|2 × 4 = ?',
      '2x2|2|solid|swapped|2 × 2 = ?',
    ],
    '1 solid+frontier': [
      '4x4|4|frontier|swapped|4 × 4 = ?',
      '2x4|2|solid|swapped|2 × 4 = ?',
      '3x4|4|frontier|swapped|4 × 3 = ?',
      '6x10|10|solid|plain|6 × 10 = ?',
      '1x3|1|solid|plain|3 × 1 = ?',
      '10x11|10|solid|plain|11 × 10 = ?',
      '1x12|1|solid|swapped|1 × 12 = ?',
      '2x2|2|solid|plain|2 × 2 = ?',
      '2x11|2|solid|plain|11 × 2 = ?',
      '4x6|6|frontier|swapped|6 × 4 = ?',
    ],
    '1 frontier': [
      '3x11|3|frontier|plain|11 × 3 = ?',
      '3x4|4|frontier|swapped|4 × 3 = ?',
      '6x11|6|frontier|plain|11 × 6 = ?',
      '3x8|3|frontier|plain|8 × 3 = ?',
      '3x12|3|frontier|swapped|3 × 12 = ?',
      '4x4|4|frontier|plain|4 × 4 = ?',
      '4x6|6|frontier|swapped|6 × 4 = ?',
      '3x9|3|frontier|swapped|3 × 9 = ?',
      '4x11|4|frontier|swapped|4 × 11 = ?',
      '6x6|6|frontier|swapped|6 × 6 = ?',
    ],
    '1 any': [
      '0x6|6|frontier|plain|0 × 6 = ?',
      '11x12|12|notYet|plain|11 × 12 = ?',
      '6x7|6|frontier|swapped|6 × 7 = ?',
      '5x12|5|solid|plain|12 × 5 = ?',
      '1x3|1|solid|plain|3 × 1 = ?',
      '4x11|4|frontier|swapped|4 × 11 = ?',
      '6x8|6|frontier|plain|8 × 6 = ?',
      '8x10|10|solid|swapped|10 × 8 = ?',
      '2x2|2|solid|plain|2 × 2 = ?',
      '9x10|10|solid|plain|9 × 10 = ?',
    ],
    '42 solid': [
      '9x10|10|solid|plain|9 × 10 = ?',
      '1x8|1|solid|swapped|1 × 8 = ?',
      '1x10|10|solid|plain|1 × 10 = ?',
      '5x8|5|solid|swapped|5 × 8 = ?',
      '1x3|1|solid|plain|3 × 1 = ?',
      '4x5|5|solid|swapped|5 × 4 = ?',
      '8x10|10|solid|swapped|10 × 8 = ?',
      '2x2|2|solid|swapped|2 × 2 = ?',
      '5x9|5|solid|swapped|5 × 9 = ?',
      '2x4|2|solid|swapped|2 × 4 = ?',
    ],
    '42 solid+frontier': [
      '3x4|4|frontier|plain|3 × 4 = ?',
      '4x5|5|solid|swapped|5 × 4 = ?',
      '4x4|4|frontier|plain|4 × 4 = ?',
      '1x3|1|solid|swapped|1 × 3 = ?',
      '5x9|5|solid|plain|9 × 5 = ?',
      '1x10|10|solid|swapped|10 × 1 = ?',
      '2x2|2|solid|plain|2 × 2 = ?',
      '1x8|1|solid|swapped|1 × 8 = ?',
      '5x8|5|solid|swapped|5 × 8 = ?',
      '4x6|6|frontier|plain|4 × 6 = ?',
    ],
    '42 frontier': [
      '6x8|6|frontier|swapped|6 × 8 = ?',
      '4x11|4|frontier|plain|11 × 4 = ?',
      '3x7|3|frontier|swapped|3 × 7 = ?',
      '0x6|6|frontier|swapped|6 × 0 = ?',
      '0x3|3|frontier|swapped|3 × 0 = ?',
      '3x11|3|frontier|swapped|3 × 11 = ?',
      '3x4|4|frontier|plain|3 × 4 = ?',
      '3x6|6|frontier|plain|3 × 6 = ?',
      '4x6|6|frontier|swapped|6 × 4 = ?',
      '4x4|4|frontier|plain|4 × 4 = ?',
    ],
    '42 any': [
      '0x7|7|notYet|swapped|7 × 0 = ?',
      '4x7|4|frontier|plain|7 × 4 = ?',
      '0x11|11|notYet|swapped|11 × 0 = ?',
      '1x12|1|solid|plain|12 × 1 = ?',
      '2x2|2|solid|swapped|2 × 2 = ?',
      '5x5|5|solid|plain|5 × 5 = ?',
      '1x3|1|solid|plain|3 × 1 = ?',
      '9x11|11|notYet|swapped|11 × 9 = ?',
      '5x6|5|solid|swapped|5 × 6 = ?',
      '8x10|10|solid|swapped|10 × 8 = ?',
    ],
    '2026 solid': [
      '5x10|10|solid|plain|5 × 10 = ?',
      '2x3|2|solid|plain|3 × 2 = ?',
      '1x5|5|solid|plain|1 × 5 = ?',
      '1x3|1|solid|swapped|1 × 3 = ?',
      '6x10|10|solid|plain|6 × 10 = ?',
      '2x10|10|solid|plain|2 × 10 = ?',
      '7x10|10|solid|plain|7 × 10 = ?',
      '5x9|5|solid|plain|9 × 5 = ?',
      '2x2|2|solid|plain|2 × 2 = ?',
      '5x6|5|solid|plain|6 × 5 = ?',
    ],
    '2026 solid+frontier': [
      '1x3|1|solid|swapped|1 × 3 = ?',
      '5x10|10|solid|plain|5 × 10 = ?',
      '1x5|5|solid|plain|1 × 5 = ?',
      '2x3|2|solid|plain|3 × 2 = ?',
      '7x10|10|solid|swapped|10 × 7 = ?',
      '6x10|10|solid|plain|6 × 10 = ?',
      '4x4|4|frontier|plain|4 × 4 = ?',
      '2x2|2|solid|swapped|2 × 2 = ?',
      '3x4|4|frontier|plain|3 × 4 = ?',
      '4x6|6|frontier|plain|4 × 6 = ?',
    ],
    '2026 frontier': [
      '4x4|4|frontier|swapped|4 × 4 = ?',
      '3x11|3|frontier|plain|11 × 3 = ?',
      '4x12|4|frontier|swapped|4 × 12 = ?',
      '3x6|6|frontier|swapped|6 × 3 = ?',
      '4x6|6|frontier|swapped|6 × 4 = ?',
      '6x11|6|frontier|plain|11 × 6 = ?',
      '3x4|4|frontier|plain|3 × 4 = ?',
      '4x11|4|frontier|swapped|4 × 11 = ?',
      '3x7|3|frontier|plain|7 × 3 = ?',
      '6x7|6|frontier|plain|7 × 6 = ?',
    ],
    '2026 any': [
      '3x11|3|frontier|swapped|3 × 11 = ?',
      '2x5|5|solid|swapped|5 × 2 = ?',
      '0x6|6|frontier|swapped|6 × 0 = ?',
      '7x7|7|notYet|plain|7 × 7 = ?',
      '2x2|2|solid|plain|2 × 2 = ?',
      '1x3|1|solid|swapped|1 × 3 = ?',
      '3x3|3|frontier|swapped|3 × 3 = ?',
      '2x6|2|solid|plain|6 × 2 = ?',
      '8x12|12|notYet|plain|8 × 12 = ?',
      '5x5|5|solid|swapped|5 × 5 = ?',
    ],
  };
  it.each(Object.keys(FROZEN))('seed and pool %s gives the frozen set', (name) => {
    const [seed, pool] = name.split(' ');
    const set = pickSet({ pool: pool as SetPool, levels, facts: FACTS, now: T0, seed: Number(seed) });
    expect(set.map(line)).toEqual(FROZEN[name]);
  });

  it('gives the whole item of a pick', () => {
    const first = pickSet({ pool: 'any', levels, facts: FACTS, now: T0, seed: 42 })[0];
    expect(first).toEqual({
      fact: '0x7',
      table: 7,
      pool: 'notYet',
      swapped: true,
      item: {
        problem: '7 × 0 = ?',
        answer: '0',
        hint: 'Skip count by either number, as many jumps as the other number says. Or start from a fact you know and add a group.',
        table: 7,
      },
    });
  });

  it('under Any with only the fours open, a fact of two closed tables is notYet and still comes', () => {
    const set = pickSet({ pool: 'any', levels: levelsOf([], [4]), facts: {}, now: T0, seed: 7 });
    expect(set.map(line)).toEqual([
      '9x9|9|notYet|plain|9 × 9 = ?',
      '2x8|8|notYet|plain|2 × 8 = ?',
      '5x5|5|notYet|plain|5 × 5 = ?',
      '1x10|10|notYet|swapped|10 × 1 = ?',
      '1x12|12|notYet|plain|1 × 12 = ?',
      '6x6|6|notYet|plain|6 × 6 = ?',
      '6x9|9|notYet|plain|6 × 9 = ?',
      '5x8|8|notYet|plain|5 × 8 = ?',
      '3x10|3|notYet|plain|10 × 3 = ?',
      '4x10|4|frontier|swapped|4 × 10 = ?',
    ]);
  });
});

describe('the timed round, frozen (AC1)', () => {
  const FROZEN: Record<string, string[]> = {
    '4 1': [
      '4x10|4|swapped',
      '4x11|4|swapped',
      '1x4|4|swapped',
      '3x4|4|swapped',
      '4x7|4|swapped',
      '4x6|4|swapped',
      '4x4|4|swapped',
      '2x4|4|plain',
      '4x12|4|swapped',
      '4x9|4|swapped',
      '4x5|4|swapped',
      '0x4|4|swapped',
      '4x8|4|plain',
    ],
    '7 42': [
      '2x7|7|plain',
      '7x11|7|swapped',
      '0x7|7|swapped',
      '7x10|7|plain',
      '7x12|7|plain',
      '3x7|7|plain',
      '7x8|7|swapped',
      '4x7|7|swapped',
      '1x7|7|plain',
      '6x7|7|swapped',
      '7x9|7|plain',
      '5x7|7|swapped',
      '7x7|7|swapped',
    ],
    '12 2026': [
      '2x12|12|swapped',
      '12x12|12|swapped',
      '11x12|12|swapped',
      '0x12|12|swapped',
      '10x12|12|swapped',
      '9x12|12|plain',
      '4x12|12|plain',
      '8x12|12|swapped',
      '1x12|12|swapped',
      '6x12|12|swapped',
      '7x12|12|plain',
      '3x12|12|plain',
      '5x12|12|plain',
    ],
    '0 5': [
      '0x3|0|plain',
      '0x1|0|swapped',
      '0x11|0|swapped',
      '0x12|0|swapped',
      '0x7|0|plain',
      '0x10|0|swapped',
      '0x5|0|plain',
      '0x4|0|plain',
      '0x0|0|swapped',
      '0x6|0|swapped',
      '0x2|0|plain',
      '0x9|0|swapped',
      '0x8|0|swapped',
    ],
  };
  it.each(Object.keys(FROZEN))('table and seed %s gives the frozen round', (name) => {
    const [table, seed] = name.split(' ').map(Number);
    const round = startTimed(table as number, seed as number);
    expect(round.asks.map((a) => `${a.fact}|${a.table}|${a.swapped ? 'swapped' : 'plain'}`)).toEqual(FROZEN[name]);
    expect(round).toMatchObject({ table, index: 0, shownAt: null, times: [], missed: [], rules: { awayAt: 3, cap: 20000, keep: 5 } });
  });
});

describe('the next step of a table and what a round holds, frozen (AC1)', () => {
  const STATES: Record<string, TablePathState> = {
    closed: { open: false, solid: false, marks: {}, held: [] },
    fresh: { open: true, solid: false, marks: {}, held: [] },
    fewMissed: { open: true, solid: false, marks: { '2': 'missed', '3': 'known' }, held: [] },
    lotsMissed: { open: true, solid: false, marks: { '1': 'missed', '2': 'missed', '3': 'missed', '4': 'known' }, held: [] },
    heldFirst: { open: true, solid: false, marks: { '0': 'known', '1': 'known', '2': 'known', '3': 'nearly' }, held: [[0, 3]] },
    heldBites: { open: true, solid: false, marks: { '4': 'known', '5': 'missed', '6': 'known' }, held: [[0, 3], [4, 6]] },
    heldTo10: { open: true, solid: false, marks: { '8': 'nearly' }, held: [[0, 10]] },
    wholeHeld: { open: true, solid: false, marks: { '5': 'known' }, held: [[0, 12]] },
    wholeHeldMend: { open: true, solid: false, marks: { '5': 'missed', '9': 'missed' }, held: [[0, 12]] },
    solid: { open: true, solid: true, marks: {}, held: [] },
    solidMend: { open: true, solid: true, marks: { '8': 'missed' }, held: [] },
    fillSeven: { open: true, solid: false, marks: { '7': 'missed', '8': 'missed', '9': 'nearly' }, held: [[0, 6]] },
    drillSeven: { open: true, solid: false, marks: { '7': 'known', '8': 'known', '9': 'missed', '10': 'known' }, held: [[0, 6]] },
  };
  const STEPS: Record<string, unknown> = {
    closed: {kind:'none'},
    fresh: {kind:'learn', piece:[0, 12], rows:[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], mend:false},
    fewMissed: {kind:'fill', piece:[0, 12], rows:[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], mend:false},
    lotsMissed: {kind:'fill', piece:[0, 3], rows:[0, 1, 2, 3], mend:false},
    heldFirst: {kind:'learn', piece:[4, 6], rows:[4, 5, 6], mend:false},
    heldBites: {kind:'fill', piece:[0, 6], rows:[0, 1, 2, 3, 4, 5, 6], mend:false},
    heldTo10: {kind:'learn', piece:[11, 12], rows:[11, 12], mend:false},
    wholeHeld: {kind:'math'},
    wholeHeldMend: {kind:'drill', piece:[5, 9], rows:[5, 9], mend:true},
    solid: {kind:'none'},
    solidMend: {kind:'drill', piece:[8, 8], rows:[8], mend:true},
    fillSeven: {kind:'fill', piece:[7, 10], rows:[7, 8, 9, 10], mend:false},
    drillSeven: {kind:'drill', piece:[7, 10], rows:[7, 8, 9, 10], mend:false},
  };
  const COUNTS: Record<string, unknown> = {
    closed: {known:0, nearly:0, missed:0, fresh:13, held:0, rows:13},
    fresh: {known:0, nearly:0, missed:0, fresh:13, held:0, rows:13},
    fewMissed: {known:1, nearly:0, missed:1, fresh:11, held:0, rows:13},
    lotsMissed: {known:1, nearly:0, missed:3, fresh:9, held:0, rows:13},
    heldFirst: {known:3, nearly:1, missed:0, fresh:9, held:4, rows:13},
    heldBites: {known:2, nearly:0, missed:1, fresh:10, held:7, rows:13},
    heldTo10: {known:0, nearly:1, missed:0, fresh:12, held:11, rows:13},
    wholeHeld: {known:1, nearly:0, missed:0, fresh:12, held:13, rows:13},
    wholeHeldMend: {known:0, nearly:0, missed:2, fresh:11, held:13, rows:13},
    solid: {known:13, nearly:0, missed:0, fresh:0, held:0, rows:13},
    solidMend: {known:12, nearly:0, missed:1, fresh:0, held:0, rows:13},
    fillSeven: {known:0, nearly:1, missed:2, fresh:10, held:7, rows:13},
    drillSeven: {known:3, nearly:0, missed:1, fresh:9, held:7, rows:13},
  };
  it.each(Object.keys(STATES))('the state %s gives the frozen next step and counts', (name) => {
    expect(nextStep(STATES[name] as TablePathState)).toEqual(STEPS[name]);
    expect(markCounts(STATES[name] as TablePathState)).toEqual(COUNTS[name]);
  });

  const allRight = Object.fromEntries(Array.from({ length: 13 }, (_, i) => [String(i), true]));
  it('holds what a full round passes', () => {
    expect(holdFromRound(allRight, [])).toEqual([[0, 12]]);
    expect(holdFromRound({ ...allRight, '5': false }, [])).toEqual([[0, 12]]);
    expect(holdFromRound({ ...allRight, '5': false, '8': false }, [])).toEqual([[0, 6], [11, 12]]);
    expect(holdFromRound({ ...allRight, '1': false, '5': false, '8': false }, [[0, 3]])).toEqual([[0, 3], [11, 12]]);
  });
  it('holds only the pieces every row of which was asked, and never drops one', () => {
    expect(holdFromRound({ '0': true, '1': true, '2': false, '3': true }, [])).toEqual([]);
    expect(
      holdFromRound({ '4': true, '5': true, '6': true, '7': true, '8': true, '9': true, '10': true, '11': true, '12': false }, [[0, 6]]),
    ).toEqual([[0, 6], [7, 10]]);
    expect(holdFromRound({ '0': false }, [[0, 3], [7, 10]])).toEqual([[0, 3], [7, 10]]);
  });
});

// AC2: the same rules for a family that is not times. A made-up one, taking away: tables −1 to −10, each of 11 rows (the answer, 0 to 10), written
// 28 − 4 = 24 as the row 24 of the −4 table; a fact is in one table only. Its bites are its own, 3 + 3 + 5 rows.
const TAKE_BITES: readonly Piece[] = [
  [0, 2],
  [3, 5],
  [6, 10],
];
const ELEVEN = Array.from({ length: 11 }, (_, i) => i);
const TAKE: RoundsFamily = {
  id: 'take',
  sign: '−',
  code: 'm',
  tables: ELEVEN.slice(1),
  rows: ELEVEN,
  order: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  commutes: false,
  fact: (table, row) => ({ left: table + row, right: table, answer: row }),
  hint: () => 'Count back from the first number, as many as the second says.',
  bites: TAKE_BITES,
  rules: { fast: family.FAST_RULES, path: family.PATH_RULES, sets: { size: 8, harder: 2, aSitting: 3 }, timed: { awayAt: 3, cap: 15000, keep: 5 } },
  words: {
    name: 'Take-away tables',
    table: (table) => `The take away ${table} table`,
    short: (table) => `−${table}`,
    said: (table, row) => `${table + row} take away ${table} is ${row}`,
  },
};

describe('a family of 11 rows that does not commute, from the same rules (AC2)', () => {
  const open = (patch: Partial<TablePathState> = {}): TablePathState => ({ open: true, solid: false, marks: {}, held: [], ...patch });

  it('makes its ladder from its own bites and ends on the whole table', () => {
    expect(family.ladderOf(TAKE.bites)).toEqual([[0, 2], [3, 5], [0, 5], [6, 10], [0, 10]]);
    const step = family.nextStep(TAKE, open());
    expect(step).toEqual({ kind: 'learn', piece: [0, 10], rows: ELEVEN, mend: false });
  });

  it('walks the ladder by what is held', () => {
    const first = family.nextStep(TAKE, open({ held: [[0, 2]], marks: { '0': 'known', '1': 'known', '2': 'known' } }));
    expect(first).toMatchObject({ piece: [3, 5], rows: [3, 4, 5] });
    const third = family.nextStep(TAKE, open({ held: [[0, 5]], marks: { '3': 'known' } }));
    expect(third).toMatchObject({ piece: [6, 10], rows: [6, 7, 8, 9, 10] });
    expect(family.nextStep(TAKE, open({ held: [[0, 10]] }))).toEqual({ kind: 'math' });
    expect(family.nextStep(TAKE, open({ open: false }))).toEqual({ kind: 'none' });
  });

  it('counts the rows of the whole table, eleven', () => {
    expect(family.markCounts(TAKE, open({ marks: { '2': 'known', '9': 'missed' }, held: [[0, 2]] }))).toEqual({
      known: 1,
      nearly: 0,
      missed: 1,
      fresh: 9,
      held: 3,
      rows: 11,
    });
  });

  it('holds the pieces of its own ladder a round passes', () => {
    const all = Object.fromEntries(ELEVEN.map((row) => [String(row), true]));
    expect(family.holdFromRound(TAKE, all, [])).toEqual([[0, 10]]);
    expect(family.holdFromRound(TAKE, { ...all, '7': false }, [])).toEqual([[0, 10]]);
    expect(family.holdFromRound(TAKE, { ...all, '7': false, '8': false }, [])).toEqual([[0, 5]]);
    expect(family.holdFromRound(TAKE, { '0': true, '1': true, '2': true, '3': true, '4': true, '5': true }, [])).toEqual([[0, 5]]);
  });

  const levels = (solid: number[], frontier: number[]): Levels =>
    new Map<string, Level>(TAKE.tables.map((t) => [family.needOf(TAKE, t), solid.includes(t) ? 'solid' : frontier.includes(t) ? 'frontier' : 'notYet']));
  const pick = (seed: number, pool: SetPool = 'any') => family.pickSet(TAKE, { pool, levels: levels([1, 2], [3]), facts: {}, now: T0, seed });

  it('picks a set of 10 from its facts, the same for the same seed', () => {
    const a = pick(5);
    expect(a.map(line)).toEqual(pick(5).map(line));
    expect(a).toHaveLength(8);
    expect(new Set(a.map((p) => p.fact)).size).toBe(8);
    for (const p of a) {
      expect(family.allFacts(TAKE)).toContain(p.fact);
      expect(family.tablesOfFact(TAKE, p.fact)).toEqual([p.table]);
      expect(p.item.answer).toBe(String(TAKE.fact(p.table, TAKE.rows.find((row) => family.factKey(TAKE, p.table, row) === p.fact) as number).answer));
      expect(p.item.problem).toMatch(/^\d+ − \d+ = \?$/);
    }
    expect(pick(6).map(line)).not.toEqual(a.map(line));
  });

  it('draws each pool from the tables whose level it is', () => {
    for (const p of pick(3, 'solid')) expect([1, 2]).toContain(p.table);
    for (const p of pick(3, 'frontier')) expect(p.table).toBe(3);
    const mixed = pick(3, 'solid+frontier');
    expect(mixed.filter((p) => p.pool === 'frontier')).toHaveLength(2);
    expect(mixed).toHaveLength(8);
  });

  it('asks each fact of a table once in a timed round, never in the table order, the same for the same seed', () => {
    const inOrder = family.factsOfTable(TAKE, 4);
    expect(inOrder).toHaveLength(11);
    for (let seed = 1; seed <= 30; seed += 1) {
      const round = family.startTimed(TAKE, 4, seed);
      const facts = round.asks.map((a) => a.fact);
      expect([...facts].sort()).toEqual([...inOrder].sort());
      expect(facts).not.toEqual(inOrder);
      expect(facts).not.toEqual([...inOrder].reverse());
      expect(round.asks.every((a) => a.table === 4)).toBe(true);
      expect(round.rules.cap).toBe(15000);
      expect(family.startTimed(TAKE, 4, seed).asks).toEqual(round.asks);
    }
  });
});
