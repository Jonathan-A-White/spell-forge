// tests/unit/family-store.test.ts: the lens over the keep (docs/kestrel-home.md, What is kept, and why nothing moves; mw-9m54psq.25, AC1). The times family's part is the keep's own
// top-level tables, tableTries and tablePath, and its facts the value sf-maths-facts:<id>, exactly as before; any other family's part is the keep's families.<id> and its facts the
// value sf-maths-facts.<id>:<id>. A write to one family leaves the other family's part, and every other field of the keep, deep-equal.
import { describe, expect, it } from 'vitest';
import { TIMES, type MathsFamily } from '../../src/learn/maths';
import { storageKeep, type MathsKept } from '../../src/worlds/maths/maths-store';
import { familyFactStore, familyFactsKey, familyKeep, familyPartOf, withFamilyPart } from '../../src/worlds/maths/family-store';
import { markRows, readTablePath } from '../../src/worlds/maths/table-path-store';
import { noteAnswers, storageFactStore } from '../../src/worlds/maths/fact-store';

/** A made-up family that does not commute: table t, row r is (t + r) − t = r, kept as '<t+r>m<t>'. */
const TAKE: MathsFamily = {
  ...TIMES,
  id: 'take',
  sign: '−',
  code: 'm',
  tables: [0, 1, 2, 3],
  rows: [0, 1, 2],
  order: [1, 2, 3],
  commutes: false,
  fact: (table, row) => ({ left: table + row, right: table, answer: row }),
  hint: () => 'Count back.',
  bites: [[0, 2]],
  picture: undefined,
};

const T0 = Date.UTC(2026, 11, 18, 9, 0, 0);
const ID = 'kid';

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
}

/** A keep with the times tables' progress at the top, a made-up family's under families, and every other field set. */
const KEPT: MathsKept = {
  placement: null,
  tries: { 'times-tables': [true, false] },
  tables: [1, 2, 4],
  tableTries: { '4': [true, true, false] },
  tablePath: { '4': { rows: { '7': 'nearly' }, held: [[0, 3]] } },
  focus: 'times-tables',
  sets: 'solid',
  timing: false,
  focusSince: T0,
  families: { take: { tables: [1], tableTries: { '1': [true] }, tablePath: { '1': { rows: { '2': 'missed' } } } } },
};

const clone = <T>(value: T): T => structuredClone(value);
const without = (kept: MathsKept, ...fields: (keyof MathsKept)[]) => {
  const rest: Partial<MathsKept> = clone(kept);
  for (const field of fields) delete rest[field];
  return rest;
};

describe('the lens over the keep: what a family has kept', () => {
  it("for times is the keep's own top-level tables, tableTries and tablePath", () => {
    expect(familyPartOf(clone(KEPT), TIMES)).toEqual({ tables: [1, 2, 4], tableTries: { '4': [true, true, false] }, tablePath: { '4': { rows: { '7': 'nearly' }, held: [[0, 3]] } } });
  });

  it('for another family is the keep’s families.<id>, and nothing when it has none', () => {
    expect(familyPartOf(clone(KEPT), TAKE)).toEqual({ tables: [1], tableTries: { '1': [true] }, tablePath: { '1': { rows: { '2': 'missed' } } } });
    expect(familyPartOf({ placement: null, tries: {} }, TAKE)).toEqual({});
    expect(familyPartOf({ placement: null, tries: {} }, TIMES)).toEqual({});
  });

  it('a write to times changes the top-level fields alone: the other family and every other field are deep-equal', () => {
    const part = { tables: [1, 2, 4, 5], tableTries: { '4': [true], '5': [false] }, tablePath: { '5': { rows: { '0': 'known' as const } } } };
    const after = withFamilyPart(clone(KEPT), TIMES, part);
    expect(after.tables).toEqual(part.tables);
    expect(after.tableTries).toEqual(part.tableTries);
    expect(after.tablePath).toEqual(part.tablePath);
    expect(after.families).toEqual(KEPT.families);
    expect(without(after, 'tables', 'tableTries', 'tablePath')).toEqual(without(KEPT, 'tables', 'tableTries', 'tablePath'));
    expect(after.families).toBeDefined();
  });

  it('a write to another family changes its families.<id> alone: the top-level fields and every other field are deep-equal', () => {
    const part = { tables: [1, 2], tableTries: { '2': [true] } };
    const after = withFamilyPart(clone(KEPT), TAKE, part);
    expect(after.families).toEqual({ take: part });
    expect(without(after, 'families')).toEqual(without(KEPT, 'families'));
  });

  it('a first write to another family adds families beside the fields the keep had, and leaves no families on a times write', () => {
    const bare: MathsKept = without(KEPT, 'families') as MathsKept;
    const after = withFamilyPart(clone(bare), TAKE, { tables: [1] });
    expect(after.families).toEqual({ take: { tables: [1] } });
    expect(without(after, 'families')).toEqual(bare);
    expect('families' in withFamilyPart(clone(bare), TIMES, { tables: [1] })).toBe(false);
  });

  it('a write leaves no field it was not given: a part with no tablePath removes the family’s tablePath', () => {
    const after = withFamilyPart(clone(KEPT), TIMES, { tables: [1] });
    expect('tablePath' in after).toBe(false);
    expect('tableTries' in after).toBe(false);
    expect(after.families).toEqual(KEPT.families);
  });
});

