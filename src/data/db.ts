import Dexie, { type Table } from 'dexie';
import type {
  Profile,
  WordList,
  Word,
  WordStats,
  SessionLog,
  StreakData,
  SyncQueueItem,
  ActivityProgress,
  WordLearningProgress,
  CoinBalance,
  CoinTransaction,
  ThemeProgress,
  CompletedCreature,
  TestResult,
  BsvWalletKey,
  BsvPendingSpend,
  PhotoImport,
  TutorSession,
  TutorTurn,
  TutorBlob,
  ParentAsk,
  MnemonicPicture,
} from '../contracts/types';
import type { LicenseToken } from '../bsv/license-token';
import { cleanWordText } from './word-text';
import { localMidnightOfUtcDay } from '../core/calendar-day';

export interface BsvTokenRow extends LicenseToken {
  mintedAt: Date;
}

class SpellForgeDB extends Dexie {
  profiles!: Table<Profile, string>;
  wordLists!: Table<WordList, string>;
  words!: Table<Word, string>;
  wordStats!: Table<WordStats, string>;
  sessionLogs!: Table<SessionLog, string>;
  streaks!: Table<StreakData, string>;
  syncQueue!: Table<SyncQueueItem, string>;
  activityProgress!: Table<ActivityProgress, string>;
  learningProgress!: Table<WordLearningProgress, string>;
  coinBalances!: Table<CoinBalance, string>;
  coinTransactions!: Table<CoinTransaction, string>;
  themeProgress!: Table<ThemeProgress, string>;
  completedCreatures!: Table<CompletedCreature, string>;
  testResults!: Table<TestResult, string>;
  bsvWallet!: Table<BsvWalletKey, string>;
  bsvPendingSpends!: Table<BsvPendingSpend, string>;
  bsvTokens!: Table<BsvTokenRow, [string, number]>;
  photoImports!: Table<PhotoImport, string>;
  tutorSessions!: Table<TutorSession, string>;
  tutorTurns!: Table<TutorTurn, string>;
  tutorBlobs!: Table<TutorBlob, string>;
  parentAsks!: Table<ParentAsk, string>;
  mnemonicPictures!: Table<MnemonicPicture, string>;

