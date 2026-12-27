// mw-r3lxnc9.105: an added or QR-imported word's stats row was written for an id no word had, because wordRepo.create makes the
// word's id itself, so a practice answer on the word was never saved. The real handlers over the real Dexie tables; the repair of
// the words already on phones runs when the learner is loaded (src/shell/use-learner.ts).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { db } from '../../src/data/db';
import { wordRepo } from '../../src/data/repositories/word-repo';
import { statsRepo } from '../../src/data/repositories/stats-repo';
import { useLists } from '../../src/shell/use-lists';
import { useLearner, type Learner } from '../../src/shell/use-learner';
import { PracticeScreen } from '../../src/features/practice/practice-screen';
import { rewardTracker } from '../../src/features/rewards/reward-tracker';
import { DEFAULT_SETTINGS } from '../../src/accessibility/defaults';
import type { Profile, Word, WordList, WordStats } from '../../src/contracts/types';

const profile: Profile = {
  id: 'p1', name: 'Sam', avatar: 'monster-lab-1', themeId: 'monster-lab', createdAt: new Date(2026, 0, 1),
  settings: { ...DEFAULT_SETTINGS }, status: 'active',
};
const list: WordList = {
  id: 'l1', profileId: profile.id, name: 'Week 1', language: 'en', testDate: null, createdAt: new Date(2026, 0, 1),
  source: 'manual', active: true, archived: false,
};

const word = (id: string, text: string, profileId = profile.id, listId = list.id): Word => ({
  id, listId, profileId, text, phonemes: [], syllables: [], patterns: [], imageUrl: null, imageCached: false,
  createdAt: new Date(2026, 0, 1),
});
const stats = (id: string, wordId: string, profileId = profile.id, over: Partial<WordStats> = {}): WordStats => ({
  id, wordId, profileId, lastAsked: null, timesAsked: 0, timesWrong: 0, timesStruggledRight: 0, timesEasyRight: 0,
  consecutiveCorrect: 0, consecutiveWrong: 0, longestCorrectStreak: 0, currentBucket: 'new',
  nextReviewDate: new Date(2026, 0, 1), difficultyScore: 0.5, techniqueHistory: [], ...over,
});

const rows = async () => (await db.wordStats.toArray()).sort((a, b) => a.id.localeCompare(b.id));

beforeEach(async () => {
  localStorage.clear();
  rewardTracker.resetAll();
  await db.delete();
  await db.open();
  await db.profiles.add({ ...profile });
  await db.wordLists.add({ ...list });
});
afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  // PracticeScreen's saved progress and the rewards are not awaited by it: let them finish before the database is deleted
  await new Promise((resolve) => setTimeout(resolve, 100));
});

describe('a new word’s stats row is for the word that was stored', () => {
  const lists = () => {
    const learner = { activeProfile: profile, allStats: [], refreshListData: vi.fn(async () => {}) } as unknown as Learner;
    return renderHook(() => useLists(learner, vi.fn()));
  };
  /** Every word has one stats row, and every stats row has a word. */
  const paired = async (texts: string[]) => {
    const words = await db.words.toArray();
    expect(words.map((w) => w.text).sort()).toEqual(texts);
    expect((await db.wordStats.toArray()).map((s) => s.wordId).sort()).toEqual(words.map((w) => w.id).sort());
  };

  it('after handleAddWordToList', async () => {
    const { result } = lists();
    act(() => result.current.setViewingList(list));
    await act(() => result.current.handleAddWordToList('bridge'));
    await paired(['bridge']);
  });

  it('after handleQrImport', async () => {
    const { result } = lists();
    await act(() => result.current.handleQrImport({ v: 1, n: 'Scanned', w: ['cat', 'dog'] }));
    await paired(['cat', 'dog']);
  });
});

