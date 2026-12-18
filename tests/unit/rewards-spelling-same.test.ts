// mw-9m54psq.5: Spelling earns what it earned. A scripted Practice session is replayed through the Shell's own handlers
// (useLearner's handleStatsUpdate and handleSessionEnd, with the bus wired as the app wires it) and every balance it leaves
// is frozen: the coins, each coin row's reason and amount, the creature's progress, the streak and the session logs. The
// values were frozen from the code before src/rewards existed, so moving Spelling onto `earn` must leave them all equal.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { db } from '../../src/data/db';
import { useLearner } from '../../src/shell/use-learner';
import { rewardTracker } from '../../src/features/rewards/reward-tracker';
import type { Profile, Word, WordList, WordStats, SessionLog, WordBucket } from '../../src/contracts/types';

const NOW = new Date('2026-03-04T10:00:00.000Z'); // a Wednesday
const THEME = 'monster-lab';

const profile = {
  id: 'p1',
  name: 'Sam',
  avatar: 'monster-lab-1',
  themeId: THEME,
  createdAt: NOW,
  settings: {},
  status: 'active',
} as unknown as Profile;

const list: WordList = {
  id: 'l1', profileId: 'p1', name: 'Week 1', language: 'en', testDate: null, createdAt: NOW,
  source: 'manual', active: true, archived: false,
};

function word(id: string, text: string): Word {
  return {
    id, listId: 'l1', profileId: 'p1', text, phonemes: [], syllables: [], patterns: [], imageUrl: null,
    imageCached: false, createdAt: NOW,
  };
}

function stats(id: string, wordId: string, bucket: WordBucket, consecutiveCorrect = 0): WordStats {
  return {
    id, wordId, profileId: 'p1', lastAsked: null, timesAsked: 1, timesWrong: 0, timesStruggledRight: 0,
    timesEasyRight: 0, consecutiveCorrect, consecutiveWrong: consecutiveCorrect > 0 ? 0 : 1, longestCorrectStreak: 0,
    currentBucket: bucket, nextReviewDate: NOW, difficultyScore: 0.5,
    techniqueHistory: [{ techniqueId: 'letter-bank', timestamp: NOW, correct: consecutiveCorrect > 0, struggled: false, responseTimeMs: 1200 }] as WordStats['techniqueHistory'],
  };
}

function sessionLog(attempted: number, correct: number, minutes: number): SessionLog {
  const started = new Date(NOW.getTime() - minutes * 60_000);
  return {
    id: `s-${attempted}`, profileId: 'p1', startedAt: started, endedAt: NOW, wordsAttempted: attempted,
    wordsCorrect: correct, engagementScore: correct / attempted, endReason: 'completed', rewardEarned: null,
  };
}

/** What the session left, read back from the tables (ids and clocks set aside). */
async function balances() {
  const coins = await db.coinBalances.get('p1');
  const txns = await db.coinTransactions.where('profileId').equals('p1').toArray();
  const streak = await db.streaks.get('p1');
  const logs = await db.sessionLogs.where('profileId').equals('p1').toArray();
  const theme = await db.themeProgress.toArray();
  return {
    coins: coins && { coins: coins.coins, totalEarned: coins.totalEarned, totalSpent: coins.totalSpent },
    transactions: txns
      .map((t) => ({ reason: t.reason, amount: t.amount, description: t.description, wordId: t.wordId }))
      .sort((a, b) => `${a.reason}${a.wordId}`.localeCompare(`${b.reason}${b.wordId}`)),
    progress: rewardTracker.getProgress('p1', THEME),
    themeProgress: theme.map((t) => ({ profileId: t.profileId, themeId: t.themeId, totalProgress: t.totalProgress })),
    streak: streak && {
      currentStreak: streak.currentStreak,
      longestStreak: streak.longestStreak,
      lastSessionDate: streak.lastSessionDate,
      weeklyProgress: streak.weeklyProgress,
    },
    logs: logs
      .map((l) => ({
        profileId: l.profileId, startedAt: l.startedAt, endedAt: l.endedAt, wordsAttempted: l.wordsAttempted,
        wordsCorrect: l.wordsCorrect, engagementScore: l.engagementScore, endReason: l.endReason,
        rewardEarned: l.rewardEarned,
      }))
      .sort((a, b) => b.wordsAttempted - a.wordsAttempted),
  };
}