  constructor() {
    super('SpellForgeDB');

    this.version(1).stores({
      profiles: 'id, name',
      wordLists: 'id, profileId, [profileId+active], [profileId+archived]',
      words: 'id, listId, profileId, [profileId+listId], text',
      wordStats: 'id, wordId, profileId, [profileId+currentBucket], [profileId+nextReviewDate]',
      sessionLogs: 'id, profileId, startedAt',
      streaks: 'profileId',
      syncQueue: 'id, [type+synced], synced',
    });

    this.version(2).stores({
      profiles: 'id, name',
      wordLists: 'id, profileId, [profileId+active], [profileId+archived]',
      words: 'id, listId, profileId, [profileId+listId], text',
      wordStats: 'id, wordId, profileId, [profileId+currentBucket], [profileId+nextReviewDate]',
      sessionLogs: 'id, profileId, startedAt',
      streaks: 'profileId',
      syncQueue: 'id, [type+synced], synced',
      activityProgress: 'id, profileId, [profileId+activityType]',
    });

    this.version(3).stores({
      profiles: 'id, name',
      wordLists: 'id, profileId, [profileId+active], [profileId+archived]',
      words: 'id, listId, profileId, [profileId+listId], text',
      wordStats: 'id, wordId, profileId, [profileId+currentBucket], [profileId+nextReviewDate]',
      sessionLogs: 'id, profileId, startedAt',
      streaks: 'profileId',
      syncQueue: 'id, [type+synced], synced',
      activityProgress: 'id, profileId, [profileId+activityType]',
      learningProgress: 'id, profileId, wordId, wordListId, [profileId+wordListId], [profileId+mastered]',
    });

    this.version(4).stores({
      profiles: 'id, name',
      wordLists: 'id, profileId, [profileId+active], [profileId+archived]',
      words: 'id, listId, profileId, [profileId+listId], text',
      wordStats: 'id, wordId, profileId, [profileId+currentBucket], [profileId+nextReviewDate]',
      sessionLogs: 'id, profileId, startedAt',
      streaks: 'profileId',
      syncQueue: 'id, [type+synced], synced',
      activityProgress: 'id, profileId, [profileId+activityType]',
      learningProgress: 'id, profileId, wordId, wordListId, [profileId+wordListId], [profileId+mastered]',
      coinBalances: 'profileId',
    });

    this.version(5).stores({
      profiles: 'id, name',
      wordLists: 'id, profileId, [profileId+active], [profileId+archived]',
      words: 'id, listId, profileId, [profileId+listId], text',
      wordStats: 'id, wordId, profileId, [profileId+currentBucket], [profileId+nextReviewDate]',
      sessionLogs: 'id, profileId, startedAt',
      streaks: 'profileId',
      syncQueue: 'id, [type+synced], synced',
      activityProgress: 'id, profileId, [profileId+activityType]',
      learningProgress: 'id, profileId, wordId, wordListId, [profileId+wordListId], [profileId+mastered]',
      coinBalances: 'profileId',
      coinTransactions: 'id, profileId, [profileId+createdAt], reason',
    });

    this.version(6).stores({
      profiles: 'id, name',
      wordLists: 'id, profileId, [profileId+active], [profileId+archived]',
      words: 'id, listId, profileId, [profileId+listId], text',
      wordStats: 'id, wordId, profileId, [profileId+currentBucket], [profileId+nextReviewDate]',
      sessionLogs: 'id, profileId, startedAt',
      streaks: 'profileId',
      syncQueue: 'id, [type+synced], synced',
      activityProgress: 'id, profileId, [profileId+activityType]',
      learningProgress: 'id, profileId, wordId, wordListId, [profileId+wordListId], [profileId+mastered]',
      coinBalances: 'profileId',
      coinTransactions: 'id, profileId, [profileId+createdAt], reason',
      themeProgress: 'id, profileId, [profileId+themeId]',
      completedCreatures: 'id, profileId, [profileId+themeId]',
    });

    this.version(7).stores({
      profiles: 'id, name',
      wordLists: 'id, profileId, [profileId+active], [profileId+archived]',
      words: 'id, listId, profileId, [profileId+listId], text',
      wordStats: 'id, wordId, profileId, [profileId+currentBucket], [profileId+nextReviewDate]',
      sessionLogs: 'id, profileId, startedAt',
      streaks: 'profileId',
      syncQueue: 'id, [type+synced], synced',
      activityProgress: 'id, profileId, [profileId+activityType]',
      learningProgress: 'id, profileId, wordId, wordListId, [profileId+wordListId], [profileId+mastered]',
      coinBalances: 'profileId',
      coinTransactions: 'id, profileId, [profileId+createdAt], reason',
      themeProgress: 'id, profileId, [profileId+themeId]',
      completedCreatures: 'id, profileId, [profileId+themeId]',
      testResults: 'id, wordListId, profileId, [profileId+wordListId], testDate',
    });

    // v8: Add language field to wordLists (defaults to 'en' for existing lists)
    this.version(8).stores({
      profiles: 'id, name',
      wordLists: 'id, profileId, [profileId+active], [profileId+archived], language',
      words: 'id, listId, profileId, [profileId+listId], text',
      wordStats: 'id, wordId, profileId, [profileId+currentBucket], [profileId+nextReviewDate]',
      sessionLogs: 'id, profileId, startedAt',
      streaks: 'profileId',
      syncQueue: 'id, [type+synced], synced',
      activityProgress: 'id, profileId, [profileId+activityType]',
      learningProgress: 'id, profileId, wordId, wordListId, [profileId+wordListId], [profileId+mastered]',
      coinBalances: 'profileId',
      coinTransactions: 'id, profileId, [profileId+createdAt], reason',
      themeProgress: 'id, profileId, [profileId+themeId]',
      completedCreatures: 'id, profileId, [profileId+themeId]',
      testResults: 'id, wordListId, profileId, [profileId+wordListId], testDate',
    }).upgrade((tx) => {
      // Backfill existing word lists with 'en' as default language
      return tx.table('wordLists').toCollection().modify((list) => {
        if (!list.language) {
          list.language = 'en';
        }
      });
    });

    // v9: Add bsvWallet table for the phase-1 BSV Debug screen's stored key
    this.version(9).stores({
      profiles: 'id, name',
      wordLists: 'id, profileId, [profileId+active], [profileId+archived], language',
      words: 'id, listId, profileId, [profileId+listId], text',
      wordStats: 'id, wordId, profileId, [profileId+currentBucket], [profileId+nextReviewDate]',
      sessionLogs: 'id, profileId, startedAt',
      streaks: 'profileId',
      syncQueue: 'id, [type+synced], synced',
      activityProgress: 'id, profileId, [profileId+activityType]',
      learningProgress: 'id, profileId, wordId, wordListId, [profileId+wordListId], [profileId+mastered]',
      coinBalances: 'profileId',
      coinTransactions: 'id, profileId, [profileId+createdAt], reason',
      themeProgress: 'id, profileId, [profileId+themeId]',
      completedCreatures: 'id, profileId, [profileId+themeId]',
      testResults: 'id, wordListId, profileId, [profileId+wordListId], testDate',
      bsvWallet: 'id',
    });

    // v10: Add bsvPendingSpends table — outpoints spent by a not-yet-confirmed write,
    // excluded from the balance and the next write until WhatsOnChain confirms them.
    this.version(10).stores({
      profiles: 'id, name',
      wordLists: 'id, profileId, [profileId+active], [profileId+archived], language',
      words: 'id, listId, profileId, [profileId+listId], text',
      wordStats: 'id, wordId, profileId, [profileId+currentBucket], [profileId+nextReviewDate]',
      sessionLogs: 'id, profileId, startedAt',
      streaks: 'profileId',
      syncQueue: 'id, [type+synced], synced',
      activityProgress: 'id, profileId, [profileId+activityType]',
      learningProgress: 'id, profileId, wordId, wordListId, [profileId+wordListId], [profileId+mastered]',
      coinBalances: 'profileId',
      coinTransactions: 'id, profileId, [profileId+createdAt], reason',
      themeProgress: 'id, profileId, [profileId+themeId]',
      completedCreatures: 'id, profileId, [profileId+themeId]',
      testResults: 'id, wordListId, profileId, [profileId+wordListId], testDate',
      bsvWallet: 'id',
      bsvPendingSpends: 'txid',
    });

    // v11: Add bsvTokens table — minted License Tokens, keyed by their origin outpoint
    // (which never changes across transfers) so a mint is idempotent to re-record.
    this.version(11).stores({
      profiles: 'id, name',
      wordLists: 'id, profileId, [profileId+active], [profileId+archived]',
      words: 'id, listId, profileId, [profileId+listId], text',
      wordStats: 'id, wordId, profileId, [profileId+currentBucket], [profileId+nextReviewDate]',
      sessionLogs: 'id, profileId, startedAt',
      streaks: 'profileId',
      syncQueue: 'id, [type+synced], synced',
      activityProgress: 'id, profileId, [profileId+activityType]',
      learningProgress: 'id, profileId, wordId, wordListId, [profileId+wordListId], [profileId+mastered]',
      coinBalances: 'profileId',
      coinTransactions: 'id, profileId, [profileId+createdAt], reason',
      themeProgress: 'id, profileId, [profileId+themeId]',
      completedCreatures: 'id, profileId, [profileId+themeId]',
      testResults: 'id, wordListId, profileId, [profileId+wordListId], testDate',
      bsvWallet: 'id',
      bsvPendingSpends: 'txid',
      bsvTokens: '[origin.txid+origin.vout], mintedAt',
    });

    // v12: bsvTokens rows gain lock ('p2pkh' | 'license') and, for a License, artifact
    // (mw-5wuz6.3). Every token recorded before was P2PKH-locked, so it reads as 'p2pkh'.
    this.version(12)
      .stores({
        profiles: 'id, name',
        wordLists: 'id, profileId, [profileId+active], [profileId+archived]',
        words: 'id, listId, profileId, [profileId+listId], text',
        wordStats: 'id, wordId, profileId, [profileId+currentBucket], [profileId+nextReviewDate]',
        sessionLogs: 'id, profileId, startedAt',
        streaks: 'profileId',
        syncQueue: 'id, [type+synced], synced',
        activityProgress: 'id, profileId, [profileId+activityType]',
        learningProgress: 'id, profileId, wordId, wordListId, [profileId+wordListId], [profileId+mastered]',
        coinBalances: 'profileId',
        coinTransactions: 'id, profileId, [profileId+createdAt], reason',
        themeProgress: 'id, profileId, [profileId+themeId]',
        completedCreatures: 'id, profileId, [profileId+themeId]',
        testResults: 'id, wordListId, profileId, [profileId+wordListId], testDate',
        bsvWallet: 'id',
        bsvPendingSpends: 'txid',
        bsvTokens: '[origin.txid+origin.vout], mintedAt',
      })
      .upgrade((tx) =>
        tx
          .table<BsvTokenRow>('bsvTokens')
          .toCollection()
          .modify((row) => {
            if (!row.lock) row.lock = 'p2pkh';
          }),
      );

    // v13: photoImports table — a photo of a word list waiting for the factory's answer
    // (mw-z361n.4), kept so a parent who leaves the app finds the list filled on return.
    this.version(13).stores({
      profiles: 'id, name',
      wordLists: 'id, profileId, [profileId+active], [profileId+archived]',
      words: 'id, listId, profileId, [profileId+listId], text',
      wordStats: 'id, wordId, profileId, [profileId+currentBucket], [profileId+nextReviewDate]',
      sessionLogs: 'id, profileId, startedAt',
      streaks: 'profileId',
      syncQueue: 'id, [type+synced], synced',
      activityProgress: 'id, profileId, [profileId+activityType]',
      learningProgress: 'id, profileId, wordId, wordListId, [profileId+wordListId], [profileId+mastered]',
      coinBalances: 'profileId',
      coinTransactions: 'id, profileId, [profileId+createdAt], reason',
      themeProgress: 'id, profileId, [profileId+themeId]',
      completedCreatures: 'id, profileId, [profileId+themeId]',
      testResults: 'id, wordListId, profileId, [profileId+wordListId], testDate',
      bsvWallet: 'id',
      bsvPendingSpends: 'txid',
      bsvTokens: '[origin.txid+origin.vout], mintedAt',
      photoImports: 'id, listId, status, [listId+status]',
    });

    // v14: tutorSessions, tutorTurns and tutorBlobs — the tutor's raw record (mw-bhvxcn.6): a session, each
    // turn in it (found by its txid when the answer comes), and the photos and recordings the turns carry.
    this.version(14).stores({
      profiles: 'id, name',
      wordLists: 'id, profileId, [profileId+active], [profileId+archived]',
      words: 'id, listId, profileId, [profileId+listId], text',
      wordStats: 'id, wordId, profileId, [profileId+currentBucket], [profileId+nextReviewDate]',
      sessionLogs: 'id, profileId, startedAt',
      streaks: 'profileId',
      syncQueue: 'id, [type+synced], synced',
      activityProgress: 'id, profileId, [profileId+activityType]',
      learningProgress: 'id, profileId, wordId, wordListId, [profileId+wordListId], [profileId+mastered]',
      coinBalances: 'profileId',
      coinTransactions: 'id, profileId, [profileId+createdAt], reason',
      themeProgress: 'id, profileId, [profileId+themeId]',
      completedCreatures: 'id, profileId, [profileId+themeId]',
      testResults: 'id, wordListId, profileId, [profileId+wordListId], testDate',
      bsvWallet: 'id',
      bsvPendingSpends: 'txid',
      bsvTokens: '[origin.txid+origin.vout], mintedAt',
      photoImports: 'id, listId, status, [listId+status]',
      tutorSessions: 'id, profileId, [profileId+startedAt], status',
      tutorTurns: 'id, sessionId, [sessionId+index], txid, status',
      tutorBlobs: 'id',
    });

    // v15: parentAsks — the questions a parent asked about a child and their answers (mw-kuy7rx.12), apart from
    // the tutor's turns; found by profile, and by txid when the answer comes.
    this.version(15).stores({
      profiles: 'id, name',
      wordLists: 'id, profileId, [profileId+active], [profileId+archived]',
      words: 'id, listId, profileId, [profileId+listId], text',
      wordStats: 'id, wordId, profileId, [profileId+currentBucket], [profileId+nextReviewDate]',
      sessionLogs: 'id, profileId, startedAt',
      streaks: 'profileId',
      syncQueue: 'id, [type+synced], synced',
      activityProgress: 'id, profileId, [profileId+activityType]',
      learningProgress: 'id, profileId, wordId, wordListId, [profileId+wordListId], [profileId+mastered]',
      coinBalances: 'profileId',
      coinTransactions: 'id, profileId, [profileId+createdAt], reason',
      themeProgress: 'id, profileId, [profileId+themeId]',
      completedCreatures: 'id, profileId, [profileId+themeId]',
      testResults: 'id, wordListId, profileId, [profileId+wordListId], testDate',
      bsvWallet: 'id',
      bsvPendingSpends: 'txid',
      bsvTokens: '[origin.txid+origin.vout], mintedAt',
      photoImports: 'id, listId, status, [listId+status]',
      tutorSessions: 'id, profileId, [profileId+startedAt], status',
      tutorTurns: 'id, sessionId, [sessionId+index], txid, status',
      tutorBlobs: 'id',
      parentAsks: 'id, profileId, [profileId+askedAt], txid, status',
    });

    // v16: mnemonicPictures — the SVG a grind drew for a node, kept by node id so a node is asked about once
    // (mw-79en7t.46, src/learn/mnemonic-pictures.ts).
    this.version(16).stores({
      profiles: 'id, name',
      wordLists: 'id, profileId, [profileId+active], [profileId+archived]',
      words: 'id, listId, profileId, [profileId+listId], text',
      wordStats: 'id, wordId, profileId, [profileId+currentBucket], [profileId+nextReviewDate]',
      sessionLogs: 'id, profileId, startedAt',
      streaks: 'profileId',
      syncQueue: 'id, [type+synced], synced',
      activityProgress: 'id, profileId, [profileId+activityType]',
      learningProgress: 'id, profileId, wordId, wordListId, [profileId+wordListId], [profileId+mastered]',
      coinBalances: 'profileId',
      coinTransactions: 'id, profileId, [profileId+createdAt], reason',
      themeProgress: 'id, profileId, [profileId+themeId]',
      completedCreatures: 'id, profileId, [profileId+themeId]',
      testResults: 'id, wordListId, profileId, [profileId+wordListId], testDate',
      bsvWallet: 'id',
      bsvPendingSpends: 'txid',
      bsvTokens: '[origin.txid+origin.vout], mintedAt',
      photoImports: 'id, listId, status, [listId+status]',
      tutorSessions: 'id, profileId, [profileId+startedAt], status',
      tutorTurns: 'id, sessionId, [sessionId+index], txid, status',
      tutorBlobs: 'id',
      parentAsks: 'id, profileId, [profileId+askedAt], txid, status',
      mnemonicPictures: 'nodeId',
    });

    // v17: no new table. Words stored with a curly or slanted apostrophe (typed or pasted before the editor kept
    // them straight, mw-o3u8b4u) are rewritten through cleanWordText, so the on-screen keyboard can type them (mw-tsuonxz).
    this.version(17)
      .stores({
        profiles: 'id, name',
        wordLists: 'id, profileId, [profileId+active], [profileId+archived]',
        words: 'id, listId, profileId, [profileId+listId], text',
        wordStats: 'id, wordId, profileId, [profileId+currentBucket], [profileId+nextReviewDate]',
        sessionLogs: 'id, profileId, startedAt',
        streaks: 'profileId',
        syncQueue: 'id, [type+synced], synced',
        activityProgress: 'id, profileId, [profileId+activityType]',
        learningProgress: 'id, profileId, wordId, wordListId, [profileId+wordListId], [profileId+mastered]',
        coinBalances: 'profileId',
        coinTransactions: 'id, profileId, [profileId+createdAt], reason',
        themeProgress: 'id, profileId, [profileId+themeId]',
        completedCreatures: 'id, profileId, [profileId+themeId]',
        testResults: 'id, wordListId, profileId, [profileId+wordListId], testDate',
        bsvWallet: 'id',
        bsvPendingSpends: 'txid',
        bsvTokens: '[origin.txid+origin.vout], mintedAt',
        photoImports: 'id, listId, status, [listId+status]',
        tutorSessions: 'id, profileId, [profileId+startedAt], status',
        tutorTurns: 'id, sessionId, [sessionId+index], txid, status',
        tutorBlobs: 'id',
        parentAsks: 'id, profileId, [profileId+askedAt], txid, status',
        mnemonicPictures: 'nodeId',
      })
      .upgrade((tx) =>
        tx.table('words').toCollection().modify((word: Word) => {
          const text = cleanWordText(word.text);
          if (text !== word.text) word.text = text;
        }),
      );

    // v18: no new table. A test date is a day, and was kept as midnight UTC, the evening before west of Greenwich: each list's
    // and each test result's testDate at exactly midnight UTC moves to local midnight of that day (mw-r3lxnc9.85).
    this.version(18)
      .stores({
        profiles: 'id, name',
        wordLists: 'id, profileId, [profileId+active], [profileId+archived]',
        words: 'id, listId, profileId, [profileId+listId], text',
        wordStats: 'id, wordId, profileId, [profileId+currentBucket], [profileId+nextReviewDate]',
        sessionLogs: 'id, profileId, startedAt',
        streaks: 'profileId',
        syncQueue: 'id, [type+synced], synced',
        activityProgress: 'id, profileId, [profileId+activityType]',
        learningProgress: 'id, profileId, wordId, wordListId, [profileId+wordListId], [profileId+mastered]',
        coinBalances: 'profileId',
        coinTransactions: 'id, profileId, [profileId+createdAt], reason',
        themeProgress: 'id, profileId, [profileId+themeId]',
        completedCreatures: 'id, profileId, [profileId+themeId]',
        testResults: 'id, wordListId, profileId, [profileId+wordListId], testDate',
        bsvWallet: 'id',
        bsvPendingSpends: 'txid',
        bsvTokens: '[origin.txid+origin.vout], mintedAt',
        photoImports: 'id, listId, status, [listId+status]',
        tutorSessions: 'id, profileId, [profileId+startedAt], status',
        tutorTurns: 'id, sessionId, [sessionId+index], txid, status',
        tutorBlobs: 'id',
        parentAsks: 'id, profileId, [profileId+askedAt], txid, status',
        mnemonicPictures: 'nodeId',
      })
      .upgrade(async (tx) => {
        const toLocalDay = (row: { testDate?: unknown }) => {
          if (!(row.testDate instanceof Date)) return;
          const testDate = localMidnightOfUtcDay(row.testDate);
          if (testDate !== row.testDate) row.testDate = testDate;
        };
        await tx.table('wordLists').toCollection().modify(toLocalDay);
        await tx.table('testResults').toCollection().modify(toLocalDay);
      });
  }
}

export const db = new SpellForgeDB();

/**
 * Explicitly open the database with blocked-event handling.
 * Returns a promise that resolves when open, or rejects on error.
 * The `onBlocked` callback fires if another tab holds an older version open.
 */
export function openDatabase(onBlocked?: () => void): Promise<void> {
  db.on('blocked', () => {
    onBlocked?.();
  });

  return db.open().then(() => { /* opened successfully */ });
}
