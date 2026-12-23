// mw-9m54psq.3, AC4: the table family (src/learn/table-family, docs/kestrel-home.md, What a table family is) is one model for any operation. A made-up
// second family that does not commute (division: 28 ÷ 4 = 7 is the fact '28d4', in the ÷4 table only) gets its facts, keys, fast time and levels from the
// same functions the times tables do, and the folder imports learn-kit and nothing of the app.
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  FAST_RULES,
  allFacts,
  allTablesSolid,
  dueCount,
  factKey,
  factLevel,
  factsOfTable,
  fastTime,
  levelCounts,
  levelsOf,
  needOf,
  newestTable,
  nextTable,
  noteFact,
  openNext,
  readFact,
  recordTableTry,
  tableFast,
  tableFastCount,
  tableKey,
  tableOf,
  tablesOfFact,
  tidyTables,
  type FactKnown,
  type FactRecords,
  type TableFamily,
} from '../../src/learn/table-family';
import { MATHS_FAMILIES, TIMES } from '../../src/learn/maths/families';
import { ALL_FACTS, TIMES_TABLES, factKey as timesKey } from '../../src/learn/maths';
import { VIEWS } from '../../src/shell/worlds';

const UP_TO_12 = Array.from({ length: 13 }, (_, i) => i);
const ORDER = [1, 2, 5, 10, 3, 4, 6, 7, 8, 9, 11, 12];

