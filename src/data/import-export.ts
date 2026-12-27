import { db } from './db';
import { profileRepo, wordListRepo, wordRepo, statsRepo, sessionRepo, streakRepo, activityProgressRepo, learningProgressRepo, coinRepo, themeProgressRepo, testResultRepo } from './repositories';
import { coinTransactionRepo } from './repositories/coin-transaction-repo';
import { cleanWordText } from './word-text';
import { localMidnightOfUtcDay } from '../core/calendar-day';
import type { ExportPayload, ImportStrategy, ImportResult } from '../contracts/types';

const EXPORT_VERSION = '1.0.0';

// Every table of db.ts is in one of the next two lists (a test holds it), so a new one cannot be forgotten.
/** A table a backup holds, to the field of the file its rows are in. */
export const BACKED_UP_TABLES = {
  profiles: 'profile',
  wordLists: 'wordLists',
  words: 'words',
  wordStats: 'wordStats',
  sessionLogs: 'sessionLogs',
  streaks: 'streakData',
  activityProgress: 'activityProgress',
  learningProgress: 'learningProgress',
  coinBalances: 'coinBalance',
  coinTransactions: 'coinTransactions',
  themeProgress: 'themeProgress',
  completedCreatures: 'completedCreatures',
  testResults: 'testResults',
} as const satisfies Record<string, keyof ExportPayload>;

/** A table a backup leaves out, to the reason. The tutor's talk and the parent's asks are left out until the Governor says. */
export const LEFT_OUT_TABLES: Readonly<Record<string, string>> = {
  syncQueue: 'work waiting to be sent from this phone, not the child’s record',
  bsvWallet: 'this phone’s wallet key: a key is not for a backup file',
  bsvPendingSpends: 'that wallet’s spends not yet confirmed',
  bsvTokens: 'licence tokens: a token is not for a backup file',
  photoImports: 'a photo of a word list waiting on this phone for the factory’s answer; the words it gives are backed up',
  tutorSessions: 'the talk with the tutor: private and large',
  tutorTurns: 'the turns of that talk: private and large',
  tutorBlobs: 'the photos and recordings of that talk: private and large',
  parentAsks: 'a parent’s questions about the child and the answers: private',
  mnemonicPictures: 'pictures kept by node, of no child; asked for again when wanted',
};

const backedUpTables = () => Object.keys(BACKED_UP_TABLES).map((name) => db.table(name));

// The tables of what a child has earned: each row has an id of its own and a profileId.
const EARNED = ['coinTransactions', 'themeProgress', 'completedCreatures'] as const;

// A child's values outside Dexie are every localStorage key 'sf-…:<profileId>': found by that shape and not by a list, so the
// next store is in the backup with no change here. These, of that shape, are not kept:
const NOT_KEPT = [
  'sf-tutor-note-draft', // a note still being typed: a draft, not part of the child's record
  'sf-maths-sittings', // a sitting waiting to be paid: restored after it was paid, it would be paid again
];

function isChildKey(key: string, profileId: string): boolean {
  const end = `:${profileId}`;
  return key.startsWith('sf-') && key.endsWith(end) && !NOT_KEPT.includes(key.slice(0, -end.length));
}

function childKeys(profileId: string): string[] {
  return Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i) ?? '').filter((key) => isChildKey(key, profileId));
}

/** The raw strings as they are kept: parsed, a date inside one would not come back the same. */
function readLocalValues(profileId: string): Record<string, string> {
  return Object.fromEntries(childKeys(profileId).map((key) => [key, localStorage.getItem(key) ?? '']));
}

/**
 * Writes a backup's values for its own child and answers with an undo. The file is somebody's file: anything that is not a
 * string under one of this child's keys is passed over. 'replace' also takes away the child's keys the backup does not hold.
 * A backup with no values (an older one) touches nothing. A full or blocked storage puts back what was there and throws.
 */
function writeLocalValues(values: unknown, profileId: string, strategy: ImportStrategy): () => void {
  if (typeof values !== 'object' || values === null || Array.isArray(values)) return () => {};
  const held = Object.entries(values).filter(
    (entry): entry is [string, string] => isChildKey(entry[0], profileId) && typeof entry[1] === 'string',
  );
  const taken = strategy === 'replace' ? childKeys(profileId).filter((key) => !Object.hasOwn(values, key)) : [];
  const before = [...taken, ...held.map(([key]) => key)].map((key) => [key, localStorage.getItem(key)] as const);

  const undo = () => {
    // Every key first goes, to make room, then what was there comes back. A blocked storage must not hide the first error.
    for (const [key] of before) {
      try { localStorage.removeItem(key); } catch { /* nothing was written there either */ }
    }
    for (const [key, value] of before) {
      try { if (value !== null) localStorage.setItem(key, value); } catch { /* as above */ }
    }
  };

  try {
    for (const key of taken) localStorage.removeItem(key);
    for (const [key, value] of held) localStorage.setItem(key, value);
  } catch (error) {
    undo();
    throw error;
  }
  return undo;
}