describe('Spelling earns what it earned (mw-9m54psq.5 AC2)', () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
    await db.delete();
    await db.open();
    rewardTracker.resetAll();
    await db.profiles.put(profile);
    await db.wordLists.put(list);
    await db.words.bulkPut([word('w1', 'cat'), word('w2', 'dog'), word('w3', 'sun')]);
    await db.wordStats.bulkPut([
      stats('s1', 'w1', 'familiar'),
      stats('s2', 'w2', 'learning'),
      stats('s3', 'w3', 'new'),
    ]);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('a Practice session leaves the coins, the creature, the streak and the logs it always left', async () => {
    const { result } = renderHook(() => useLearner(vi.fn(), { current: null }));
    await act(async () => {
      await result.current.selectProfile(profile);
    });
    await waitFor(() => expect(result.current.coinBalance).not.toBeNull());
    expect(result.current.coinBalance?.coins).toBe(0);

    const attempt = async (s: WordStats) => {
      await act(async () => {
        await result.current.handleStatsUpdate(s);
      });
    };
    // sun right: every word is now learning (the all-learning milestone)
    await attempt(stats('s3', 'w3', 'learning', 1));
    // dog wrong
    await attempt(stats('s2', 'w2', 'learning', 0));
    // cat right, and mastered (a coin for the word)
    await attempt(stats('s1', 'w1', 'mastered', 3));
    // dog right, familiar
    await attempt(stats('s2', 'w2', 'familiar', 1));
    // sun right, familiar: every word is now familiar (the all-familiar milestone)
    await attempt(stats('s3', 'w3', 'familiar', 2));
    // cat right again: mastered already, so no second coin
    await attempt(stats('s1', 'w1', 'mastered', 4));

    await act(async () => {
      await result.current.handleSessionEnd(sessionLog(6, 5, 8));
    });
    // A second sitting of one word the same day: a log, but the day is not counted again
    await act(async () => {
      await result.current.handleSessionEnd(sessionLog(1, 1, 1));
    });

    await waitFor(async () => expect((await db.themeProgress.toArray())[0]?.totalProgress).toBe(22));
    const after = await balances();
    expect(after.coins).toEqual({ coins: 3, totalEarned: 3, totalSpent: 0 });
    expect(after.transactions).toEqual([
      { reason: 'all-familiar', amount: 1, description: 'All words reached Familiar stage', wordId: undefined },
      { reason: 'all-learning', amount: 1, description: 'All words reached Learning stage', wordId: undefined },
      { reason: 'word-mastered', amount: 1, description: 'Mastered "cat"', wordId: 'w1' },
    ]);
    // 5 right words x 2 energy, two sittings x 5 energy, and the streak's length (1) after each sitting: 10 + 10 + 2
    expect(after.progress).toBe(22);
    expect(after.themeProgress).toEqual([{ profileId: 'p1', themeId: THEME, totalProgress: 22 }]);
    expect(after.streak).toEqual({
      currentStreak: 1,
      longestStreak: 1,
      lastSessionDate: NOW,
      weeklyProgress: [
        { date: '2026-03-02', completed: false, sessionCount: 0 },
        { date: '2026-03-03', completed: false, sessionCount: 0 },
        { date: '2026-03-04', completed: true, sessionCount: 2 },
        { date: '2026-03-05', completed: false, sessionCount: 0 },
        { date: '2026-03-06', completed: false, sessionCount: 0 },
        { date: '2026-03-07', completed: false, sessionCount: 0 },
        { date: '2026-03-08', completed: false, sessionCount: 0 },
      ],
    });
    expect(result.current.streakData?.currentStreak).toBe(1);
    expect(result.current.coinBalance?.coins).toBe(3);
    expect(after.logs).toEqual([
      {
        profileId: 'p1', startedAt: new Date(NOW.getTime() - 8 * 60_000), endedAt: NOW, wordsAttempted: 6,
        wordsCorrect: 5, engagementScore: 5 / 6, endReason: 'completed', rewardEarned: null,
      },
      {
        profileId: 'p1', startedAt: new Date(NOW.getTime() - 60_000), endedAt: NOW, wordsAttempted: 1,
        wordsCorrect: 1, engagementScore: 1, endReason: 'completed', rewardEarned: null,
      },
    ]);
  });

  it('a profile opened with every word already familiar is paid both milestones once, at load', async () => {
    await db.wordStats.bulkPut([
      stats('s1', 'w1', 'familiar'),
      stats('s2', 'w2', 'familiar'),
      stats('s3', 'w3', 'mastered'),
    ]);
    const { result } = renderHook(() => useLearner(vi.fn(), { current: null }));
    await act(async () => {
      await result.current.selectProfile(profile);
    });
    await act(async () => {
      await result.current.selectProfile(profile);
    });
    await waitFor(() => expect(result.current.coinBalance?.coins).toBe(2));
    const after = await balances();
    expect(after.coins).toEqual({ coins: 2, totalEarned: 2, totalSpent: 0 });
    expect(after.transactions.map((t) => [t.reason, t.amount])).toEqual([
      ['all-familiar', 1],
      ['all-learning', 1],
    ]);
    expect(after.progress).toBe(0);
  });
});
