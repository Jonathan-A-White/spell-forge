// mw-9m54psq.3, AC1 and AC2: a child's stored times-table progress is still read after the times tables become a table family (docs/kestrel-home.md, What is kept,
// and why nothing moves). tests/fixtures/maths/kept-0-2-71.json is the three localStorage values of one child as 0.2.71's own writers made them. Every expected
// value below was given by 0.2.71's functions reading that fixture, and is written here by hand so that it cannot drift with the code: a reader that gives
// anything else has lost or changed his progress. Each check runs twice: through 0.2.71's names (now bound to the times family) and through the generic
// functions of src/learn/table-family given TIMES.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Levels } from 'learn-kit/table';
import {
  ALL_FACTS,
  dueCount,
  factKey,
  factLevel,
  levelCounts,
  mathsGraph,
  noteFact,
  tableFastCount,
  tableLevels,
  type FactAnswer,
  type FactKnown,
  type FactLevel,
  type FactRecords,
  type MathsNode,
  type TableKept,
} from '../../src/learn/maths';
import * as family from '../../src/learn/table-family';
import { TIMES } from '../../src/learn/maths/families';
import { triesSolid } from '../../src/learn/solid-rule';
import { storageGraphStore, storageKeep, type MathsKept } from '../../src/worlds/maths/maths-store';
import { markRows, readTablePath } from '../../src/worlds/maths/table-path-store';
import { noteAnswers, storageFactStore, type FactsKept } from '../../src/worlds/maths/fact-store';

interface Fixture {
  profileId: string;
  values: Record<string, unknown>;
}

const FIXTURE = JSON.parse(readFileSync('tests/fixtures/maths/kept-0-2-71.json', 'utf8')) as Fixture;
const ID = FIXTURE.profileId;
const KEEP_KEY = `sf-maths-keep:${ID}`;
const FACTS_KEY = `sf-maths-facts:${ID}`;
const GRAPH_KEY = `sf-maths-graph:${ID}`;

const DAY = 86_400_000;
/** The fixture's day 0: every clock below is a day after it. */
const T0 = Date.UTC(2026, 10, 2, 8, 0, 0);