/**
 * Writes the backup's rows of what its own child earned, inside the import's transaction; a row of another child in the file is
 * passed over. 'replace' also takes away the child's rows the backup does not hold. A table the backup says nothing about (an
 * older one) is left alone.
 */
async function writeEarned(payload: ExportPayload, strategy: ImportStrategy): Promise<void> {
  const profileId = payload.profile.id;
  for (const name of EARNED) {
    const rows: { profileId: string }[] | undefined = payload[name];
    if (!rows) continue;
    const own = rows.filter((row) => row.profileId === profileId);
    const table = db.table(name);
    if (strategy === 'replace') {
      await table.where('profileId').equals(profileId).delete();
      await table.bulkAdd(own);
    } else {
      await table.bulkPut(own);
    }
  }
}

/** A backup's words as they are kept: an older backup may hold a curly apostrophe (mw-tsuonxz). */
function cleanWords(words: ExportPayload['words']): ExportPayload['words'] {
  return words.map((w) => ({ ...w, text: cleanWordText(w.text) }));
}

/** A backup's test dates as they are kept: an older backup holds each day as midnight UTC (mw-r3lxnc9.85). */
function localTestDays<T extends { testDate: Date | null }>(rows: T[]): T[] {
  return rows.map((row) => (row.testDate instanceof Date ? { ...row, testDate: localMidnightOfUtcDay(row.testDate) } : row));
}

/** A backup with what an older app wrote put right, before either way of restoring it. */
function asKeptNow(payload: ExportPayload): ExportPayload {
  return {
    ...payload,
    words: cleanWords(payload.words),
    wordLists: localTestDays(payload.wordLists),
    testResults: payload.testResults && localTestDays(payload.testResults),
  };
}

// ISO 8601 date pattern for JSON reviver
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?$/;

/**
 * JSON reviver that converts ISO-8601 date strings back to Date objects.
 * Without this, dates round-tripped through JSON become strings and
 * break any code that calls Date methods on them.
 */
function dateReviver(key: string, value: unknown): unknown {
  // A value of localValues is a raw string and stays one; no other field's name has this shape.
  if (key.startsWith('sf-') && key.includes(':')) return value;
  if (typeof value === 'string' && ISO_DATE_RE.test(value)) {
    return new Date(value);
  }
  return value;
}

/**
 * Parse a JSON export string, restoring Date objects that were
 * serialised as ISO strings by JSON.stringify.
 */
export function parseExportJson(text: string): ExportPayload {
  return JSON.parse(text, dateReviver) as ExportPayload;
}

export async function exportProfile(profileId: string): Promise<ExportPayload> {
  const profile = await profileRepo.getById(profileId);
  if (!profile) throw new Error(`Profile ${profileId} not found`);

  const wordLists = await wordListRepo.getByProfileId(profileId);
  const words = await wordRepo.getByProfileId(profileId);
  const wordStats = await statsRepo.getByProfileId(profileId);
  const sessionLogs = await sessionRepo.getByProfileId(profileId);
  const streakData = await streakRepo.getStored(profileId) ?? {
    profileId,
    currentStreak: 0,
    longestStreak: 0,
    lastSessionDate: null,
    weeklyProgress: [],
  };
  const activityProgress = await activityProgressRepo.getAllForProfile(profileId);
  const learningProgress = await learningProgressRepo.getByProfileId(profileId);
  const coinBalance = await coinRepo.get(profileId) ?? null;
  const coinTransactions = await coinTransactionRepo.getByProfileId(profileId);
  const themeProgress = await themeProgressRepo.getAllForProfile(profileId);
  const completedCreatures = await themeProgressRepo.getCreatures(profileId);
  const testResults = await testResultRepo.getByProfileId(profileId);

  return {
    version: EXPORT_VERSION,
    exportedAt: new Date(),
    profile,
    wordLists,
    words,
    wordStats,
    sessionLogs,
    streakData,
    activityProgress,
    learningProgress,
    coinBalance,
    testResults,
    localValues: readLocalValues(profileId),
    coinTransactions,
    themeProgress,
    completedCreatures,
  };
}

export async function importProfile(
  payload: ExportPayload,
  strategy: ImportStrategy,
): Promise<ImportResult> {
  if (strategy === 'replace') {
    return importReplace(payload);
  }
  return importMerge(payload);
}