describe('the lens over a stored keep (localStorage)', () => {
  const stored = (storage: Storage): MathsKept => JSON.parse(storage.getItem(`sf-maths-keep:${ID}`) as string) as MathsKept;

  it('reads and writes the times part at the keep’s top level, and another family’s under families.<id>, in the one value sf-maths-keep:<id>', async () => {
    const storage = new MapStorage();
    storage.setItem(`sf-maths-keep:${ID}`, JSON.stringify(KEPT));
    const keep = storageKeep(ID, storage);

    expect(await familyKeep(keep, TIMES).load()).toEqual(familyPartOf(clone(KEPT), TIMES));
    expect(await familyKeep(keep, TAKE).load()).toEqual(familyPartOf(clone(KEPT), TAKE));

    await familyKeep(keep, TAKE).save({ tables: [1, 2] });
    expect(stored(storage).families).toEqual({ take: { tables: [1, 2] } });
    expect(without(stored(storage), 'families')).toEqual(without(KEPT, 'families'));

    await familyKeep(keep, TIMES).save({ tables: [1, 2, 4, 5], tableTries: KEPT.tableTries, tablePath: KEPT.tablePath });
    expect(stored(storage).tables).toEqual([1, 2, 4, 5]);
    expect(stored(storage).families).toEqual({ take: { tables: [1, 2] } });
    expect(without(stored(storage), 'tables', 'families')).toEqual(without(KEPT, 'tables', 'families'));
  });

  it('a table’s marks written for another family go under its families.<id>.tablePath; the times table of the same number is untouched', async () => {
    const storage = new MapStorage();
    storage.setItem(`sf-maths-keep:${ID}`, JSON.stringify(KEPT));
    const keep = storageKeep(ID, storage);
    await markRows(keep, 4, { '1': 'known' }, TAKE);
    expect(stored(storage).families?.take?.tablePath?.['4']).toEqual({ rows: { '1': 'known' } });
    expect(stored(storage).tablePath).toEqual(KEPT.tablePath);
    expect(await readTablePath(keep, 4, TAKE)).toEqual({ rows: { '1': 'known' } });
    expect(await readTablePath(keep, 4)).toEqual(KEPT.tablePath?.['4']);
  });
});

describe('the lens over the facts: one value for each family', () => {
  it("is sf-maths-facts:<id> for times (the old key) and sf-maths-facts.<family>:<id> for any other", () => {
    expect(familyFactsKey(TIMES, ID)).toBe('sf-maths-facts:kid');
    expect(familyFactsKey(TAKE, ID)).toBe('sf-maths-facts.take:kid');
  });

  it('the times facts store is the old store at the old key; an answer to another family goes to its own value and leaves the times value as it was', async () => {
    const storage = new MapStorage();
    const timesKept = { facts: { '4x7': { last: [true], review: { step: 1, due: T0, lastWhen: T0 - 1, lapses: 0, rights: 1 } } }, times: { '4': { best: { right: 13, of: 13, ms: 40_000 }, runs: [] } } };
    storage.setItem('sf-maths-facts:kid', JSON.stringify(timesKept));
    expect(await familyFactStore(TIMES, ID, storage).load()).toEqual(await storageFactStore(ID, storage).load());

    const take = familyFactStore(TAKE, ID, storage);
    expect(await take.load()).toEqual({ facts: {}, times: {} });
    const changes = await noteAnswers(take, [{ fact: '4m2', right: true, how: 'recalled' }], T0, TAKE);
    expect(changes.map((c) => c.fact)).toEqual(['4m2']);
    expect(Object.keys((JSON.parse(storage.getItem('sf-maths-facts.take:kid') as string) as { facts: object }).facts)).toEqual(['4m2']);
    expect(JSON.parse(storage.getItem('sf-maths-facts:kid') as string)).toEqual(timesKept);
  });
});
