import { v4 as uuidv4 } from 'uuid';
import { db } from '../db';
import type { WordStats } from '../../contracts/types';

/** A fresh word's stats: never asked, in the 'new' bucket. */
export function newStats(profileId: string, wordId: string): Omit<WordStats, 'id'> {
  return {
    wordId,
    profileId,
    lastAsked: null,
    timesAsked: 0,
    timesWrong: 0,
    timesStruggledRight: 0,
    timesEasyRight: 0,
    consecutiveCorrect: 0,
    consecutiveWrong: 0,
    longestCorrectStreak: 0,
    currentBucket: 'new',
    nextReviewDate: new Date(),
    difficultyScore: 0.5,
    techniqueHistory: [],
  };
}

export const statsRepo = {
  async create(data: Omit<WordStats, 'id'>): Promise<WordStats> {
    const stats: WordStats = { ...data, id: uuidv4() };
    await db.wordStats.add(stats);
    return stats;
  },

  async getById(id: string): Promise<WordStats | null> {
    const stats = await db.wordStats.get(id);
    return stats ?? null;
  },

  async getByWordId(wordId: string): Promise<WordStats | null> {
    const stats = await db.wordStats.where('wordId').equals(wordId).first();
    return stats ?? null;
  },

  async getByProfileAndWord(profileId: string, wordId: string): Promise<WordStats | null> {
    const stats = await db.wordStats.where({ wordId, profileId }).first();
    return stats ?? null;
  },

  async getByProfileId(profileId: string): Promise<WordStats[]> {
    return db.wordStats.where('profileId').equals(profileId).toArray();
  },

  async update(id: string, data: Partial<WordStats>): Promise<WordStats> {
    await db.wordStats.update(id, data);
    const updated = await db.wordStats.get(id);
    if (!updated) throw new Error(`WordStats ${id} not found`);
    return updated;
  },

  async delete(id: string): Promise<void> {
    await db.wordStats.delete(id);
  },

  /**
   * Mends what phones hold from before mw-r3lxnc9.105, where a word's row was written under an id no word has: drops his rows
   * whose word is gone and gives each of his words that has none a new one, all or nothing. It writes only when there is such
   * a row, so a word another writer is between storing and giving its row is not given a second one on a healthy phone.
   */
  async mendProfile(profileId: string): Promise<void> {
    await db.transaction('rw', [db.words, db.wordStats], async () => {
      const mine = await db.wordStats.where('profileId').equals(profileId).toArray();
      const theirWords = await db.words.bulkGet(mine.map((s) => s.wordId));
      const orphans = mine.filter((_, i) => !theirWords[i]);
      if (orphans.length === 0) return;

      const wordIds = await db.words.where('profileId').equals(profileId).primaryKeys();
      const held = new Set((await db.wordStats.where('wordId').anyOf(wordIds).toArray()).map((s) => s.wordId));
      await db.wordStats.bulkDelete(orphans.map((s) => s.id));
      await db.wordStats.bulkAdd(
        wordIds.filter((wordId) => !held.has(wordId)).map((wordId) => ({ ...newStats(profileId, wordId), id: uuidv4() })),
      );
    });
  },
};
