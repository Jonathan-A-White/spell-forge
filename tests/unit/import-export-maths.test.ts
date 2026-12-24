// A backup of a child holds what the app keeps for them in localStorage (maths and spelling path), and a restore on a new
// phone gives it back (mw-r3lxnc9.6). The same for the Dexie rows of what a child has earned (mw-r3lxnc9.32).
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { db } from '../../src/data/db';
import { BACKED_UP_TABLES, LEFT_OUT_TABLES, exportProfile, importProfile, parseExportJson } from '../../src/data/import-export';
import { profileRepo, wordListRepo } from '../../src/data/repositories';
import { emptyMeets, noteMeeting } from '../../src/learn/table-family';
import { storageGraphStore, storageKeep, storageMeetStore } from '../../src/worlds/maths';
import { familyFactStore } from '../../src/worlds/maths/family-store';
import type { CoinTransaction, CompletedCreature, ExportPayload, ImportStrategy, ThemeProgress } from '../../src/contracts/types';

const STRATEGIES: ImportStrategy[] = ['merge', 'replace'];

let id: string;

/** What the app keeps for one child, as it keeps it: raw strings under keys that end in the child's id. */
const childValues = (profileId: string): Record<string, string> => ({
  [`sf-maths-keep:${profileId}`]: '{"tables":[2,5],"tableTries":{"2":3}}',
  [`sf-maths-graph:${profileId}`]: '{"nodes":{"add-10":{"state":"solid","at":"2026-12-01T10:00:00.000Z"}}}',
  [`sf-maths-facts:${profileId}`]: '{"facts":{"2x3":{"step":2}},"times":{"2":[41000]}}',
  [`sf-maths-facts.adds:${profileId}`]: '{"facts":{"3+4":{"step":1}}}',
  [`sf-maths-meets:${profileId}`]: '{"facts":{"6x7":{"meetings":[],"before":1}},"atOnce":2,"sittings":[1000]}',
  [`sf-maths-meets.adds:${profileId}`]: '{"facts":{},"atOnce":2,"sittings":[]}',
  [`sf-spelling-keep:${profileId}`]: '{"goal":"vowel-teams"}',
  [`sf-spelling-graph:${profileId}`]: '{"nodes":{"cvc":{"state":"solid"}}}',
  [`sf-door-goal:${profileId}`]: '"add-10"',
});

const store = (values: Record<string, string>): void => {
  for (const [key, value] of Object.entries(values)) localStorage.setItem(key, value);
};

const stored = (): Record<string, string> =>
  Object.fromEntries(Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)!).map((key) => [key, localStorage.getItem(key)!]));

/** The backup as the file holds it, read back as the app reads a file. */
const asFile = (payload: ExportPayload): ExportPayload => parseExportJson(JSON.stringify(payload, null, 2));

/** A new phone: no database rows and an empty storage. */
async function newPhone(): Promise<void> {
  await db.delete();
  await db.open();
  localStorage.clear();
}

