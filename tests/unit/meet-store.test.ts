// The meetings' own store (docs/make-it-stick.md, decision 6, 'What is kept'): sf-maths-meets:<profileId> beside the facts, and nothing he already has is touched.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MEET_RULES, emptyMeets, noteMeeting, type Meeting, type Meets } from '../../src/learn/table-family';
import { changeMeets, memoryMeetStore, storageMeetStore } from '../../src/worlds/maths';

const TIMES = { id: 'times' };
const DIVIDE = { id: 'divide' };
const KID = 'kid-0-2-71';
const KEY = `sf-maths-meets:${KID}`;

const FIXTURE = JSON.parse(readFileSync('tests/fixtures/maths/kept-0-2-71.json', 'utf8')) as { profileId: string; values: Record<string, unknown> };

/** A Storage in memory that says which keys were read and written. */
class FakeStorage implements Storage {
  readonly data = new Map<string, string>();
  readonly read: string[] = [];
  readonly written: string[] = [];

  get length(): number {
    return this.data.size;
  }
  key(index: number): string | null {
    return [...this.data.keys()][index] ?? null;
  }
  getItem(key: string): string | null {
    this.read.push(key);
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.written.push(key);
    this.data.set(key, value);
  }
  removeItem(key: string): void {
    this.data.delete(key);
  }
  clear(): void {
    this.data.clear();
  }
}

/** A storage with no room: every write throws. */
class FullStorage extends FakeStorage {
  override setItem(): void {
    throw new DOMException('full', 'QuotaExceededError');
  }
}

const meeting = (at: number, more: Partial<Meeting> = {}): Meeting => ({ at, way: 'coins', asks: 3, misses: 1, in: true, ...more });

const taught = (fact: string, at: number) => (meets: Meets) => noteMeeting(meets, fact, meeting(at));

describe('the meetings are kept in a store of their own', () => {
  it('reads back a meeting written through changeMeets', async () => {
    const storage = new FakeStorage();
    await changeMeets(storageMeetStore(KID, TIMES, storage), taught('6x7', 1000));

    const kept = await storageMeetStore(KID, TIMES, storage).load();
    expect(kept.facts['6x7']).toEqual({ meetings: [meeting(1000)], before: 0 });
    expect(kept.sittings).toEqual([1000]);
  });

  it("keeps a fact's before and rest, and how many are taught at once", async () => {
    const storage = new FakeStorage();
    const store = storageMeetStore(KID, TIMES, storage);
    for (let at = 1; at <= MEET_RULES.meetingsKept + 1; at++) await changeMeets(store, taught('6x7', at));
    await changeMeets(store, (meets) => ({ ...meets, atOnce: 3, facts: { ...meets.facts, '6x7': { ...meets.facts['6x7']!, rest: 5000 } } }));

    const kept = await storageMeetStore(KID, TIMES, storage).load();
    expect(kept.facts['6x7']!.meetings).toHaveLength(MEET_RULES.meetingsKept);
    expect(kept.facts['6x7']!.before).toBe(1);
    expect(kept.facts['6x7']!.rest).toBe(5000);
    expect(kept.atOnce).toBe(3);
  });

  it('lands two changes made at once, on a storage store and a memory one', async () => {
    for (const store of [storageMeetStore(KID, TIMES, new FakeStorage()), memoryMeetStore()]) {
      await Promise.all([changeMeets(store, taught('6x7', 1000)), changeMeets(store, taught('7x8', 2000))]);
      expect(Object.keys((await store.load()).facts).sort()).toEqual(['6x7', '7x8']);
    }
  });

  it('goes on after a change that throws', async () => {
    const store = memoryMeetStore();
    const failed = changeMeets(store, () => {
      throw new Error('no');
    });
    const after = changeMeets(store, taught('6x7', 1000));
    await expect(failed).rejects.toThrow('no');
    expect((await after).facts['6x7']).toBeDefined();
  });

  it('writes nothing for a change that changes nothing', async () => {
    const storage = new FakeStorage();
    await changeMeets(storageMeetStore(KID, TIMES, storage), (meets) => meets);
    expect(storage.written).toEqual([]);
  });

  it('keeps the times family at sf-maths-meets:<id> and another at sf-maths-meets.<family>:<id>', async () => {
    const storage = new FakeStorage();
    await changeMeets(storageMeetStore(KID, TIMES, storage), taught('6x7', 1000));
    expect([...storage.data.keys()]).toEqual([KEY]);

    await changeMeets(storageMeetStore(KID, DIVIDE, storage), taught('42/7', 2000));
    expect([...storage.data.keys()]).toEqual([KEY, `sf-maths-meets.divide:${KID}`]);
    expect(Object.keys((await storageMeetStore(KID, TIMES, storage).load()).facts)).toEqual(['6x7']);
    expect(Object.keys((await storageMeetStore(KID, DIVIDE, storage).load()).facts)).toEqual(['42/7']);
  });

  it('leaves what 0.2.71 stored byte for byte as it was, and reads none of it', async () => {
    expect(FIXTURE.profileId).toBe(KID);
    const storage = new FakeStorage();
    const was = Object.entries(FIXTURE.values).map(([key, value]) => [key, JSON.stringify(value)] as const);
    expect(was).toHaveLength(3);
    for (const [key, value] of was) storage.data.set(key, value);

    await changeMeets(storageMeetStore(KID, TIMES, storage), taught('6x7', 1000));
    await changeMeets(storageMeetStore(KID, DIVIDE, storage), taught('42/7', 2000));

    for (const [key, value] of was) expect(storage.data.get(key)).toBe(value);
    const mine = [KEY, `sf-maths-meets.divide:${KID}`];
    expect(storage.written).toEqual(mine);
    expect(storage.read).toEqual(mine);
  });

  it.each([
    ['not JSON', '{nope'],
    ['null', 'null'],
    ['a number', '7'],
    ['a list', '[1,2]'],
    ['another object', '{"tables":{"6":true}}'],
    ['facts that are a list', '{"facts":[1],"atOnce":3,"sittings":[1]}'],
  ])('loads a stored value that is %s as no meetings', async (_what, raw) => {
    const storage = new FakeStorage();
    storage.data.set(KEY, raw);
    expect(await storageMeetStore(KID, TIMES, storage).load()).toEqual(emptyMeets());
  });

  it('drops the parts of a stored value that the rules could not read', async () => {
    const storage = new FakeStorage();
    const good = meeting(1000);
    storage.data.set(
      KEY,
      JSON.stringify({ facts: { '2x2': null, '3x3': { before: 1 }, '6x7': { meetings: [null, 4, good], before: 'x', rest: 'y' } }, atOnce: 'three', sittings: [1000, 'x'] }),
    );
    expect(await storageMeetStore(KID, TIMES, storage).load()).toEqual({ facts: { '6x7': { meetings: [good], before: 0 } }, atOnce: MEET_RULES.atOnce.start, sittings: [1000] });
  });

  it('loses the write, and nothing else, when the storage is full', async () => {
    const store = storageMeetStore(KID, TIMES, new FullStorage());
    await expect(changeMeets(store, taught('6x7', 1000))).resolves.toBeDefined();
    expect(await store.load()).toEqual(emptyMeets());
  });

  it('loads as no meetings when the storage is blocked', async () => {
    const storage = new FakeStorage();
    storage.getItem = () => {
      throw new DOMException('blocked', 'SecurityError');
    };
    expect(await storageMeetStore(KID, TIMES, storage).load()).toEqual(emptyMeets());
  });
});
