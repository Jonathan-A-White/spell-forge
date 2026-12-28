import { v4 as uuidv4 } from 'uuid';
import { db } from '../db';
import type { TestResult, Word, WordList, WordStats } from '../../contracts/types';
import { activityProgressRepo } from './activity-progress-repo';
import { newStats, statsRepo } from './stats-repo';
import { testResultRepo } from './test-result-repo';
import { wordRepo } from './word-repo';

// The saves of several writes below are each one transaction (mw-r3lxnc9.104): all of a save is in, or none of it, with nothing
// to take back by hand. What a caller passes in to run inside one awaits only database calls, or Dexie commits early.
export const wordListRepo = {
  async create(data: Omit<WordList, 'id'>): Promise<WordList> {
    const list: WordList = { ...data, id: uuidv4() };
    await db.wordLists.add(list);
    return list;
  },

  /** A new list and what `addWords` puts in it. */
  async createWithWords(data: Omit<WordList, 'id'>, addWords: (listId: string) => Promise<unknown>): Promise<WordList> {
    return db.transaction('rw', [db.wordLists, db.words, db.wordStats], async () => {
      const list = await this.create(data);
      await addWords(list.id);
      return list;
    });
  },

  /** A saved list changed: `changes` to the list itself, the words whose text is not in `keep` removed, then `addWords`. */
  async updateWithWords(
    id: string,
    { changes, keep, addWords }: { changes?: Partial<WordList>; keep?: readonly string[]; addWords: () => Promise<unknown> },
  ): Promise<void> {
    await db.transaction('rw', [db.wordLists, db.words, db.wordStats], async () => {
      if (changes) await this.update(id, changes);
      if (keep) {
        const kept = new Set(keep);
        for (const word of await wordRepo.getByListId(id)) {
          if (!kept.has(word.text)) await wordRepo.delete(word.id);
        }
      }
      await addWords();
    });
  },

  /** One word added to a list, with its stats row. */
  async addWord(word: Omit<Word, 'id'>): Promise<void> {
    await db.transaction('rw', [db.words, db.wordStats], async () => {
      const stored = await wordRepo.create(word);
      await statsRepo.create(newStats(word.profileId, stored.id));
    });
  },

  /** A test's result, what it changes in the words' stats and, when `archive` is set, the list put away. */
  async recordTest(
    result: Omit<TestResult, 'id'>,
    demotions: readonly { id: string; changes: Partial<WordStats> }[],
    archive: boolean,
  ): Promise<TestResult> {
    return db.transaction('rw', [db.testResults, db.wordStats, db.wordLists], async () => {
      const stored = await testResultRepo.create(result);
      for (const { id, changes } of demotions) await statsRepo.update(id, changes);
      if (archive) await this.archive(result.wordListId);
      return stored;
    });
  },

  async getById(id: string): Promise<WordList | null> {
    const list = await db.wordLists.get(id);
    return list ?? null;
  },

  async getByProfileId(profileId: string): Promise<WordList[]> {
    return db.wordLists.where('profileId').equals(profileId).toArray();
  },

  async getActive(profileId: string): Promise<WordList[]> {
    const lists = await db.wordLists.where('profileId').equals(profileId).toArray();
    return lists.filter(l => l.active && !l.archived);
  },

  async getArchived(profileId: string): Promise<WordList[]> {
    const lists = await db.wordLists.where('profileId').equals(profileId).toArray();
    return lists.filter(l => l.archived);
  },

  async update(id: string, data: Partial<WordList>): Promise<WordList> {
    await db.wordLists.update(id, data);
    const updated = await db.wordLists.get(id);
    if (!updated) throw new Error(`WordList ${id} not found`);
    return updated;
  },

  async archive(id: string): Promise<WordList> {
    return this.update(id, { archived: true, active: false });
  },

  async unarchive(id: string): Promise<WordList> {
    return this.update(id, { archived: false, active: true });
  },

  async delete(id: string): Promise<void> {
    const list = await db.wordLists.get(id);
    if (!list) return;
    const tables = [db.wordLists, db.words, db.wordStats, db.learningProgress, db.testResults, db.activityProgress];
    await db.transaction('rw', tables, async () => {
      const wordIds = await db.words.where('listId').equals(id).primaryKeys();
      for (const wordId of wordIds) {
        await db.wordStats.where('wordId').equals(wordId).delete();
      }
      // Clean up learning progress for this list
      await db.learningProgress
        .where('[profileId+wordListId]')
        .equals([list.profileId, id])
        .delete();
      // Clean up test results for this list
      await db.testResults.where('wordListId').equals(id).delete();
      await db.words.where('listId').equals(id).delete();
      await db.wordLists.delete(id);
      // Clear saved session progress so stale resume prompts don't appear
      await activityProgressRepo.clear(list.profileId, 'learning');
      await activityProgressRepo.clear(list.profileId, 'practice');
    });
  },
};