beforeEach(async () => {
  await newPhone();
  const profile = await profileRepo.create({ name: 'Kid', avatar: 'a', themeId: 't', createdAt: new Date(), settings: {} as never });
  id = profile.id;
});

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('a backup of a child holds their maths and their spelling path', () => {
  it.each(STRATEGIES)('a restore on a new phone gives back the same strings (%s)', async (strategy) => {
    store(childValues(id));
    const file = asFile(await exportProfile(id));
    await newPhone();

    await importProfile(file, strategy);

    expect(stored()).toEqual(childValues(id));
  });

  // mw-r3lxnc9.29: written and read through the stores Math itself uses, so a store that moves its key out of the backup's
  // shape fails here.
  it('a restore gives back what they have shown in Math, as the maths stores read it', async () => {
    const times = { id: 'times' };
    const divide = { id: 'divide' };
    const maths = async () => ({
      graph: [...(await storageGraphStore(id).entries())],
      keep: (await storageKeep(id).load()).tables,
      facts: await familyFactStore(times, id).load(),
      moreFacts: await familyFactStore(divide, id).load(),
      meets: await storageMeetStore(id, times).load(),
      moreMeets: await storageMeetStore(id, divide).load(),
    });
    const meeting = { at: 1000, way: 'coins' as const, asks: 3, misses: 1, in: true };
    await storageGraphStore(id).put('add-10', { state: 'solid' } as never);
    await storageKeep(id).save({ ...(await storageKeep(id).load()), tables: [2, 5] });
    for (const family of [times, divide]) {
      await familyFactStore(family, id).save({ ...(await familyFactStore(family, id).load()), times: { '2': [{ ms: 41000, at: 1000 }] } } as never);
      await storageMeetStore(id, family).save(noteMeeting(emptyMeets(), '6x7', meeting));
    }
    const before = await maths();
    const file = asFile(await exportProfile(id));
    await newPhone();

    await importProfile(file, 'merge');

    expect(Object.keys(stored()).sort()).toEqual(
      ['facts', 'facts.divide', 'graph', 'keep', 'meets', 'meets.divide'].map((name) => `sf-maths-${name}:${id}`).sort(),
    );
    expect(await maths()).toEqual(before);
  });

  it('keeps a store nobody has named yet, by the shape of its key', async () => {
    store({ [`sf-new-thing:${id}`]: 'anything at all' });
    const file = asFile(await exportProfile(id));

    expect(file.localValues).toEqual({ [`sf-new-thing:${id}`]: 'anything at all' });
  });

  it('keeps a bare ISO date as the string it was', async () => {
    store({ [`sf-new-thing:${id}`]: '2026-12-23T10:00:00.000Z' });
    const file = asFile(await exportProfile(id));
    await newPhone();

    await importProfile(file, 'merge');

    expect(localStorage.getItem(`sf-new-thing:${id}`)).toBe('2026-12-23T10:00:00.000Z');
  });

  it('leaves out another child, the phone’s own settings and the note draft', async () => {
    store({
      [`sf-maths-keep:${id}`]: '{}',
      'sf-maths-keep:another-child': '{}',
      'sf-debug-mode': '1',
      'sf-parent-pin': '{}',
      'sf-last-profile': id,
      [`sf-tutor-note-draft:${id}`]: 'half a note',
      [`other-app:${id}`]: 'x',
    });

    const payload = await exportProfile(id);

    expect(Object.keys(payload.localValues ?? {})).toEqual([`sf-maths-keep:${id}`]);
  });

  it.each(STRATEGIES)('the backup wins over what the phone holds (%s)', async (strategy) => {
    store({ [`sf-maths-keep:${id}`]: 'from the backup' });
    const file = asFile(await exportProfile(id));
    store({ [`sf-maths-keep:${id}`]: 'on the phone' });

    await importProfile(file, strategy);

    expect(localStorage.getItem(`sf-maths-keep:${id}`)).toBe('from the backup');
  });

  it('replace takes away the child’s keys the backup does not hold, and merge keeps them', async () => {
    store({ [`sf-maths-keep:${id}`]: 'kept' });
    const file = asFile(await exportProfile(id));
    const extra = { [`sf-spelling-keep:${id}`]: 'since', 'sf-maths-keep:another-child': 'theirs', 'sf-debug-mode': '1', [`sf-tutor-note-draft:${id}`]: 'half' };

    store(extra);
    await importProfile(file, 'merge');
    expect(stored()).toEqual({ [`sf-maths-keep:${id}`]: 'kept', ...extra });

    await importProfile(file, 'replace');
    const left = Object.fromEntries(Object.entries(extra).filter(([key]) => key !== `sf-spelling-keep:${id}`));
    expect(stored()).toEqual({ [`sf-maths-keep:${id}`]: 'kept', ...left });
  });

  it.each(STRATEGIES)('a backup made before this leaves the stored keys as they were (%s)', async (strategy) => {
    await wordListRepo.create({
      profileId: id, name: 'L', language: 'en', testDate: null, createdAt: new Date(), source: 'manual', active: true, archived: false,
    });
    const file = asFile(await exportProfile(id));
    delete file.localValues;
    await newPhone();
    store(childValues(id));

    const result = await importProfile(file, strategy);

    expect(result.listsAdded).toBe(1);
    expect(await wordListRepo.getByProfileId(id)).toHaveLength(1);
    expect(stored()).toEqual(childValues(id));
  });

  it.each(STRATEGIES)('writes no key of another child, of another shape, or with a value that is no string (%s)', async (strategy) => {
    const file = asFile(await exportProfile(id));
    file.localValues = {
      'sf-maths-keep:another-child': 'x',
      'sf-parent-pin': 'x',
      [`other-app:${id}`]: 'x',
      [`sf-maths-keep:${id}x`]: 'x',
      [`sf-tutor-note-draft:${id}`]: 'x',
      [`sf-maths-graph:${id}`]: 7,
      [`sf-door-goal:${id}`]: { goal: 'x' },
      [`sf-spelling-keep:${id}`]: null,
    } as unknown as Record<string, string>;

    await importProfile(file, strategy);

    expect(stored()).toEqual({});
  });

  it.each(STRATEGIES)('a full storage fails the import and changes nothing (%s)', async (strategy) => {
    store({ [`sf-maths-keep:${id}`]: 'from the backup', [`sf-maths-graph:${id}`]: 'from the backup' });
    const file = asFile(await exportProfile(id));
    await newPhone();
    const onPhone = { [`sf-maths-keep:${id}`]: 'on the phone', [`sf-spelling-keep:${id}`]: 'on the phone' };
    store(onPhone);
    const setItem = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key: string, value: string) {
      if (key === `sf-maths-graph:${id}`) throw new DOMException('full', 'QuotaExceededError');
      setItem.call(this, key, value);
    });

    await expect(importProfile(file, strategy)).rejects.toThrow('full');

    expect(stored()).toEqual(onPhone);
    expect(await profileRepo.getById(id)).toBeNull();
  });

  it('a blocked storage fails the import', async () => {
    store({ [`sf-maths-keep:${id}`]: 'from the backup' });
    const file = asFile(await exportProfile(id));
    await newPhone();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });

    await expect(importProfile(file, 'merge')).rejects.toThrow('blocked');
  });
});