async function importReplace(payload: ExportPayload): Promise<ImportResult> {
  payload = asKeptNow(payload);
  const profileId = payload.profile.id;
  let undoLocalValues = () => {};

  await db.transaction('rw', backedUpTables(), async () => {
    // Clear all existing data for this profile
    await db.wordStats.where('profileId').equals(profileId).delete();
    await db.words.where('profileId').equals(profileId).delete();
    await db.wordLists.where('profileId').equals(profileId).delete();
    await db.sessionLogs.where('profileId').equals(profileId).delete();
    await db.streaks.where('profileId').equals(profileId).delete();
    await db.activityProgress.where('profileId').equals(profileId).delete();
    await db.learningProgress.where('profileId').equals(profileId).delete();
    await db.coinBalances.delete(profileId);
    await db.testResults.where('profileId').equals(profileId).delete();
    await db.profiles.delete(profileId);

    // Insert all imported data
    await db.profiles.add(payload.profile);
    if (payload.wordLists.length) await db.wordLists.bulkAdd(payload.wordLists);
    if (payload.words.length) await db.words.bulkAdd(payload.words);
    if (payload.wordStats.length) await db.wordStats.bulkAdd(payload.wordStats);
    if (payload.sessionLogs.length) await db.sessionLogs.bulkAdd(payload.sessionLogs);
    await db.streaks.put(payload.streakData);
    if (payload.activityProgress.length) await db.activityProgress.bulkAdd(payload.activityProgress);
    if (payload.learningProgress.length) await db.learningProgress.bulkAdd(payload.learningProgress);
    if (payload.coinBalance) await db.coinBalances.put(payload.coinBalance);
    const testResults = payload.testResults ?? [];
    if (testResults.length) await db.testResults.bulkAdd(testResults);
    await writeEarned(payload, 'replace');

    // Last, so a refused write above leaves the storage alone, and one here takes the rows back with it.
    undoLocalValues = writeLocalValues(payload.localValues, profileId, 'replace');
  }).catch((error: unknown) => {
    undoLocalValues();
    throw error;
  });

  return {
    profileId,
    wordsAdded: payload.words.length,
    wordsUpdated: 0,
    wordsPreserved: 0,
    listsAdded: payload.wordLists.length,
    strategy: 'replace',
  };
}

async function importMerge(payload: ExportPayload): Promise<ImportResult> {
  payload = asKeptNow(payload);
  const profileId = payload.profile.id;
  let wordsAdded = 0;
  let wordsUpdated = 0;
  let wordsPreserved = 0;
  let listsAdded = 0;
  let undoLocalValues = () => {};

  await db.transaction('rw', backedUpTables(), async () => {
    // Profile: import wins
    const existingProfile = await db.profiles.get(profileId);
    if (existingProfile) {
      await db.profiles.put(payload.profile);
    } else {
      await db.profiles.add(payload.profile);
    }

    // Word lists: import wins on conflict, add new
    const existingLists = await db.wordLists.where('profileId').equals(profileId).toArray();
    const existingListIds = new Set(existingLists.map(l => l.id));

    for (const list of payload.wordLists) {
      if (existingListIds.has(list.id)) {
        await db.wordLists.put(list);
      } else {
        await db.wordLists.add(list);
        listsAdded++;
      }
    }

    // Words: import wins on conflict, new words added, existing-only preserved
    const existingWords = await db.words.where('profileId').equals(profileId).toArray();
    const existingWordIds = new Set(existingWords.map(w => w.id));
    const importedWordIds = new Set(payload.words.map(w => w.id));

    for (const word of payload.words) {
      if (existingWordIds.has(word.id)) {
        await db.words.put(word);
        wordsUpdated++;
      } else {
        await db.words.add(word);
        wordsAdded++;
      }
    }

    // Count words that exist only locally
    for (const eid of existingWordIds) {
      if (!importedWordIds.has(eid)) {
        wordsPreserved++;
      }
    }

    // Stats: import wins on conflict
    for (const stat of payload.wordStats) {
      const existing = await db.wordStats.get(stat.id);
      if (existing) {
        await db.wordStats.put(stat);
      } else {
        await db.wordStats.add(stat);
      }
    }

    // Session logs: add any that don't exist
    for (const session of payload.sessionLogs) {
      const existing = await db.sessionLogs.get(session.id);
      if (!existing) {
        await db.sessionLogs.add(session);
      }
    }

    // Streak: import wins
    await db.streaks.put(payload.streakData);

    // Activity progress: import wins on conflict
    for (const ap of payload.activityProgress) {
      await db.activityProgress.put(ap);
    }

    // Learning progress: import wins on conflict
    for (const lp of payload.learningProgress) {
      await db.learningProgress.put(lp);
    }

    // Coin balance: import wins
    if (payload.coinBalance) {
      await db.coinBalances.put(payload.coinBalance);
    }

    // Test results: import wins on conflict, add new
    const testResults = payload.testResults ?? [];
    for (const tr of testResults) {
      const existing = await db.testResults.get(tr.id);
      if (existing) {
        await db.testResults.put(tr);
      } else {
        await db.testResults.add(tr);
      }
    }

    // Coin history, theme progress and creatures: import wins on conflict, add new
    await writeEarned(payload, 'merge');

    // Local values: import wins (last, as in importReplace)
    undoLocalValues = writeLocalValues(payload.localValues, profileId, 'merge');
  }).catch((error: unknown) => {
    undoLocalValues();
    throw error;
  });

  return {
    profileId,
    wordsAdded,
    wordsUpdated,
    wordsPreserved,
    listsAdded,
    strategy: 'merge',
  };
}