/** Division, as data: ÷1 to ÷12, each row the answer (0 to 12), written 28 ÷ 4 = 7. Not the app's: a family made up for this test. */
const DIVIDE: TableFamily = {
  id: 'divide',
  sign: '÷',
  code: 'd',
  tables: ORDER.slice().sort((a, b) => a - b),
  rows: UP_TO_12,
  order: ORDER,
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

const T0 = Date.UTC(2026, 11, 1, 9, 0, 0);
const solid = (tries: readonly boolean[]): boolean => tries.slice(-5).filter(Boolean).length >= 4;

describe('a family that does not commute, from the same functions (AC4)', () => {
  it('keys a fact as its table writes it, and each fact is in one table', () => {
    expect(factKey(DIVIDE, 4, 7)).toBe('28d4');
    expect(factKey(DIVIDE, 7, 4)).toBe('28d7');
    expect(factKey(DIVIDE, 4, 0)).toBe('0d4');
    expect(tableKey(DIVIDE, 4)).toBe('4');
    const all = allFacts(DIVIDE);
    expect(all).toHaveLength(156);
    expect(new Set(all).size).toBe(156);
    expect(all.slice(0, 3)).toEqual(['0d1', '1d1', '2d1']);
    expect(factsOfTable(DIVIDE, 4)).toEqual(UP_TO_12.map((row) => `${4 * row}d4`));
    for (const key of all) expect(tablesOfFact(DIVIDE, key), key).toHaveLength(1);
    expect(tablesOfFact(DIVIDE, '28d4')).toEqual([4]);
    expect(tablesOfFact(DIVIDE, '4d28')).toEqual([]);
  });

  it('times the answer it asks for: think, and a tap for each digit of the answer and for Check', () => {
    expect(fastTime(DIVIDE, 4, 7)).toBe(FAST_RULES.think + 2 * FAST_RULES.tap);
    expect(fastTime(DIVIDE, 12, 12)).toBe(FAST_RULES.think + 3 * FAST_RULES.tap);
    expect(fastTime(DIVIDE, 12, 12, { ...FAST_RULES, think: 1000 })).toBe(1000 + 3 * FAST_RULES.tap);
  });

  it('keeps a record and its level through noteFact and factLevel', () => {
    let known: FactKnown | undefined;
    expect(factLevel(known)).toBe('new');
    known = noteFact(DIVIDE, known, { fact: '28d4', right: true, how: 'recalled' }, T0);
    expect(factLevel(known)).toBe('know-it');
    known = noteFact(DIVIDE, known, { fact: '28d4', right: true, how: 'timed', ms: 3500 }, T0 + 1);
    known = noteFact(DIVIDE, known, { fact: '28d4', right: true, how: 'timed', ms: 3900 }, T0 + 2);
    expect(factLevel(known)).toBe('fast');
    // 7 is one digit: 4000 is the fast time, 4100 is not inside it
    const slow = noteFact(DIVIDE, undefined, { fact: '28d4', right: true, how: 'timed', ms: 4100 }, T0);
    expect(noteFact(DIVIDE, slow, { fact: '28d4', right: true, how: 'timed', ms: 4100 }, T0 + 1)?.fast).toBeUndefined();
    known = noteFact(DIVIDE, known, { fact: '28d4', right: false, how: 'recalled' }, T0 + 3);
    expect(factLevel(known)).toBe('look-again');
    expect(noteFact(DIVIDE, undefined, { fact: '28d4', right: true, how: 'chosen' }, T0)).toBeUndefined();
    expect(() => noteFact(DIVIDE, undefined, { fact: '4x7', right: true, how: 'recalled' }, T0)).toThrow('Not a divide fact: 4x7');
    expect(() => noteFact(DIVIDE, undefined, { fact: '4d28', right: true, how: 'recalled' }, T0)).toThrow();
  });

  it('counts its own facts: levels, the fast tables and what is due', () => {
    const facts: Record<string, FactKnown> = {};
    for (const key of factsOfTable(DIVIDE, 3)) {
      let known = noteFact(DIVIDE, undefined, { fact: key, right: true, how: 'timed', ms: 1000 }, T0);
      known = noteFact(DIVIDE, known, { fact: key, right: true, how: 'timed', ms: 1000 }, T0 + 1);
      facts[key] = known as FactKnown;
    }
    const records: FactRecords = facts;
    expect(levelCounts(DIVIDE, records)).toEqual({ new: 143, 'look-again': 0, 'know-it': 0, fast: 13 });
    expect(tableFastCount(DIVIDE, 3, records)).toBe(13);
    expect(tableFast(DIVIDE, 3, records)).toBe(true);
    // in a family that commutes, ×3's facts are ×4's too; here none of ÷3's is ÷4's
    expect(tableFastCount(DIVIDE, 4, records)).toBe(0);
    expect(dueCount(DIVIDE, records, T0)).toBe(0);
    expect(dueCount(DIVIDE, records, T0 + 400 * 86_400_000)).toBe(13);
  });

  it('opens its tables in its own order, and reads its levels as a table', () => {
    expect(tidyTables(DIVIDE, [0, 4, 2, 4, 13, 2.5])).toEqual([2, 4]);
    expect(newestTable(DIVIDE, [1, 2, 5])).toBe(5);
    expect(nextTable(DIVIDE, [1, 2])).toBe(5);
    const tries = recordTableTry(DIVIDE, {}, 1, true, 5);
    expect(tries).toEqual({ '1': [true] });
    const solidOne = { '1': [true, true, true, true] };
    expect(openNext(DIVIDE, [1], solidOne, solid)).toEqual([1, 2]);
    expect(allTablesSolid(DIVIDE, [1], solidOne, solid)).toBe(false);
    const levels = levelsOf(DIVIDE, { tables: [1, 2], tableTries: solidOne }, solid);
    expect(levels.get('d1')).toBe('solid');
    expect(levels.get('d2')).toBe('frontier');
    expect(levels.get('d3')).toBe('notYet');
    expect(levels.has('d0')).toBe(false);
    expect(needOf(DIVIDE, 4)).toBe('d4');
  });

  it('is a learn-kit table, its rows written as the family writes a fact', () => {
    const table = tableOf(DIVIDE, 4);
    expect(table.id).toBe('divide-table-4');
    expect(table.name).toBe('The 4 division table');
    expect(table.rows).toHaveLength(13);
    expect(table.rows[7]).toEqual({ label: '28 ÷ 4', cells: [{ form: '7', needs: ['d4'] }] });
    expect(readFact(DIVIDE, '28 ÷ 4 = ?')).toEqual([28, 4]);
    expect(readFact(DIVIDE, '144 ÷ 12 = ?')).toEqual([144, 12]);
    expect(readFact(DIVIDE, '4 ÷ 28 = ?')).toBeNull();
    expect(readFact(DIVIDE, '4 × 7 = ?')).toBeNull();
  });
});

describe('the times tables are the first family', () => {
  it('TIMES is the data of today, bound to its node and its view', () => {
    expect(TIMES.id).toBe('times');
    expect(TIMES.sign).toBe('×');
    expect(TIMES.code).toBe('x');
    expect(TIMES.nodeId).toBe(TIMES_TABLES);
    expect(TIMES.view).toBe('times-tables');
    expect(VIEWS.map((v) => v.id as string)).toContain(TIMES.view);
    expect(MATHS_FAMILIES).toEqual([TIMES]);
    expect(TIMES.commutes).toBe(true);
    expect(factKey(TIMES, 7, 4)).toBe('4x7');
    expect(allFacts(TIMES)).toEqual(ALL_FACTS);
    expect(allFacts(TIMES)).toHaveLength(91);
    expect(tablesOfFact(TIMES, '4x7')).toEqual([4, 7]);
    expect(tablesOfFact(TIMES, '4x4')).toEqual([4]);
    expect(timesKey(12, 3)).toBe(factKey(TIMES, 12, 3));
    expect(TIMES.words.said(4, 7)).toBe('4 times 7 is 28');
    expect(TIMES.words.short(4)).toBe('×4');
  });
});

describe('the folder imports learn-kit and nothing of the app (AC4)', () => {
  const DIR = 'src/learn/table-family';
  const files = readdirSync(DIR).filter((name) => /\.tsx?$/.test(name));

  it('has the files of the design', () => {
    expect(files.sort()).toEqual(['facts.ts', 'family.ts', 'grid.ts', 'index.ts', 'meet-pick.ts', 'meet-sitting.ts', 'meet.ts', 'open.ts', 'path.ts', 'sets.ts', 'timed.ts']);
  });

  it.each(files)('%s imports only learn-kit and the folder itself', (name) => {
    const source = readFileSync(`${DIR}/${name}`, 'utf8');
    const specifiers = [...source.matchAll(/(?:^|\s)(?:import|export)\b[^'"]*?\bfrom\s*['"]([^'"]+)['"]|(?:^|\s)import\s*['"]([^'"]+)['"]|\bimport\(\s*['"]([^'"]+)['"]\s*\)/g)].map(
      (m) => m[1] ?? m[2] ?? m[3],
    );
    for (const spec of specifiers) expect(/^learn-kit(\/|$)/.test(spec) || /^\.\/[^/]+$/.test(spec), `${name} imports ${spec}`).toBe(true);
  });
});
