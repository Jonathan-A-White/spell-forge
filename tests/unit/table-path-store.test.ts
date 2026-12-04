// mw-g2cslw4.41, AC1: the keep holds each table's marks and held pieces (MathsKept.tablePath), read and written in one place (table-path-store.ts). An old keep with no
// tablePath reads as every row new and nothing held; a write changes one table's entry and nothing else.
import { describe, expect, it } from 'vitest';
import { memoryKeep, storageKeep, type MathsKept } from '../../src/worlds/maths';
import { addHeldPieces, markRows, readTablePath, withMarks } from '../../src/worlds/maths/table-path-store';

/** A Storage over a Map, shared by two keeps. */
function fakeStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (key) => map.get(key) ?? null,
    key: (i) => [...map.keys()][i] ?? null,
    removeItem: (key) => void map.delete(key),
    setItem: (key, value) => void map.set(key, value),
  };
}

const TODAYS: MathsKept = { placement: null, tries: { 'times-tables': [true, false] }, tables: [3, 4], tableTries: { 3: [true, true], 4: [false] } };

describe('a keep in today\'s shape', () => {
  it('reads as every row new and nothing held', async () => {
    const keep = memoryKeep(TODAYS);
    expect(await readTablePath(keep, 4)).toEqual({});
    expect((await readTablePath(keep, 4)).rows ?? {}).toEqual({});
    expect((await readTablePath(keep, 4)).held ?? []).toEqual([]);
  });

  it('keeps its tables and tableTries as they were across a write', async () => {
    const keep = memoryKeep(TODAYS);
    await markRows(keep, 4, { '3': 'known' });
    await addHeldPieces(keep, 4, [[0, 3]]);
    const after = await keep.load();
    expect(after.tables).toEqual(TODAYS.tables);
    expect(after.tableTries).toEqual(TODAYS.tableTries);
    expect(after.tries).toEqual(TODAYS.tries);
    expect(after.placement).toBeNull();
  });
});

describe('the writers', () => {
  it('marks written for x4 read back through a second storageKeep over the same Storage', async () => {
    const storage = fakeStorage();
    await markRows(storageKeep('kid', storage), 4, { '3': 'known', '7': 'missed' });
    await addHeldPieces(storageKeep('kid', storage), 4, [[0, 6]]);
    expect(await readTablePath(storageKeep('kid', storage), 4)).toEqual({ rows: { '3': 'known', '7': 'missed' }, held: [[0, 6]] });
  });

  it('a write for x4 leaves the entry of x3 as it was', async () => {
    const keep = memoryKeep({ ...TODAYS, tablePath: { '3': { rows: { '2': 'nearly' }, held: [[0, 3]] } } });
    await markRows(keep, 4, { '3': 'known' });
    await addHeldPieces(keep, 4, [[4, 6]]);
    expect(await readTablePath(keep, 3)).toEqual({ rows: { '2': 'nearly' }, held: [[0, 3]] });
  });

  it('two writes one after the other both land', async () => {
    const keep = memoryKeep();
    await markRows(keep, 4, { '3': 'known' });
    await markRows(keep, 4, { '5': 'nearly' });
    await addHeldPieces(keep, 4, [[0, 3]]);
    await addHeldPieces(keep, 4, [[11, 12]]);
    expect(await readTablePath(keep, 4)).toEqual({ rows: { '3': 'known', '5': 'nearly' }, held: [[0, 3], [11, 12]] });
  });

  it('a mark only rises with a right answer and falls with a miss', async () => {
    const keep = memoryKeep();
    await markRows(keep, 4, { '3': 'known' });
    await markRows(keep, 4, { '3': 'nearly' });
    expect((await readTablePath(keep, 4)).rows).toEqual({ '3': 'known' });
    await markRows(keep, 4, { '3': 'missed' });
    expect((await readTablePath(keep, 4)).rows).toEqual({ '3': 'missed' });
  });

  it('a held piece is never removed, and a piece inside another is dropped', async () => {
    const keep = memoryKeep();
    await addHeldPieces(keep, 4, [[0, 3]]);
    await addHeldPieces(keep, 4, [[0, 6]]);
    await addHeldPieces(keep, 4, [[4, 6]]);
    expect((await readTablePath(keep, 4)).held).toEqual([[0, 6]]);
  });
});

describe('withMarks, the pure step the flow uses inside its own save', () => {
  it('returns a new keep with the marks raised and the rest as it was', () => {
    const next = withMarks(TODAYS, 4, { '3': 'known' });
    expect(next.tablePath).toEqual({ '4': { rows: { '3': 'known' } } });
    expect(next.tableTries).toEqual(TODAYS.tableTries);
    expect(TODAYS.tablePath).toBeUndefined();
  });
});