const EARNED = ['completedCreatures', 'themeProgress', 'coinTransactions'] as const;

const AT = new Date('2026-12-01T10:00:00.000Z');

/** One row of each earned table for a child, as the app keeps them; `tag` tells two sets apart. */
async function earn(profileId: string, tag: string): Promise<void> {
  await db.completedCreatures.add({
    id: `creature-${tag}`, profileId, themeId: 'dragon-forge', name: 'Ember', completedAt: AT, totalBlocksUsed: 20, level: 3, rarity: 'rare',
    appearance: { bodyShape: 1, primaryColor: 2, accentColor: 3, eyes: 4, mouth: 1, extra: 2 }, packId: 'pack-1',
  });
  await db.themeProgress.add({ id: `${profileId}:${tag}`, profileId, themeId: tag, totalProgress: 7, updatedAt: AT });
  await db.coinTransactions.add({
    id: `coin-${tag}`, profileId, amount: 5, reason: 'mastered', description: 'cat', createdAt: AT, subject: 'spelling', source: `word:${tag}`,
  });
}

const earned = async (): Promise<Record<string, unknown[]>> =>
  Object.fromEntries(await Promise.all(EARNED.map(async (name) => [name, await db.table(name).orderBy('id').toArray()] as const)));

describe('a backup of a child holds what they have earned', () => {
  it.each(STRATEGIES)('a restore on an empty database reads back the same rows, dates as dates (%s)', async (strategy) => {
    await earn(id, 'one');
    const before = await earned();
    const file = asFile(await exportProfile(id));
    await newPhone();

    await importProfile(file, strategy);

    expect(await earned()).toEqual(before);
    expect((await db.completedCreatures.get('creature-one'))?.completedAt).toBeInstanceOf(Date);
    expect((await db.themeProgress.get(`${id}:one`))?.updatedAt).toBeInstanceOf(Date);
    expect((await db.coinTransactions.get('coin-one'))?.createdAt).toBeInstanceOf(Date);
  });

  it('merge adds no second copy of a row on the phone, and leaves the phone’s other rows', async () => {
    await earn(id, 'one');
    const file = asFile(await exportProfile(id));
    await earn(id, 'since');
    await earn('another-child', 'theirs');
    const onPhone = await earned();

    await importProfile(file, 'merge');
    await importProfile(file, 'merge');

    expect(await earned()).toEqual(onPhone);
  });

  it('replace takes away this child’s rows the backup does not hold, and no other child’s', async () => {
    await earn('another-child', 'theirs');
    await earn(id, 'one');
    const file = asFile(await exportProfile(id));
    const inBackup = await earned();
    await earn(id, 'since');

    await importProfile(file, 'replace');

    expect(await earned()).toEqual(inBackup);
  });

  it('replace with a backup of a child who had earned nothing takes away what was earned since', async () => {
    const file = asFile(await exportProfile(id));
    await earn(id, 'since');

    await importProfile(file, 'replace');

    expect(await earned()).toEqual({ completedCreatures: [], themeProgress: [], coinTransactions: [] });
  });

  it.each(STRATEGIES)('writes no row of another child from the file (%s)', async (strategy) => {
    await earn('another-child', 'theirs');
    const theirs = await earned();
    const file = asFile(await exportProfile(id));
    file.completedCreatures = theirs.completedCreatures.map((row) => ({ ...(row as CompletedCreature), name: 'from the file' }));
    file.themeProgress = theirs.themeProgress.map((row) => ({ ...(row as ThemeProgress), totalProgress: 99 }));
    file.coinTransactions = theirs.coinTransactions.map((row) => ({ ...(row as CoinTransaction), amount: 99 }));

    await importProfile(file, strategy);

    expect(await earned()).toEqual(theirs);
  });

  it.each(STRATEGIES)('a backup made before this touches none of these tables (%s)', async (strategy) => {
    await wordListRepo.create({
      profileId: id, name: 'L', language: 'en', testDate: null, createdAt: new Date(), source: 'manual', active: true, archived: false,
    });
    const file = asFile(await exportProfile(id));
    for (const name of EARNED) delete file[name];
    await earn(id, 'one');
    await earn('another-child', 'theirs');
    const onPhone = await earned();

    const result = await importProfile(file, strategy);

    expect(result.profileId).toBe(id);
    expect(await wordListRepo.getByProfileId(id)).toHaveLength(1);
    expect(await earned()).toEqual(onPhone);
  });
});

describe('no table is forgotten by the backup', () => {
  // db.tables is Dexie's own reading of the stores map in src/data/db.ts.
  const tables = db.tables.map((table) => table.name).sort();

  it('every table is in the backup or in the list of those left out, each with its reason', () => {
    expect([...Object.keys(BACKED_UP_TABLES), ...Object.keys(LEFT_OUT_TABLES)].sort()).toEqual(tables);
    for (const reason of Object.values(LEFT_OUT_TABLES)) expect(reason.trim()).not.toBe('');
  });

  it('a child’s row in every table named as backed up comes back from a backup file', async () => {
    const kept = Object.keys(BACKED_UP_TABLES).filter((name) => name !== 'profiles');
    for (const name of kept) {
      // One row with every date and word field the export or the restore reads; each table keeps it under its own key.
      await db.table(name).put({ id: `row-${name}`, profileId: id, text: 'cat', createdAt: AT, startedAt: AT, testDate: AT });
    }
    const file = asFile(await exportProfile(id));
    await newPhone();

    await importProfile(file, 'replace');

    expect(await db.profiles.get(id)).toBeDefined();
    for (const name of kept) expect(await db.table(name).where('profileId').equals(id).count(), name).toBe(1);
  });
});
