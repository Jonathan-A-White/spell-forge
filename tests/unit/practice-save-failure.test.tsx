// mw-r3lxnc9.128: a practised word the browser refused to save was swallowed, and the summary read as if all of it was kept.
// The real Practice screen over the real handlers (useLearner) and the real Dexie tables; only the word's write, or its pay, refuses.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { db } from '../../src/data/db';
import { statsRepo } from '../../src/data/repositories/stats-repo';
import { useLearner } from '../../src/shell/use-learner';
import { rewards } from '../../src/shell/services';
import { PracticeScreen } from '../../src/features/practice/practice-screen';
import { rewardTracker } from '../../src/features/rewards/reward-tracker';
import { DEFAULT_SETTINGS } from '../../src/accessibility/defaults';
import type { Profile, Word, WordList, WordStats } from '../../src/contracts/types';

const SENTENCE = 'Some of this practice could not be saved.';

const profile: Profile = {
  id: 'p1', name: 'Sam', avatar: 'monster-lab-1', themeId: 'monster-lab', createdAt: new Date(2026, 0, 1),
  settings: { ...DEFAULT_SETTINGS }, status: 'active',
};
const list: WordList = {
  id: 'l1', profileId: profile.id, name: 'Week 1', language: 'en', testDate: null, createdAt: new Date(2026, 0, 1),
  source: 'manual', active: true, archived: false,
};
const TEXTS = ['cat', 'dog', 'sun'];

const word = (text: string): Word => ({
  id: `w-${text}`, listId: list.id, profileId: profile.id, text, phonemes: [], syllables: [], patterns: [],
  imageUrl: null, imageCached: false, createdAt: new Date(2026, 0, 1),
});
const stats = (text: string): WordStats => ({
  id: `s-${text}`, wordId: `w-${text}`, profileId: profile.id, lastAsked: null, timesAsked: 0, timesWrong: 0,
  timesStruggledRight: 0, timesEasyRight: 0, consecutiveCorrect: 0, consecutiveWrong: 0, longestCorrectStreak: 0,
  currentBucket: 'new', nextReviewDate: new Date(2026, 0, 1), difficultyScore: 0.5, techniqueHistory: [],
});

beforeEach(async () => {
  localStorage.clear();
  rewardTracker.resetAll();
  await db.delete();
  await db.open();
  await db.profiles.add({ ...profile });
  await db.wordLists.add({ ...list });
  await db.words.bulkAdd(TEXTS.map(word));
  await db.wordStats.bulkAdd(TEXTS.map(stats));
  await db.learningProgress.bulkAdd(TEXTS.map((text) => ({
    id: `${profile.id}:w-${text}`, profileId: profile.id, wordId: `w-${text}`, wordListId: list.id, stage: 0 as const,
    consecutiveSuccesses: 0, consecutiveFailures: 0, mastered: true, totalAttempts: 1, totalErrors: 0,
    lastAttemptAt: new Date(), createdAt: new Date(),
  })));
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  // PracticeScreen's saved progress and the rewards are not awaited by it: let them finish before the database is deleted
  await new Promise((resolve) => setTimeout(resolve, 100));
});

/** The words (by text) whose write the browser refuses from now on. */
function refuse(refused: Set<string>) {
  const real = statsRepo.update.bind(statsRepo);
  return vi.spyOn(statsRepo, 'update').mockImplementation((id, data) =>
    refused.has(id.slice(2)) ? Promise.reject(new Error('QuotaExceededError')) : real(id, data));
}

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

async function open() {
  render(<Practice />);
  fireEvent.click(screen.getByRole('button', { name: 'load' }));
  await screen.findByRole('textbox');
}

const asked = () => screen.getByRole('button', { name: /^Hear the word / }).getAttribute('aria-label')!.replace('Hear the word ', '');

/** Spells the word being asked, rightly, and waits for the next word or the summary. */
async function spell() {
  const text = asked();
  const box = screen.getByRole('textbox');
  for (const key of text) fireEvent.keyDown(box, { key });
  fireEvent.keyDown(box, { key: 'Enter' });
  await waitFor(() => expect(screen.queryByRole('button', { name: `Hear the word ${text}` })).toBeNull());
  return text;
}

/**
 * One sitting of all three words, the first `failing` of them refused. Nothing is an alert while he answers, though the
 * refusals have already happened.
 */
async function sitting(failing: number, refused: Set<string>) {
  for (let i = 0; i < TEXTS.length; i += 1) {
    await screen.findByRole('textbox');
    if (i < failing) refused.add(asked());
    expect(screen.queryByRole('alert')).toBeNull();
    await spell();
  }
  await screen.findByRole('button', { name: 'Keep Going' });
}

describe('a practised word that could not be saved (mw-r3lxnc9.128)', () => {
  it('nothing is said while he answers, and the summary says it once', async () => {
    const refused = new Set<string>();
    const update = refuse(refused);
    await open();
    await sitting(1, refused);

    expect(await screen.findByRole('alert')).toHaveTextContent(SENTENCE);
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(update).toHaveBeenCalledTimes(3);
  });

  it('two refused words give one sentence, and a later sitting with every word kept shows none', async () => {
    const refused = new Set<string>();
    refuse(refused);
    await open();
    await sitting(2, refused);

    expect(await screen.findByText(SENTENCE)).toBeInTheDocument();
    expect(screen.getAllByRole('alert')).toHaveLength(1);

    refused.clear();
    fireEvent.click(screen.getByRole('button', { name: 'Keep Going' }));
    await sitting(0, refused);

    // the earned line comes once this sitting's words have all been answered for
    await screen.findByTestId('earned-line');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('says it though the sitting itself could not be paid', async () => {
    const refused = new Set<string>();
    refuse(refused);
    await open();
    const real = rewards.earn.bind(rewards);
    vi.spyOn(rewards, 'earn').mockImplementation((id, earning) =>
      earning.kind === 'sitting' ? Promise.reject(new Error('QuotaExceededError')) : real(id, earning));
    await sitting(1, refused);

    expect(await screen.findByRole('alert')).toHaveTextContent(SENTENCE);
  });

  it('a word kept whose pay failed is not said: the sentence is about words', async () => {
    await open();
    const earn = vi.spyOn(rewards, 'earn').mockImplementation(() => Promise.reject(new Error('QuotaExceededError')));
    await sitting(0, new Set());

    // the sitting is paid only after every word has been answered for, so by now a sentence would stand
    await waitFor(() => expect(earn).toHaveBeenCalledWith(profile.id, expect.objectContaining({ kind: 'sitting' })));
    expect(screen.queryByRole('alert')).toBeNull();
    expect((await db.wordStats.toArray()).map((s) => s.timesAsked)).toEqual([1, 1, 1]);
  });
});