describe('words already on the phone with their stats row under no word’s id', () => {
  const load = async () => {
    const hook = renderHook(() => useLearner(vi.fn(), { current: null }));
    await act(() => hook.result.current.selectProfile(profile));
    return hook.result;
  };
  /** What a phone holds now: 'bridge' with no row of its own, and the row that was meant for it. */
  const broken = async () => {
    await db.words.bulkAdd([word('w-broken', 'bridge'), word('w-fine', 'light')]);
    await db.wordStats.bulkAdd([
      stats('s-orphan', 'no-such-word'),
      stats('s-fine', 'w-fine', profile.id, { timesAsked: 3, currentBucket: 'familiar' }),
    ]);
  };

  it('the word gets one new row, the orphan row goes, the others are unchanged, and a second load changes nothing', async () => {
    await broken();
    const [fine] = (await rows()).filter((s) => s.id === 's-fine');

    const result = await load();
    const after = await rows();
    expect(after).toHaveLength(2);
    expect(after.find((s) => s.id === 's-fine')).toEqual(fine);
    expect(after.find((s) => s.id === 's-orphan')).toBeUndefined();
    const mended = after.filter((s) => s.wordId === 'w-broken');
    expect(mended).toHaveLength(1);
    expect(mended[0]).toMatchObject({ profileId: profile.id, currentBucket: 'new', timesAsked: 0, lastAsked: null });
    // what the app holds is the mended data, not what was read before it
    expect(result.current.allStats.map((s) => s.wordId).sort()).toEqual(['w-broken', 'w-fine']);

    await load();
    expect(await rows()).toEqual(after);
  });

  it('a right answer in practice on the mended word is saved in its row', async () => {
    await broken();
    await db.words.delete('w-fine');
    await db.wordStats.delete('s-fine');
    await db.learningProgress.put({
      id: `${profile.id}:w-broken`, profileId: profile.id, wordId: 'w-broken', wordListId: list.id, stage: 0,
      consecutiveSuccesses: 0, consecutiveFailures: 0, mastered: true, totalAttempts: 1, totalErrors: 0,
      lastAttemptAt: new Date(), createdAt: new Date(),
    });

    function Practice() {
      const learner = useLearner(vi.fn(), { current: null });
      if (!learner.activeProfile || learner.allWords.length === 0) {
        return <button onClick={() => void learner.selectProfile(profile)}>load</button>;
      }
      return (
        <PracticeScreen
          profile={learner.activeProfile} activeList={list} allWords={learner.allWords} allStats={learner.allStats}
          daysUntilTest={null} streakCount={0} onSessionEnd={learner.handleSessionEnd}
          onStatsUpdate={learner.handleStatsUpdate} onBack={vi.fn()}
        />
      );
    }
    render(<Practice />);
    fireEvent.click(screen.getByRole('button', { name: 'load' }));
    const box = await screen.findByRole('textbox');
    for (const key of 'bridge') fireEvent.keyDown(box, { key });
    fireEvent.keyDown(box, { key: 'Enter' });

    await waitFor(async () => {
      expect(await statsRepo.getByWordId('w-broken')).toMatchObject({ timesAsked: 1, consecutiveCorrect: 1 });
    });
    expect(await db.wordStats.count()).toBe(1);
  });

  it('never touches another learner’s rows, orphan or not, nor gives their word one', async () => {
    await broken();
    await db.words.add(word('w-other', 'cat', 'p2', 'l2'));
    await db.wordStats.add(stats('s-other-orphan', 'no-such-word-either', 'p2'));
    const theirs = async () => (await rows()).filter((s) => s.profileId === 'p2');
    const before = await theirs();

    await load();

    expect(await theirs()).toEqual(before);
    expect(await statsRepo.getByWordId('w-other')).toBeNull();
  });

  it('never removes a row whose word exists, though the word is in no list of his', async () => {
    await broken();
    // a word of another learner, and a word whose list is gone: both words exist
    await db.words.bulkAdd([word('w-other', 'cat', 'p2', 'l2'), word('w-loose', 'dog', profile.id, 'gone')]);
    await db.wordStats.bulkAdd([stats('s-cross', 'w-other'), stats('s-loose', 'w-loose', profile.id, { timesAsked: 2 })]);

    await load();

    expect((await rows()).map((s) => s.id)).toEqual(expect.arrayContaining(['s-cross', 's-loose', 's-fine']));
  });

  it('a repair that cannot be written leaves the rows as they were and the learner still loads', async () => {
    await broken();
    vi.spyOn(db.wordStats, 'bulkAdd').mockRejectedValue(new Error('QuotaExceededError'));
    const before = await rows();

    const result = await load();

    expect(await rows()).toEqual(before);
    expect((await wordRepo.getByProfileId(profile.id)).length).toBe(2);
    expect(result.current.allWords).toHaveLength(2);
  });
});
