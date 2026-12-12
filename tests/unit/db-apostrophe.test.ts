// Words stored before the editor kept apostrophes straight (mw-o3u8b4u) hold a curly one the on-screen
// keyboard cannot type: a database upgrade and a restored backup both make them straight (mw-tsuonxz).
import { describe, it, expect, beforeEach } from 'vitest';
import Dexie from 'dexie';
import { db } from '../../src/data/db';
import { exportProfile, importProfile } from '../../src/data/import-export';
import { profileRepo, wordListRepo, wordRepo } from '../../src/data/repositories';
import type { Word } from '../../src/contracts/types';

const word = (id: string, text: string): Word => ({
  id,
  listId: 'l1',
  profileId: 'p1',
  text,
  phonemes: [],
  syllables: [],
  patterns: [],
  imageUrl: null,
  imageCached: false,
  createdAt: new Date('2026-01-15'),
});

beforeEach(async () => {
  db.close();
  await Dexie.delete('SpellForgeDB');
});

describe('a database upgrade straightens stored apostrophes', () => {
  it('rewrites let’s, ‘ and ʼ forms and leaves other words alone', async () => {
    // The old database: version 16, as shipped before the migration.
    const old = new Dexie('SpellForgeDB');
    old.version(16).stores({
      words: 'id, listId, profileId, [profileId+listId], text',
      mnemonicPictures: 'nodeId',
    });
    await old.table('words').bulkAdd([
      word('w1', 'let’s'),
      word('w2', 'donʼt'),
      word('w3', 'it‘s'),
      word('w4', 'cat'),
      word('w5', "can't"),
    ]);
    old.close();

    await db.open();
    const texts = Object.fromEntries((await db.words.toArray()).map((w) => [w.id, w.text]));
    expect(texts).toEqual({ w1: "let's", w2: "don't", w3: "it's", w4: 'cat', w5: "can't" });
    // The text index follows the rewrite.
    expect((await db.words.where('text').equals("let's").toArray()).map((w) => w.id)).toEqual(['w1']);
  });
});

describe('a restored backup straightens stored apostrophes', () => {
  async function backupWithCurly(): Promise<Awaited<ReturnType<typeof exportProfile>>> {
    await db.open();
    const profile = await profileRepo.create({
      name: 'Kid', avatar: 'a', themeId: 't', createdAt: new Date(),
      settings: {} as never,
    });
    const list = await wordListRepo.create({
      profileId: profile.id, name: 'L', language: 'en', testDate: null, createdAt: new Date(),
      source: 'manual', active: true, archived: false,
    });
    const payload = await exportProfile(profile.id);
    payload.words = [{ ...word('w1', 'let’s'), listId: list.id, profileId: profile.id }];
    return payload;
  }

  it('replace stores let’s as let\'s', async () => {
    const payload = await backupWithCurly();
    await importProfile(payload, 'replace');
    expect((await wordRepo.getById('w1'))?.text).toBe("let's");
  });

  it('merge stores let’s as let\'s, new and existing', async () => {
    const payload = await backupWithCurly();
    await importProfile(payload, 'merge');
    expect((await wordRepo.getById('w1'))?.text).toBe("let's");
    payload.words = [{ ...payload.words[0], text: 'it’s' }];
    await importProfile(payload, 'merge');
    expect((await wordRepo.getById('w1'))?.text).toBe("it's");
  });
});
