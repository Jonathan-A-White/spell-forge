// A backup of a child holds what the app keeps for them in localStorage (maths and spelling path), and a restore on a new
// phone gives it back (mw-r3lxnc9.6).
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { db } from '../../src/data/db';
import { exportProfile, importProfile, parseExportJson } from '../../src/data/import-export';
import { profileRepo, wordListRepo } from '../../src/data/repositories';
import type { ExportPayload, ImportStrategy } from '../../src/contracts/types';

const STRATEGIES: ImportStrategy[] = ['merge', 'replace'];

let id: string;

/** What the app keeps for one child, as it keeps it: raw strings under keys that end in the child's id. */
const childValues = (profileId: string): Record<string, string> => ({
  [`sf-maths-keep:${profileId}`]: '{"tables":[2,5],"tableTries":{"2":3}}',
  [`sf-maths-graph:${profileId}`]: '{"nodes":{"add-10":{"state":"solid","at":"2026-12-01T10:00:00.000Z"}}}',
  [`sf-maths-facts:${profileId}`]: '{"facts":{"2x3":{"step":2}},"times":{"2":[41000]}}',
  [`sf-maths-facts.adds:${profileId}`]: '{"facts":{"3+4":{"step":1}}}',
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