/** A Storage in memory with the fixture's three values in it, written as localStorage holds them (JSON text). */
class MapStorage implements Storage {
  private readonly map = new Map<string, string>();
  get length(): number {
    return this.map.size;
  }
  clear(): void {
    this.map.clear();
  }
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  key(index: number): string | null {
    return [...this.map.keys()][index] ?? null;
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
  keys(): string[] {
    return [...this.map.keys()];
  }
}

function fixtureStorage(): MapStorage {
  const storage = new MapStorage();
  for (const [key, value] of Object.entries(FIXTURE.values)) storage.setItem(key, JSON.stringify(value));
  return storage;
}

const stored = <T>(storage: Storage, key: string): T => JSON.parse(storage.getItem(key) as string) as T;

/** What a reader of the times tables gives: today's functions, and (after the family) the same read through the times family. */
interface Reader {
  /** The key a table's progress is kept under ('4'). */
  tableKey(table: number): string;
  /** The key a fact is kept under ('4x7'). */
  factKey(a: number, b: number): string;
  allFacts(): readonly string[];
  tableLevels(kept: TableKept): Levels;
  factLevel(known: FactKnown | undefined): FactLevel;
  levelCounts(facts: FactRecords): Record<FactLevel, number>;
  dueCount(facts: FactRecords, now: number): number;
  tableFastCount(table: number, facts: FactRecords): number;
  noteFact(known: FactKnown | undefined, answer: FactAnswer, now: number): FactKnown | undefined;
}

const TODAY: Reader = {
  tableKey: (table) => String(table),
  factKey,
  allFacts: () => ALL_FACTS,
  tableLevels,
  factLevel,
  levelCounts: (facts) => levelCounts(facts),
  dueCount: (facts, now) => dueCount(facts, now),
  tableFastCount,
  noteFact: (known, answer, now) => noteFact(known, answer, now),
};

/** The times family's node rule, read from the graph as 0.2.71 read it. */
const timesRule = (mathsGraph.byId.get(TIMES.nodeId) as MathsNode).solid;

const THROUGH_THE_FAMILY: Reader = {
  tableKey: (table) => family.tableKey(TIMES, table),
  factKey: (a, b) => family.factKey(TIMES, a, b),
  allFacts: () => family.allFacts(TIMES),
  tableLevels: (kept) => family.levelsOf(TIMES, kept, (tries) => triesSolid(tries, timesRule)),
  factLevel: family.factLevel,
  levelCounts: (facts) => family.levelCounts(TIMES, facts),
  dueCount: (facts, now) => family.dueCount(TIMES, facts, now),
  tableFastCount: (table, facts) => family.tableFastCount(TIMES, table, facts),
  noteFact: (known, answer, now) => family.noteFact(TIMES, known, answer, now),
};

const READERS: [string, Reader][] = [
  ['0.2.71 functions', TODAY],
  ['times family', THROUGH_THE_FAMILY],
];

const TABLES = Array.from({ length: 13 }, (_, t) => t);

// ---- what 0.2.71 read from the fixture ----

const TABLE_LEVELS: Record<string, string> = {
  x0: 'frontier',
  x1: 'solid',
  x2: 'solid',
  x3: 'notYet',
  x4: 'notYet',
  x5: 'frontier',
  x6: 'notYet',
  x7: 'notYet',
  x8: 'notYet',
  x9: 'notYet',
  x10: 'notYet',
  x11: 'notYet',
  x12: 'notYet',
};

const OPEN_TABLES = [0, 1, 2, 5];

/** Each table's marks and held pieces; a table not here has none ({}). */
const TABLE_PATHS: Record<string, { rows?: Record<string, string>; held?: [number, number][] }> = {
  '0': { rows: { '1': 'known', '9': 'known' } },
  '1': { rows: { '2': 'known', '5': 'known', '7': 'known', '10': 'known' }, held: [[0, 6], [7, 12]] },
  '2': { rows: { '2': 'known', '3': 'known', '4': 'known', '7': 'nearly', '9': 'known', '11': 'nearly', '12': 'known' }, held: [[0, 4]] },
  '5': { rows: { '4': 'missed', '9': 'nearly', '12': 'known' } },
};

/** The level of each fact that has one other than new: the other 72 of the 91 are new. */
const FACT_LEVELS: Record<string, FactLevel> = {
  '0x1': 'know-it',
  '0x9': 'fast',
  '1x2': 'know-it',
  '1x5': 'know-it',
  '1x7': 'know-it',
  '1x10': 'know-it',
  '2x2': 'know-it',
  '2x4': 'know-it',
  '2x7': 'look-again',
  '2x9': 'know-it',
  '2x12': 'know-it',
  '3x4': 'fast',
  '4x7': 'know-it',
  '5x9': 'look-again',
  '5x12': 'know-it',
  '6x7': 'fast',
  '6x8': 'know-it',
  '7x9': 'look-again',
  '12x12': 'look-again',
};

/** Every record, field for field: the answers from memory, the review schedule, the times and the fast mark. */
const RECORDS: Record<string, FactKnown> = {
  '1x5': { last: [true], review: { step: 0, due: 1793692800000, lastWhen: 1793606400000, lapses: 0, rights: 1 } },
  '1x10': { last: [true], review: { step: 0, due: 1793692860000, lastWhen: 1793606460000, lapses: 0, rights: 1 } },
  '1x2': { last: [true], review: { step: 0, due: 1793692920000, lastWhen: 1793606520000, lapses: 0, rights: 1 } },
  '1x7': { last: [true], review: { step: 0, due: 1793692980000, lastWhen: 1793606580000, lapses: 0, rights: 1 } },
  '2x2': { last: [true], review: { step: 0, due: 1793779200000, lastWhen: 1793692800000, lapses: 0, rights: 1 } },
  '2x7': { last: [false], review: { step: 0, due: 1793779260000, lastWhen: 1793692860000, lapses: 1, rights: 0 } },
  '2x12': { last: [true], review: { step: 0, due: 1793779380000, lastWhen: 1793692980000, lapses: 0, rights: 1 } },
  '2x4': { last: [true], review: { step: 0, due: 1793779440000, lastWhen: 1793693040000, lapses: 0, rights: 1 } },
  '2x9': { last: [true], review: { step: 0, due: 1793779500000, lastWhen: 1793693100000, lapses: 0, rights: 1 } },
  '5x12': { last: [true], review: { step: 0, due: 1793865600000, lastWhen: 1793779200000, lapses: 0, rights: 1 } },
  '5x9': { last: [false], review: { step: 0, due: 1793865720000, lastWhen: 1793779320000, lapses: 1, rights: 0 } },
  '0x9': { last: [true, true, true], review: { step: 1, due: 1794643200000, lastWhen: 1794384000000, lapses: 0, rights: 0 }, ms: [3800, 3700], fast: true },
  '0x1': { last: [true], review: { step: 0, due: 1793865660000, lastWhen: 1793779260000, lapses: 0, rights: 1 } },
  '3x4': { last: [true, true], review: { step: 1, due: 1794124800000, lastWhen: 1793865600000, lapses: 0, rights: 0 }, ms: [3100, 2900], fast: true },
  '4x7': { last: [true, true, true], review: { step: 1, due: 1794211200000, lastWhen: 1793952000000, lapses: 0, rights: 0 }, ms: [9000] },
  '6x8': { last: [false, true], review: { step: 0, due: 1794211200000, lastWhen: 1794124800000, lapses: 1, rights: 1 } },
  '7x9': { last: [false], review: { step: 0, due: 1793952000000, lastWhen: 1793865600000, lapses: 1, rights: 0 } },
  '6x7': { last: [true, true, true], review: { step: 1, due: 1794211200000, lastWhen: 1793952000000, lapses: 0, rights: 0 }, ms: [4000, 4400, 7000], fast: true },
  '12x12': { last: [true, true, false], review: { step: 0, due: 1794211200000, lastWhen: 1794124800000, lapses: 1, rights: 0 } },
};

const LEVEL_COUNTS: Record<FactLevel, number> = { new: 72, 'look-again': 4, 'know-it': 12, fast: 3 };

/** How many facts are due, by the day after T0. */
const DUE_BY_DAY: Record<number, number> = { 0: 0, 3: 10, 5: 13, 7: 18, 20: 19 };

/** How many of each table's 13 facts are fast (none of the tables is fast). */
const FAST_IN_TABLE = [1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 0, 0, 0];

/** Each timed table's best round. */
const BEST: Record<string, { right: number; of: number; ms: number; at: number }> = {
  '2': { right: 12, of: 13, ms: 58000, at: 1794038700000 },
  '5': { right: 9, of: 13, ms: 70000, at: 1794125340000 },
};

describe.each(READERS)('the stored progress of 0.2.71, read through the %s (AC1)', (_name, reader) => {
  it('the fixture holds the three values, at their keys', () => {
    expect(Object.keys(FIXTURE.values).sort()).toEqual([FACTS_KEY, GRAPH_KEY, KEEP_KEY].sort());
  });

  it('gives each table its level, and the open tables', async () => {
    const kept = await storageKeep(ID, fixtureStorage()).load();
    expect(kept.tables).toEqual(OPEN_TABLES);
    expect(Object.fromEntries(reader.tableLevels(kept))).toEqual(TABLE_LEVELS);
  });

  it('gives each table its marks and held pieces', async () => {
    const keep = storageKeep(ID, fixtureStorage());
    const kept = await keep.load();
    for (const table of TABLES) {
      const expected = TABLE_PATHS[String(table)] ?? {};
      expect(await readTablePath(keep, table), `x${table}`).toEqual(expected);
      expect(kept.tablePath?.[reader.tableKey(table)] ?? {}, `x${table}`).toEqual(expected);
    }
  });

  it('keeps the focus and the settings', async () => {
    const kept = await storageKeep(ID, fixtureStorage()).load();
    expect(kept.focus).toBe('times-tables');
    expect(kept.focusSince).toBe(T0 + 3 * DAY);
    expect(kept.sets).toBe('frontier');
    expect(kept.timing).toBe(false);
  });

  it('gives each of the 91 facts its level, under the same keys', async () => {
    const { facts } = await storageFactStore(ID, fixtureStorage()).load();
    const keys: string[] = [];
    for (let a = 0; a <= 12; a += 1) for (let b = a; b <= 12; b += 1) keys.push(`${a}x${b}`);
    expect([...reader.allFacts()]).toEqual(keys);
    for (const key of keys) expect(reader.factLevel(facts[key]), key).toBe(FACT_LEVELS[key] ?? 'new');
    expect(reader.levelCounts(facts)).toEqual(LEVEL_COUNTS);
  });

  it('gives each record its review schedule field for field, its times and its fast mark', async () => {
    const { facts } = await storageFactStore(ID, fixtureStorage()).load();
    expect(Object.keys(facts).sort()).toEqual(Object.keys(RECORDS).sort());
    for (const [key, record] of Object.entries(RECORDS)) {
      const read = facts[key];
      expect(read, key).toBeDefined();
      for (const field of ['step', 'due', 'lastWhen', 'lapses', 'rights'] as const) expect(read.review[field], `${key} ${field}`).toBe(record.review[field]);
      expect(read.last, key).toEqual(record.last);
      expect(read.ms, key).toEqual(record.ms);
      expect(read.fast, key).toBe(record.fast);
    }
    for (const table of TABLES) expect(reader.tableFastCount(table, facts), `x${table}`).toBe(FAST_IN_TABLE[table]);
  });

  it('gives the same count due at fixed clocks', async () => {
    const { facts } = await storageFactStore(ID, fixtureStorage()).load();
    for (const [day, due] of Object.entries(DUE_BY_DAY)) expect(reader.dueCount(facts, T0 + Number(day) * DAY), `day ${day}`).toBe(due);
  });

  it('gives each table its best time', async () => {
    const { times } = await storageFactStore(ID, fixtureStorage()).load();
    for (const table of TABLES) expect(times[reader.tableKey(table)]?.best, `x${table}`).toEqual(BEST[String(table)]);
  });
});

describe.each(READERS)('one answer and one mark written through the %s (AC2)', (_name, reader) => {
  it('stays under the same keys and leaves every other record as it was', async () => {
    const storage = fixtureStorage();
    const facts = storageFactStore(ID, storage);
    const keep = storageKeep(ID, storage);
    const now = T0 + 10 * DAY;
    const answer: FactAnswer = { fact: reader.factKey(7, 4), right: true, how: 'recalled' };
    expect(answer.fact).toBe('4x7');
    expect(reader.tableKey(4)).toBe('4');

    const before = await facts.load();
    const written = reader.noteFact(before.facts[answer.fact], answer, now);
    await facts.save({ ...before, facts: { ...before.facts, [answer.fact]: written as FactKnown } });
    await markRows(keep, 4, { '7': 'known' });

    expect(storage.keys().sort()).toEqual([FACTS_KEY, GRAPH_KEY, KEEP_KEY].sort());
    const was = FIXTURE.values as Record<string, unknown>;
    const factsNow = stored<FactsKept>(storage, FACTS_KEY);
    const factsWas = was[FACTS_KEY] as FactsKept;
    expect(Object.keys(factsNow).sort()).toEqual(['facts', 'times']);
    expect(factsNow.times).toEqual(factsWas.times);
    for (const key of Object.keys(factsWas.facts)) if (key !== '4x7') expect(factsNow.facts[key], key).toEqual(factsWas.facts[key]);
    // the answer itself: 0.2.71's own noteFact on the record, under its key
    expect(factsNow.facts['4x7']).toEqual(noteFact(RECORDS['4x7'], { fact: '4x7', right: true, how: 'recalled' }, now));
    expect(factsNow.facts['4x7'].last).toEqual([true, true, true, true]);
    expect(factsNow.facts['4x7'].review.lastWhen).toBe(now);

    const keptNow = stored<MathsKept>(storage, KEEP_KEY);
    const keptWas = was[KEEP_KEY] as MathsKept;
    expect(keptNow.tablePath?.['4']).toEqual({ rows: { '7': 'known' } });
    expect({ ...keptNow, tablePath: { ...keptNow.tablePath, '4': undefined } }).toEqual({ ...keptWas, tablePath: { ...keptWas.tablePath, '4': undefined } });
    expect(stored(storage, GRAPH_KEY)).toEqual(was[GRAPH_KEY]);
    expect(await storageGraphStore(ID, storage).entries()).toEqual(new Map(was[GRAPH_KEY] as [string, unknown][]));
  });

  it('through the app writer noteAnswers too, under the same keys', async () => {
    const storage = fixtureStorage();
    const now = T0 + 10 * DAY;
    await noteAnswers(storageFactStore(ID, storage), [{ fact: reader.factKey(4, 7), right: false, how: 'recalled' }], now);
    expect(storage.keys().sort()).toEqual([FACTS_KEY, GRAPH_KEY, KEEP_KEY].sort());
    const factsNow = stored<FactsKept>(storage, FACTS_KEY);
    const factsWas = (FIXTURE.values as Record<string, FactsKept>)[FACTS_KEY];
    for (const key of Object.keys(factsWas.facts)) if (key !== '4x7') expect(factsNow.facts[key], key).toEqual(factsWas.facts[key]);
    expect(factsNow.facts['4x7']).toEqual(reader.noteFact(RECORDS['4x7'], { fact: '4x7', right: false, how: 'recalled' }, now));
  });
});
